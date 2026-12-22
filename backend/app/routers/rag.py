from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MedicalRecord, User, UserRole
from app.schemas import RagQueryRequest, RagQueryResponse, RagSource
from app.security import get_current_user, log_audit
from app.services.rag_service import index_user_records, query_user_records

router = APIRouter(prefix="/rag", tags=["RAG Assistant"])


def _scoped_records(db: Session, user: User):
    query = db.query(MedicalRecord)
    if user.role == UserRole.PATIENT:
        query = query.filter(MedicalRecord.owner_id == user.id)
    return query.order_by(MedicalRecord.created_at.desc()).all()


@router.post("/index")
def reindex_records(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    records = _scoped_records(db, current_user)
    count, backend = index_user_records(current_user.id, records)
    for rec in records:
        rec.is_indexed_for_rag = bool(rec.extracted_text or rec.ai_summary)
    db.commit()

    log_audit(
        db,
        action="RAG_REINDEX",
        resource_type="vector_store",
        resource_id=current_user.id,
        user_id=current_user.id,
        details=f"Indexed {count} records via {backend}",
        request=request,
    )
    return {"indexed_records": count, "vector_backend": backend}


@router.post("/query", response_model=RagQueryResponse)
def rag_query(
    payload: RagQueryRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    records = _scoped_records(db, current_user)
    answer, sources, provider = query_user_records(
        user_id=current_user.id,
        question=payload.question,
        records=records,
        record_ids=payload.record_ids,
        top_k=payload.top_k,
    )

    log_audit(
        db,
        action="RAG_QUERY",
        resource_type="vector_store",
        resource_id=current_user.id,
        user_id=current_user.id,
        details=f"Query ({provider}): {payload.question[:80]}",
        request=request,
    )

    return RagQueryResponse(
        answer=answer,
        sources=[RagSource(**s) for s in sources],
        provider=provider,
        indexed_records=sum(1 for r in records if r.is_indexed_for_rag),
    )
