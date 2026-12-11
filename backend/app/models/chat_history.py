"""ChatHistory ORM model mapped to Chat_History table."""

from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.connection import Base


class ChatHistory(Base):
    __tablename__ = "Chat_History"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(
        Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_message = Column(Text, nullable=False)
    bot_response = Column(Text, nullable=False)
    sources_json = Column(Text, nullable=True)
    llm_provider = Column(String(60), nullable=False)
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False, index=True
    )

    user = relationship("User", back_populates="chat_history")
