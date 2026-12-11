"""
Retrieval-Augmented Generation (RAG) service for the AI Farming Chatbot.
Retrieves relevant sections from datasets/knowledge_base/ using TF-IDF cosine similarity,
then generates a farmer-friendly response via Gemini or OpenAI API if configured.
"""

from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional, Tuple
import httpx
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.utils.config import get_settings


@dataclass
class KnowledgeChunk:
    document: str
    section: str
    text: str


class AgriculturalRAGService:
    """Indexes agricultural markdown documents and runs RAG queries."""

    def __init__(self) -> None:
        self._chunks: List[KnowledgeChunk] = []
        self._vectorizer: Optional[TfidfVectorizer] = None
        self._matrix = None

    def _build_index(self) -> None:
        kb_dir = Path(get_settings().KNOWLEDGE_BASE_DIR)
        chunks: List[KnowledgeChunk] = []
        if kb_dir.exists():
            for md_file in sorted(kb_dir.glob("*.md")):
                raw = md_file.read_text(encoding="utf-8")
                current_section = md_file.stem.replace("_", " ").title()
                buffer: List[str] = []
                for line in raw.splitlines():
                    if line.startswith("#"):
                        if buffer:
                            text = "\n".join(buffer).strip()
                            if len(text) > 30:
                                chunks.append(
                                    KnowledgeChunk(
                                        document=md_file.name,
                                        section=current_section,
                                        text=text,
                                    )
                                )
                            buffer = []
                        current_section = line.lstrip("#").strip() or current_section
                    else:
                        buffer.append(line)
                if buffer:
                    text = "\n".join(buffer).strip()
                    if len(text) > 30:
                        chunks.append(
                            KnowledgeChunk(
                                document=md_file.name,
                                section=current_section,
                                text=text,
                            )
                        )

        self._chunks = chunks
        if chunks:
            self._vectorizer = TfidfVectorizer(
                stop_words="english", ngram_range=(1, 2), max_features=5000
            )
            corpus = [f"{c.section}\n{c.text}" for c in chunks]
            self._matrix = self._vectorizer.fit_transform(corpus)

    def retrieve(self, query: str, top_k: int = 3) -> List[Tuple[KnowledgeChunk, float]]:
        if self._vectorizer is None:
            self._build_index()
        if not self._chunks or self._vectorizer is None or self._matrix is None:
            return []

        q_vec = self._vectorizer.transform([query])
        scores = cosine_similarity(q_vec, self._matrix).flatten()
        ranked_indices = scores.argsort()[::-1][:top_k]

        results: List[Tuple[KnowledgeChunk, float]] = []
        for idx in ranked_indices:
            score = float(scores[idx])
            if score > 0.03:
                results.append((self._chunks[int(idx)], round(score, 4)))
        return results

    async def _call_gemini(self, prompt: str, api_key: str, model: str) -> str:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.3, "maxOutputTokens": 600},
        }
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, params={"key": api_key}, json=payload)
            resp.raise_for_status()
            data = resp.json()
        candidates = data.get("candidates") or []
        if not candidates:
            raise ValueError("Gemini API returned no response candidates.")
        parts = candidates[0].get("content", {}).get("parts", [])
        return "".join(p.get("text", "") for p in parts).strip()

    async def _call_openai(self, prompt: str, api_key: str, model: str) -> str:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": model,
                    "temperature": 0.3,
                    "max_tokens": 600,
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are a helpful Smart Agriculture Assistant. Explain agricultural practices in simple, clear language grounded in the provided reference excerpts.",
                        },
                        {"role": "user", "content": prompt},
                    ],
                },
            )
            resp.raise_for_status()
            data = resp.json()
        return data["choices"][0]["message"]["content"].strip()

    async def answer_question(self, question: str) -> dict:
        settings = get_settings()
        retrieved = self.retrieve(question, top_k=3)

        sources = [
            {
                "document": chunk.document,
                "section": chunk.section,
                "relevance_score": score,
                "excerpt": chunk.text,
            }
            for chunk, score in retrieved
        ]

        context_block = "\n\n".join(
            f"[Source: {s['document']} | Section: {s['section']}]\n{s['excerpt']}"
            for s in sources
        )
        prompt = (
            "You are Smart Agriculture Assistant helping a farmer.\n"
            "Answer the farmer's question in simple, practical steps using the verified agricultural reference context below.\n"
            "If the context does not fully cover a local dosage or pesticide regulation, advise checking with a local agricultural extension officer.\n\n"
            f"Reference Context:\n{context_block or 'No matching local document excerpts found.'}\n\n"
            f"Farmer Question: {question}\n\nAnswer:"
        )

        provider = settings.LLM_PROVIDER
        if provider == "gemini" and settings.GEMINI_API_KEY:
            try:
                answer = await self._call_gemini(
                    prompt, settings.GEMINI_API_KEY, settings.GEMINI_MODEL
                )
                return {
                    "bot_response": answer,
                    "llm_configured": True,
                    "llm_provider": f"gemini ({settings.GEMINI_MODEL})",
                    "configuration_note": None,
                    "sources": sources,
                }
            except Exception as exc:
                return {
                    "bot_response": self._format_retrieval_only_response(sources, question),
                    "llm_configured": False,
                    "llm_provider": "rag_retrieval_only",
                    "configuration_note": f"Gemini API request failed ({exc.__class__.__name__}). Showing verified RAG knowledge-base excerpts below.",
                    "sources": sources,
                }

        if provider == "openai" and settings.OPENAI_API_KEY:
            try:
                answer = await self._call_openai(
                    prompt, settings.OPENAI_API_KEY, settings.OPENAI_MODEL
                )
                return {
                    "bot_response": answer,
                    "llm_configured": True,
                    "llm_provider": f"openai ({settings.OPENAI_MODEL})",
                    "configuration_note": None,
                    "sources": sources,
                }
            except Exception as exc:
                return {
                    "bot_response": self._format_retrieval_only_response(sources, question),
                    "llm_configured": False,
                    "llm_provider": "rag_retrieval_only",
                    "configuration_note": f"OpenAI API request failed ({exc.__class__.__name__}). Showing verified RAG knowledge-base excerpts below.",
                    "sources": sources,
                }

        # No LLM API key configured: transparently return RAG excerpts + setup guide
        return {
            "bot_response": self._format_retrieval_only_response(sources, question),
            "llm_configured": False,
            "llm_provider": "rag_retrieval_only",
            "configuration_note": (
                "Live LLM synthesis is not configured yet. Add GEMINI_API_KEY (or set LLM_PROVIDER=openai with OPENAI_API_KEY) "
                "in your .env file to enable conversational AI synthesis. Meanwhile, here are the matching excerpts retrieved from our agricultural guides."
            ),
            "sources": sources,
        }

    @staticmethod
    def _format_retrieval_only_response(sources: List[dict], question: str) -> str:
        if not sources:
            return (
                f"No direct matches were found in the local agricultural guides for: \"{question}\". "
                "Try asking about crop cultivation (rice, wheat, maize, tomato, potato, chickpea, cotton), "
                "soil N-P-K and pH management, irrigation, fertilizers, plant diseases (blight, bacterial spot, powdery mildew), or seasonal farming."
            )
        lines = ["Based on our verified agricultural reference guides, here are the most relevant guidelines:\n"]
        for idx, s in enumerate(sources, start=1):
            lines.append(f"{idx}. **{s['section']}** (*{s['document']}*)\n{s['excerpt']}")
        return "\n\n".join(lines)


rag_chatbot_service = AgriculturalRAGService()
