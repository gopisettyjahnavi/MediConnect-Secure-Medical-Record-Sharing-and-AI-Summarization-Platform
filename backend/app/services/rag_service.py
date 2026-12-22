import math
import re
from collections import Counter
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from app.config import settings
from app.models import MedicalRecord

VECTOR_DIR = Path(settings.VECTOR_STORE_DIR).resolve()
VECTOR_DIR.mkdir(parents=True, exist_ok=True)


def _user_index_dir(user_id: str) -> Path:
    d = VECTOR_DIR / user_id
    d.mkdir(parents=True, exist_ok=True)
    return d


def _chunk_text(text: str, chunk_size: int = 700, chunk_overlap: int = 120) -> List[str]:
    try:
        from langchain_text_splitters import RecursiveCharacterTextSplitter

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            separators=["\n\n", "\n", ". ", " ", ""],
        )
        return [c.strip() for c in splitter.split_text(text) if c.strip()]
    except Exception:
        chunks = []
        start = 0
        while start < len(text):
            chunks.append(text[start : start + chunk_size].strip())
            start += max(1, chunk_size - chunk_overlap)
        return [c for c in chunks if c]


def _get_embeddings():
    """Return LangChain embeddings instance (OpenAI or local SentenceTransformers)."""
    if settings.EMBEDDING_PROVIDER == "openai" and settings.OPENAI_API_KEY:
        from langchain_openai import OpenAIEmbeddings

        return OpenAIEmbeddings(api_key=settings.OPENAI_API_KEY)
    from langchain_community.embeddings import HuggingFaceEmbeddings

    return HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")


def index_user_records(user_id: str, records: List[MedicalRecord]) -> Tuple[int, str]:
    """
    Build or refresh the user's FAISS vector index using LangChain.
    Returns (count_of_indexed_records, backend_label).
    """
    docs_meta: List[Tuple[str, Dict[str, str]]] = []
    indexed_count = 0

    for rec in records:
        combined = "\n".join(
            part
            for part in [
                f"Title: {rec.title}",
                f"Category: {rec.category.value}",
                f"Date: {rec.record_date or 'Unknown'}",
                f"Provider: {rec.provider_name or 'Unknown'}",
                rec.ai_summary or "",
                rec.extracted_text or "",
            ]
            if part
        ).strip()
        if not combined:
            continue
        indexed_count += 1
        for chunk in _chunk_text(combined):
            docs_meta.append(
                (chunk, {"record_id": rec.id, "title": rec.title})
            )

    if not docs_meta:
        return 0, "empty"

    try:
        from langchain_community.vectorstores import FAISS

        embeddings = _get_embeddings()
        texts = [t for t, _ in docs_meta]
        metadatas = [m for _, m in docs_meta]
        vector_store = FAISS.from_texts(texts, embeddings, metadatas=metadatas)
        vector_store.save_local(str(_user_index_dir(user_id)))
        return indexed_count, "langchain-faiss"
    except Exception:
        # Lightweight fallback when FAISS/embeddings models aren't installed yet
        return indexed_count, "keyword-fallback"


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-zA-Z0-9]+", (text or "").lower())


def _keyword_retrieve(
    question: str,
    records: List[MedicalRecord],
    top_k: int,
) -> List[Tuple[MedicalRecord, str, float]]:
    q_tokens = Counter(_tokenize(question))
    scored: List[Tuple[MedicalRecord, str, float]] = []

    for rec in records:
        content = "\n".join(
            part for part in [rec.title, rec.ai_summary or "", rec.extracted_text or ""] if part
        )
        for chunk in _chunk_text(content, chunk_size=500, chunk_overlap=80):
            c_tokens = Counter(_tokenize(chunk))
            overlap = sum(q_tokens[t] * c_tokens[t] for t in q_tokens if t in c_tokens)
            denom = math.sqrt(sum(v * v for v in q_tokens.values())) * math.sqrt(
                sum(v * v for v in c_tokens.values())
            )
            score = (overlap / denom) if denom else 0.0
            if score > 0:
                scored.append((rec, chunk, round(score, 4)))

    scored.sort(key=lambda item: item[2], reverse=True)
    return scored[:top_k]


def _generate_rag_answer(question: str, context_blocks: List[str]) -> Tuple[str, str]:
    context = "\n\n---\n\n".join(context_blocks)
    system_prompt = (
        "You are MediConnect AI, a medical record assistant. Answer the user's question "
        "STRICTLY using the provided medical record excerpts. If the answer isn't in the "
        "excerpts, say so clearly. Keep it concise, accurate, and remind the user to "
        "confirm medical decisions with a licensed doctor."
    )
    user_prompt = f"Context from patient records:\n{context}\n\nQuestion: {question}"

    if settings.LLM_PROVIDER == "groq" and settings.GROQ_API_KEY:
        try:
            from groq import Groq

            client = Groq(api_key=settings.GROQ_API_KEY)
            resp = client.chat.completions.create(
                model=settings.GROQ_MODEL,
                temperature=0.2,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            )
            return resp.choices[0].message.content.strip(), f"groq:{settings.GROQ_MODEL}"
        except Exception:
            pass

    if settings.OPENAI_API_KEY:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=settings.OPENAI_API_KEY)
            resp = client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                temperature=0.2,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            )
            return resp.choices[0].message.content.strip(), f"openai:{settings.OPENAI_MODEL}"
        except Exception:
            pass

    # Offline grounded answer
    excerpt_preview = "\n\n".join(f"- {block[:320]}" for block in context_blocks[:3])
    answer = (
        "Based on your matched medical records (offline RAG mode — add GROQ_API_KEY or "
        "OPENAI_API_KEY for full synthesized answers):\n\n"
        f"{excerpt_preview}\n\n"
        "Please consult a licensed physician for clinical interpretation."
    )
    return answer, "offline-rag"


def query_user_records(
    user_id: str,
    question: str,
    records: List[MedicalRecord],
    record_ids: Optional[List[str]] = None,
    top_k: int = 4,
) -> Tuple[str, List[Dict], str]:
    """
    Query the user's indexed records using LangChain + FAISS (with keyword fallback).
    Returns (answer, sources_list, provider_used).
    """
    scoped = [r for r in records if not record_ids or r.id in record_ids]
    if not scoped:
        return (
            "No medical records are available to search yet. Upload a record first.",
            [],
            "none",
        )

    index_path = _user_index_dir(user_id)
    sources: List[Dict] = []
    context_blocks: List[str] = []

    if (index_path / "index.faiss").exists():
        try:
            from langchain_community.vectorstores import FAISS

            embeddings = _get_embeddings()
            vector_store = FAISS.load_local(
                str(index_path),
                embeddings,
                allow_dangerous_deserialization=True,
            )
            results = vector_store.similarity_search_with_score(question, k=top_k)
            allowed_ids = {r.id for r in scoped}
            for doc, score in results:
                rid = doc.metadata.get("record_id", "")
                if rid not in allowed_ids:
                    continue
                sources.append(
                    {
                        "record_id": rid,
                        "title": doc.metadata.get("title", "Medical Record"),
                        "snippet": doc.page_content[:260],
                        "score": round(float(score), 4),
                    }
                )
                context_blocks.append(
                    f"[{doc.metadata.get('title', 'Record')}] {doc.page_content}"
                )
        except Exception:
            pass

    if not context_blocks:
        hits = _keyword_retrieve(question, scoped, top_k=top_k)
        for rec, snippet, score in hits:
            sources.append(
                {
                    "record_id": rec.id,
                    "title": rec.title,
                    "snippet": snippet[:260],
                    "score": score,
                }
            )
            context_blocks.append(f"[{rec.title}] {snippet}")

    if not context_blocks:
        return (
            "I couldn't find information matching your question in the selected records.",
            [],
            "offline-rag",
        )

    answer, provider = _generate_rag_answer(question, context_blocks)
    return answer, sources, provider
