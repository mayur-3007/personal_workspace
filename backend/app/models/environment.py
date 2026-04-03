from sqlalchemy import String, DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime, timezone
from app.core.database import Base


class Environment(Base):
    __tablename__ = "environments"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    owner: Mapped["User"] = relationship("User", back_populates="environments")  # noqa
    sessions: Mapped[list["Session"]] = relationship("Session", back_populates="environment", cascade="all, delete-orphan")  # noqa
    documents: Mapped[list["Document"]] = relationship("Document", back_populates="environment", cascade="all, delete-orphan")  # noqa
    artifacts: Mapped[list["Artifact"]] = relationship("Artifact", back_populates="environment", cascade="all, delete-orphan")  # noqa
