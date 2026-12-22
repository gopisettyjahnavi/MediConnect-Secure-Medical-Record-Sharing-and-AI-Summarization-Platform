from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import (
    MedicalRecord,
    ProcessingStatus,
    RecordCategory,
    ShareToken,
    User,
    UserRole,
)
from app.schemas import DashboardStats, MedicalRecordOut, SummarizeRequest
from app.security import get_current_user, log_audit
from app.services.ai_summary import summarize_medical_text
from app.services.ocr import extract_text_from_bytes
from app.services.rag_service import index_user_records
from app.services.storage import delete_file, read_local_file, save_file

router = APIRouter(prefix="/records", tags=["Medical Records"])

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".tiff", ".bmp", ".txt", ".md"}


def _ensure_access(record: MedicalRecord, user: User) -> None:
    if user.role in (UserRole.ADMIN, UserRole.DOCTOR):
        return
    if record.owner_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this medical record",
        )


@router.get("/dashboard", response_model=DashboardStats)
def dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(MedicalRecord)
    if current_user.role == UserRole.PATIENT:
        query = query.filter(MedicalRecord.owner_id == current_user.id)

    records = query.order_by(MedicalRecord.created_at.desc()).all()
    record_ids = [r.id for r in records]

    active_shares = 0
    total_views = 0
    if record_ids:
        now = datetime.now(timezone.utc)
        shares = db.query(ShareToken).filter(ShareToken.record_id.in_(record_ids)).all()
        for s in shares:
            exp = s.expires_at
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if not s.is_revoked and exp > now and s.view_count < s.max_views:
                active_shares += 1
            total_views += s.view_count

    return DashboardStats(
        total_records=len(records),
        summarized_records=sum(1 for r in records if r.ai_summary),
        indexed_records=sum(1 for r in records if r.is_indexed_for_rag),
        active_shares=active_shares,
        total_share_views=total_views,
        recent_records=[MedicalRecordOut.model_validate(r) for r in records[:5]],
    )


@router.get("", response_model=List[MedicalRecordOut])
def list_records(
    search: Optional[str] = Query(default=None),
    category: Optional[RecordCategory] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(MedicalRecord)
    if current_user.role == UserRole.PATIENT:
        query = query.filter(MedicalRecord.owner_id == current_user.id)
    if category:
        query = query.filter(MedicalRecord.category == category)

    records = query.order_by(MedicalRecord.created_at.desc()).all()
    if search:
        term = search.lower()
        records = [
            r
            for r in records
            if term in r.title.lower()
            or term in (r.provider_name or "").lower()
            or term in (r.ai_summary or "").lower()
            or term in (r.extracted_text or "").lower()
        ]
    return records


@router.post("/upload", response_model=MedicalRecordOut, status_code=status.HTTP_201_CREATED)
async def upload_record(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(...),
    category: RecordCategory = Form(RecordCategory.LAB_REPORT),
    provider_name: Optional[str] = Form(None),
    record_date: Optional[str] = Form(None),
    notes: Optional[str] = Form(None),
    auto_process: bool = Form(True),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    filename = file.filename or "document.bin"
    ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    file_bytes = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(file_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds {settings.MAX_UPLOAD_SIZE_MB} MB limit",
        )
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    backend, path, url = save_file(
        file_bytes=file_bytes,
        original_filename=filename,
        content_type=file.content_type or "application/octet-stream",
        owner_id=current_user.id,
    )

    record = MedicalRecord(
        owner_id=current_user.id,
        uploaded_by_id=current_user.id,
        title=title.strip(),
        category=category,
        provider_name=provider_name.strip() if provider_name else None,
        record_date=record_date or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        notes=notes,
        original_filename=filename,
        content_type=file.content_type or "application/octet-stream",
        file_size_bytes=len(file_bytes),
        storage_backend=backend,
        storage_path=path,
        storage_url=url,
        status=ProcessingStatus.UPLOADED,
    )

    if auto_process:
        extracted_text, ocr_engine = extract_text_from_bytes(
            file_bytes, record.content_type, record.original_filename
        )
        record.extracted_text = extracted_text
        record.ocr_engine = ocr_engine
        record.status = ProcessingStatus.OCR_COMPLETED

        if extracted_text and len(extracted_text.strip()) >= 10:
            summary, structured, provider = summarize_medical_text(extracted_text, record.title)
            record.ai_summary = summary
            record.ai_summary_structured = structured
            record.ai_provider_used = provider
            record.status = ProcessingStatus.SUMMARIZED

    db.add(record)
    db.commit()
    db.refresh(record)

    # Refresh RAG index for user
    if record.extracted_text:
        user_records = (
            db.query(MedicalRecord)
            .filter(MedicalRecord.owner_id == current_user.id)
            .all()
        )
        index_user_records(current_user.id, user_records)
        record.is_indexed_for_rag = True
        db.commit()
        db.refresh(record)

    log_audit(
        db,
        action="RECORD_UPLOAD",
        resource_type="medical_record",
        resource_id=record.id,
        user_id=current_user.id,
        details=f"Uploaded '{record.title}' ({record.original_filename})",
        request=request,
    )
    return record


@router.get("/{record_id}", response_model=MedicalRecordOut)
def get_record(
    record_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    _ensure_access(record, current_user)
    return record


@router.post("/{record_id}/ocr", response_model=MedicalRecordOut)
def run_ocr(
    record_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    _ensure_access(record, current_user)

    if record.storage_backend != "local":
        raise HTTPException(
            status_code=400,
            detail="OCR re-run from cloud URL requires downloading from Cloudinary first",
        )
    data = read_local_file(record.storage_path)
    if not data:
        # For seeded demo records, return existing text gracefully
        if record.extracted_text:
            return record
        raise HTTPException(status_code=404, detail="Stored file not found on disk")

    extracted_text, ocr_engine = extract_text_from_bytes(
        data, record.content_type, record.original_filename
    )
    record.extracted_text = extracted_text
    record.ocr_engine = ocr_engine
    record.status = ProcessingStatus.OCR_COMPLETED
    db.commit()
    db.refresh(record)

    log_audit(
        db,
        action="RECORD_OCR",
        resource_type="medical_record",
        resource_id=record.id,
        user_id=current_user.id,
        details=f"OCR engine: {ocr_engine}",
        request=request,
    )
    return record


@router.post("/{record_id}/summarize", response_model=MedicalRecordOut)
def summarize_record(
    record_id: str,
    request: Request,
    payload: Optional[SummarizeRequest] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    _ensure_access(record, current_user)

    if not record.extracted_text:
        raise HTTPException(
            status_code=400,
            detail="No extracted text available. Run OCR on this record first.",
        )

    provider_override = payload.provider if payload else None
    summary, structured, provider_used = summarize_medical_text(
        record.extracted_text, record.title, provider_override=provider_override
    )
    record.ai_summary = summary
    record.ai_summary_structured = structured
    record.ai_provider_used = provider_used
    record.status = ProcessingStatus.SUMMARIZED
    db.commit()
    db.refresh(record)

    log_audit(
        db,
        action="RECORD_SUMMARIZE",
        resource_type="medical_record",
        resource_id=record.id,
        user_id=current_user.id,
        details=f"Provider: {provider_used}",
        request=request,
    )
    return record


@router.get("/{record_id}/download")
def download_record(
    record_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    _ensure_access(record, current_user)

    log_audit(
        db,
        action="RECORD_DOWNLOAD",
        resource_type="medical_record",
        resource_id=record.id,
        user_id=current_user.id,
        request=request,
    )

    if record.storage_backend == "local":
        data = read_local_file(record.storage_path)
        if data is not None:
            return Response(
                content=data,
                media_type=record.content_type,
                headers={
                    "Content-Disposition": f'attachment; filename="{record.original_filename}"'
                },
            )
    if record.extracted_text:
        return Response(
            content=record.extracted_text.encode("utf-8"),
            media_type="text/plain; charset=utf-8",
            headers={
                "Content-Disposition": f'attachment; filename="{record.original_filename}.txt"'
            },
        )
    raise HTTPException(status_code=404, detail="File content unavailable")


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(
    record_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    if current_user.role != UserRole.ADMIN and record.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the record owner or admin can delete")

    delete_file(record.storage_backend, record.storage_path)
    title = record.title
    db.delete(record)
    db.commit()

    log_audit(
        db,
        action="RECORD_DELETE",
        resource_type="medical_record",
        resource_id=record_id,
        user_id=current_user.id,
        details=f"Deleted '{title}'",
        request=request,
    )
    return None
