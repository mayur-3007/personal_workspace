from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.environment import Environment
from app.models.session import Session
from app.models.document import Document
from app.models.artifact import Artifact, ArtifactType
from app.services.groq_service import groq_service

router = APIRouter()


class SessionCreate(BaseModel):
    environment_id: int
    title: Optional[str] = "New Chat"


class MessageIn(BaseModel):
    content: str
    artifact_id: Optional[int] = None  # if updating an existing artifact


class SessionOut(BaseModel):
    id: int
    title: str
    environment_id: int
    messages: list
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


@router.get("/env/{env_id}", response_model=list[SessionOut])
async def list_sessions(
    env_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_env_owner(env_id, current_user.id, db)
    result = await db.execute(
        select(Session).where(Session.environment_id == env_id).order_by(Session.updated_at.desc())
    )
    return result.scalars().all()


@router.post("/", response_model=SessionOut, status_code=201)
async def create_session(
    data: SessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_env_owner(data.environment_id, current_user.id, db)
    session = Session(title=data.title, environment_id=data.environment_id, messages=[])
    db.add(session)
    await db.flush()
    await db.refresh(session)
    return session


@router.get("/{session_id}", response_model=SessionOut)
async def get_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = await _get_session(session_id, current_user.id, db)
    return session


@router.post("/{session_id}/chat")
async def chat(
    session_id: int,
    body: MessageIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = await _get_session(session_id, current_user.id, db)
    env_id = session.environment_id

    # Build document context from environment uploads
    doc_result = await db.execute(
        select(Document).where(Document.environment_id == env_id)
    )
    docs = doc_result.scalars().all()
    doc_context = "\n\n---\n\n".join(
        f"[{d.original_name}]\n{d.content_text or ''}" for d in docs if d.content_text
    ) or None

    # If updating an artifact, prepend its current content
    artifact_context = ""
    existing_artifact = None
    if body.artifact_id:
        art_result = await db.execute(
            select(Artifact).where(Artifact.id == body.artifact_id, Artifact.environment_id == env_id)
        )
        existing_artifact = art_result.scalar_one_or_none()
        if existing_artifact:
            artifact_context = f"\n\n=== CURRENT DOCUMENT TO UPDATE ===\n{existing_artifact.content_md}\n"

    messages = list(session.messages or [])
    messages.append({"role": "user", "content": body.content + artifact_context})

    # Auto-title after first message
    if len(messages) == 1 and session.title == "New Chat":
        session.title = body.content[:60]

    ai_response = await groq_service.chat(messages, document_context=doc_context)
    messages.append({"role": "assistant", "content": ai_response})
    session.messages = messages

    # Detect if AI generated a document and auto-save as artifact
    artifact_saved = None
    intent = await groq_service.detect_artifact_intent(body.content)
    if intent and intent != "none":
        if existing_artifact and intent == "update":
            # Save revision
            history = list(existing_artifact.history or [])
            history.append({
                "version": existing_artifact.version,
                "content_md": existing_artifact.content_md,
                "updated_at": existing_artifact.updated_at.isoformat() if existing_artifact.updated_at else None,
                "note": f"Updated via chat: {body.content[:100]}",
            })
            existing_artifact.history = history
            existing_artifact.content_md = ai_response
            existing_artifact.version = existing_artifact.version + 1
            artifact_saved = existing_artifact
        else:
            type_map = {"mom": ArtifactType.MOM, "notes": ArtifactType.NOTES, "risks": ArtifactType.RISKS, "summary": ArtifactType.SUMMARY}
            art_type = type_map.get(intent, ArtifactType.CUSTOM)
            artifact = Artifact(
                title=body.content[:100],
                artifact_type=art_type,
                content_md=ai_response,
                environment_id=env_id,
                session_id=session_id,
                history=[],
                version=1,
            )
            db.add(artifact)
            await db.flush()
            await db.refresh(artifact)
            artifact_saved = artifact

    await db.flush()

    return {
        "session_id": session_id,
        "assistant_message": ai_response,
        "artifact": {
            "id": artifact_saved.id,
            "title": artifact_saved.title,
            "artifact_type": artifact_saved.artifact_type,
            "version": artifact_saved.version,
        } if artifact_saved else None,
    }


@router.delete("/{session_id}", status_code=204)
async def delete_session(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = await _get_session(session_id, current_user.id, db)
    await db.delete(session)


async def _assert_env_owner(env_id: int, user_id: int, db: AsyncSession):
    result = await db.execute(
        select(Environment).where(Environment.id == env_id, Environment.owner_id == user_id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Environment not found")


async def _get_session(session_id: int, user_id: int, db: AsyncSession) -> Session:
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    # Verify ownership via environment
    await _assert_env_owner(session.environment_id, user_id, db)
    return session
