"""WeatherReport ORM model mapped to Weather_Reports table."""

from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


class WeatherReport(Base):
    __tablename__ = "Weather_Reports"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(
        Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    location = Column(String(180), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    temperature_c = Column(Float, nullable=False)
    humidity = Column(Float, nullable=False)
    rainfall_mm = Column(Float, default=0.0, nullable=False)
    condition_text = Column(String(120), nullable=False)
    advisory = Column(Text, nullable=False)
    provider = Column(String(60), nullable=False)
    fetched_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False, index=True
    )

    user = relationship("User", back_populates="weather_reports")
