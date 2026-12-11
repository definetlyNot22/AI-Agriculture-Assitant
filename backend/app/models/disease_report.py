"""DiseaseReport ORM model mapped to Disease_Reports table."""

from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


class DiseaseReport(Base):
    __tablename__ = "Disease_Reports"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(
        Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    image_filename = Column(String(255), nullable=False)
    crop_name = Column(String(100), nullable=True)
    predicted_disease = Column(String(160), nullable=False)
    confidence = Column(Float, nullable=False)
    is_healthy = Column(Boolean, default=False, nullable=False)
    is_uncertain = Column(Boolean, default=False, nullable=False)
    quality_warning = Column(Text, nullable=True)
    guidance = Column(Text, nullable=False)
    model_version = Column(String(80), nullable=False)
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False, index=True
    )

    user = relationship("User", back_populates="disease_reports")
