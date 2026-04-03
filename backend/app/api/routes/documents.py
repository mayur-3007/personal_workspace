import os
import uuid
import aiofiles
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.config import settings
from app.models.user import User
from app.models.environment import Environment
from app.models.document import Document
from app.services.conversion_service import conversion_service

router = APIRouter()

ALLOWED_EXTENSIONS = {"txt", "md", "pdf", "docx", "doc"}


class DocumentOut(BaseModel):
    id: int
    filename: str
    original_name: str
    mime_type: str | None
    file_size: int
    environment_id: int
    uploaded_at: datetime

    class Config:
        from_attributes = True


@router.get("/env/{env_id}", response_model=list[DocumentOut])
async def list_documents(
    env_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_env_owner(env_id, current_user.id, db)
    result = await db.execute(
        select(Document).where(Document.environment_id == env_id).order_by(Document.uploaded_at.desc())
    )
    return result.scalars().all()


@router.post("/env/{env_id}/upload", response_model=DocumentOut, status_code=201)
async def upload_document(
    env_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_env_owner(env_id, current_user.id, db)

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"File type .{ext} not allowed. Allowed: {ALLOWED_EXTENSIONS}")

    file_bytes = await file.read()
    if len(file_bytes) > settings.MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 10MB)")

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    unique_name = f"{uuid.uuid4().hex}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_name)

    async with aiofiles.open(file_path, "wb") as f:
        await f.write(file_bytes)

    content_text = conversion_service.extract_text_from_file(file_bytes, file.filename)

    doc = Document(
        filename=unique_name,
        original_name=file.filename,
        file_path=file_path,
        mime_type=file.content_type,
        file_size=len(file_bytes),
        content_text=content_text,
        environment_id=env_id,
    )
    db.add(doc)
    await db.flush()
    await db.refresh(doc)
    return doc


@router.delete("/{doc_id}", status_code=204)
async def delete_document(
    doc_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    await _assert_env_owner(doc.environment_id, current_user.id, db)

    if os.path.exists(doc.file_path):
        os.remove(doc.file_path)
    await db.delete(doc)


async def _assert_env_owner(env_id: int, user_id: int, db: AsyncSession):
    result = await db.execute(
        select(Environment).where(Environment.id == env_id, Environment.owner_id == user_id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Environment not found")
