"""User ORM model mapped to Users table."""

from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, Integer, String
from sqlalchemy.orm import relationship

from app.database.connection import Base


class User(Base):
    __tablename__ = "Users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    hashed_password = Column(String(255), nullable=False)
    location = Column(String(150), nullable=True)
    farm_size_acres = Column(Float, nullable=True)
    primary_crops = Column(String(255), nullable=True)
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    disease_reports = relationship(
        "DiseaseReport", back_populates="user", cascade="all, delete-orphan"
    )
    crop_recommendations = relationship(
        "CropRecommendation", back_populates="user", cascade="all, delete-orphan"
    )
    weather_reports = relationship(
        "WeatherReport", back_populates="user", cascade="all, delete-orphan"
    )
    chat_history = relationship(
        "ChatHistory", back_populates="user", cascade="all, delete-orphan"
    )
