from sqlalchemy import String, DateTime, ForeignKey, Text, JSON, Enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime, timezone
import enum
from app.core.database import Base


class ArtifactType(str, enum.Enum):
    MOM = "mom"
    NOTES = "notes"
    RISKS = "risks"
    SUMMARY = "summary"
    CUSTOM = "custom"


class Artifact(Base):
    __tablename__ = "artifacts"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    artifact_type: Mapped[str] = mapped_column(String(50), nullable=False, default=ArtifactType.CUSTOM)
    content_md: Mapped[str] = mapped_column(Text, nullable=False, default="")
    environment_id: Mapped[int] = mapped_column(ForeignKey("environments.id"), nullable=False)
    session_id: Mapped[int] = mapped_column(ForeignKey("sessions.id"), nullable=True)

    # Version history: list of {version, content_md, updated_at, note}
    history: Mapped[list] = mapped_column(JSON, default=list)
    version: Mapped[int] = mapped_column(default=1)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    environment: Mapped["Environment"] = relationship("Environment", back_populates="artifacts")  # noqa
