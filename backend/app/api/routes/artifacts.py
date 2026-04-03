import os
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.environment import Environment
from app.models.artifact import Artifact, ArtifactType
from app.services.export_service import export_service

router = APIRouter()


class ArtifactOut(BaseModel):
    id: int
    title: str
    artifact_type: str
    content_md: str
    environment_id: int
    session_id: Optional[int]
    version: int
    history: list
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ArtifactUpdate(BaseModel):
    title: Optional[str] = None
    content_md: Optional[str] = None
    note: Optional[str] = "Manual edit"


@router.get("/env/{env_id}", response_model=list[ArtifactOut])
async def list_artifacts(
    env_id: int,
    artifact_type: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_env_owner(env_id, current_user.id, db)
    q = select(Artifact).where(Artifact.environment_id == env_id)
    if artifact_type:
        q = q.where(Artifact.artifact_type == artifact_type)
    q = q.order_by(Artifact.updated_at.desc())
    result = await db.execute(q)
    return result.scalars().all()


@router.get("/{artifact_id}", response_model=ArtifactOut)
async def get_artifact(
    artifact_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    artifact = await _get_artifact(artifact_id, current_user.id, db)
    return artifact


@router.patch("/{artifact_id}", response_model=ArtifactOut)
async def update_artifact(
    artifact_id: int,
    data: ArtifactUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    artifact = await _get_artifact(artifact_id, current_user.id, db)

    # Push current state to history
    history = list(artifact.history or [])
    history.append({
        "version": artifact.version,
        "content_md": artifact.content_md,
        "updated_at": artifact.updated_at.isoformat() if artifact.updated_at else None,
        "note": data.note or "Manual edit",
    })
    artifact.history = history
    artifact.version = artifact.version + 1

    if data.title is not None:
        artifact.title = data.title
    if data.content_md is not None:
        artifact.content_md = data.content_md

    artifact.updated_at = datetime.now(timezone.utc)
    await db.flush()
    await db.refresh(artifact)
    return artifact


@router.get("/{artifact_id}/history")
async def get_artifact_history(
    artifact_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    artifact = await _get_artifact(artifact_id, current_user.id, db)
    return {"artifact_id": artifact_id, "current_version": artifact.version, "history": artifact.history}


@router.post("/{artifact_id}/restore/{version}")
async def restore_version(
    artifact_id: int,
    version: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    artifact = await _get_artifact(artifact_id, current_user.id, db)
    history = artifact.history or []
    target = next((h for h in history if h["version"] == version), None)
    if not target:
        raise HTTPException(status_code=404, detail=f"Version {version} not found in history")

    # Save current to history before restoring
    history_new = list(history)
    history_new.append({
        "version": artifact.version,
        "content_md": artifact.content_md,
        "updated_at": artifact.updated_at.isoformat() if artifact.updated_at else None,
        "note": f"Saved before restoring to v{version}",
    })
    artifact.history = history_new
    artifact.content_md = target["content_md"]
    artifact.version = artifact.version + 1
    artifact.updated_at = datetime.now(timezone.utc)
    await db.flush()
    await db.refresh(artifact)
    return artifact


@router.get("/{artifact_id}/export/{fmt}")
async def export_artifact(
    artifact_id: int,
    fmt: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if fmt not in ("md", "txt", "docx"):
        raise HTTPException(status_code=400, detail="Supported formats: md, txt, docx")

    artifact = await _get_artifact(artifact_id, current_user.id, db)

    try:
        if fmt == "md":
            path = export_service.export_markdown(artifact.content_md, artifact.title)
            media_type = "text/markdown"
        elif fmt == "txt":
            path = export_service.export_txt(artifact.content_md, artifact.title)
            media_type = "text/plain"
        else:
            path = export_service.export_docx(artifact.content_md, artifact.title)
            media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))

    filename = os.path.basename(path)
    return FileResponse(path, media_type=media_type, filename=filename)


@router.delete("/{artifact_id}", status_code=204)
async def delete_artifact(
    artifact_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    artifact = await _get_artifact(artifact_id, current_user.id, db)
    await db.delete(artifact)


async def _assert_env_owner(env_id: int, user_id: int, db: AsyncSession):
    result = await db.execute(
        select(Environment).where(Environment.id == env_id, Environment.owner_id == user_id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Environment not found")


async def _get_artifact(artifact_id: int, user_id: int, db: AsyncSession) -> Artifact:
    result = await db.execute(select(Artifact).where(Artifact.id == artifact_id))
    artifact = result.scalar_one_or_none()
    if not artifact:
        raise HTTPException(status_code=404, detail="Artifact not found")
    await _assert_env_owner(artifact.environment_id, user_id, db)
    return artifact
