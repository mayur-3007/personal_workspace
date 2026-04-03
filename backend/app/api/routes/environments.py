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

router = APIRouter()


class EnvCreate(BaseModel):
    name: str
    description: Optional[str] = None


class EnvOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    owner_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


@router.get("/", response_model=list[EnvOut])
async def list_environments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Environment).where(Environment.owner_id == current_user.id).order_by(Environment.created_at.desc())
    )
    return result.scalars().all()


@router.post("/", response_model=EnvOut, status_code=201)
async def create_environment(
    data: EnvCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    env = Environment(name=data.name, description=data.description, owner_id=current_user.id)
    db.add(env)
    await db.flush()
    await db.refresh(env)
    return env


@router.get("/{env_id}", response_model=EnvOut)
async def get_environment(
    env_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    env = await _get_env(env_id, current_user.id, db)
    return env


@router.patch("/{env_id}", response_model=EnvOut)
async def update_environment(
    env_id: int,
    data: EnvCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    env = await _get_env(env_id, current_user.id, db)
    env.name = data.name
    env.description = data.description
    await db.flush()
    await db.refresh(env)
    return env


@router.delete("/{env_id}", status_code=204)
async def delete_environment(
    env_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    env = await _get_env(env_id, current_user.id, db)
    await db.delete(env)


async def _get_env(env_id: int, user_id: int, db: AsyncSession) -> Environment:
    result = await db.execute(
        select(Environment).where(Environment.id == env_id, Environment.owner_id == user_id)
    )
    env = result.scalar_one_or_none()
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")
    return env
