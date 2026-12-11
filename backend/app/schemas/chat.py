"""Pydantic schemas for AI farming chatbot."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=2000)


class RetrievedSource(BaseModel):
    document: str
    section: str
    relevance_score: float
    excerpt: str


class ChatResponse(BaseModel):
    chat_id: int
    user_message: str
    bot_response: str
    llm_configured: bool
    llm_provider: str
    configuration_note: Optional[str] = None
    sources: List[RetrievedSource]
    created_at: datetime
