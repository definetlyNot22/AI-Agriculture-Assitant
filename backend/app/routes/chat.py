"""AI Farming Chatbot routes."""

import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.chat_history import ChatHistory
from app.models.user import User
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.rag_chatbot_service import rag_chatbot_service
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/chat", tags=["AI Farming Chatbot"])


@router.post("", response_model=ChatResponse)
async def ask_farming_chatbot(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Answer farming questions using RAG over verified agricultural guides and an LLM API."""
    rag_result = await rag_chatbot_service.answer_question(payload.message.strip())

    record = ChatHistory(
        user_id=current_user.id,
        user_message=payload.message.strip(),
        bot_response=rag_result["bot_response"],
        sources_json=json.dumps(rag_result["sources"]),
        llm_provider=rag_result["llm_provider"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return ChatResponse(
        chat_id=record.id,
        user_message=record.user_message,
        bot_response=record.bot_response,
        llm_configured=rag_result["llm_configured"],
        llm_provider=rag_result["llm_provider"],
        configuration_note=rag_result.get("configuration_note"),
        sources=rag_result["sources"],
        created_at=record.created_at,
    )
