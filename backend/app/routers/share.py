import secrets
from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import MedicalRecord, ShareToken, User, UserRole
from app.schemas import SharedRecordView, ShareTokenCreate, ShareTokenOut
from app.security import get_current_user, log_audit
from app.services.qr_service import generate_qr_base64, generate_qr_png_bytes

router = APIRouter(prefix="/share", tags=["QR Code Sharing"])


def _share_url(token: str) -> str:
    return f"{settings.PUBLIC_SHARE_BASE_URL.rstrip('/')}/{token}"


def _serialize_share(share: ShareToken, record_title: str) -> ShareTokenOut:
    url = _share_url(share.token)
    return ShareTokenOut(
        id=share.id,
        record_id=share.record_id,
        record_title=record_title,
        token=share.token,
        label=share.label,
        share_url=url,
        qr_code_base64=generate_qr_base64(url),
        expires_at=share.expires_at,
        max_views=share.max_views,
        view_count=share.view_count,
        is_revoked=share.is_revoked,
        include_ai_summary=share.include_ai_summary,
        include_extracted_text=share.include_extracted_text,
        created_at=share.created_at,
    )


@router.post("", response_model=ShareTokenOut, status_code=status.HTTP_201_CREATED)
def create_share_token(
    payload: ShareTokenCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(MedicalRecord).filter(MedicalRecord.id == payload.record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    if current_user.role == UserRole.PATIENT and record.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to share this record")

    token_str = secrets.token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(hours=payload.expires_in_hours)

    share = ShareToken(
        record_id=record.id,
        created_by_id=current_user.id,
        token=token_str,
        label=payload.label,
        expires_at=expires_at,
        max_views=payload.max_views,
        include_ai_summary=payload.include_ai_summary,
        include_extracted_text=payload.include_extracted_text,
    )
    db.add(share)
    db.commit()
    db.refresh(share)

    log_audit(
        db,
        action="SHARE_CREATE",
        resource_type="share_token",
        resource_id=share.id,
        user_id=current_user.id,
        details=f"Shared '{record.title}' for {payload.expires_in_hours}h (max {payload.max_views} views)",
        request=request,
    )
    return _serialize_share(share, record.title)


@router.get("", response_model=List[ShareTokenOut])
def list_shares(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(ShareToken).join(MedicalRecord)
    if current_user.role == UserRole.PATIENT:
        query = query.filter(MedicalRecord.owner_id == current_user.id)
    shares = query.order_by(ShareToken.created_at.desc()).all()
    return [_serialize_share(s, s.record.title) for s in shares]


@router.get("/{share_id}/qr.png")
def get_share_qr_png(
    share_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    share = db.query(ShareToken).filter(ShareToken.id == share_id).first()
    if not share:
        raise HTTPException(status_code=404, detail="Share token not found")
    if current_user.role == UserRole.PATIENT and share.record.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Forbidden")

    png = generate_qr_png_bytes(_share_url(share.token))
    return Response(
        content=png,
        media_type="image/png",
        headers={"Content-Disposition": f'inline; filename="mediconnect-qr-{share.id[:8]}.png"'},
    )


@router.post("/{share_id}/revoke", response_model=ShareTokenOut)
def revoke_share(
    share_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    share = db.query(ShareToken).filter(ShareToken.id == share_id).first()
    if not share:
        raise HTTPException(status_code=404, detail="Share token not found")
    if current_user.role == UserRole.PATIENT and share.record.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Forbidden")

    share.is_revoked = True
    db.commit()
    db.refresh(share)

    log_audit(
        db,
        action="SHARE_REVOKE",
        resource_type="share_token",
        resource_id=share.id,
        user_id=current_user.id,
        request=request,
    )
    return _serialize_share(share, share.record.title)


@router.get("/public/{token}", response_model=SharedRecordView)
def view_shared_record(
    token: str,
    request: Request,
    db: Session = Depends(get_db),
):
    """Public read-only endpoint opened when scanning a MediConnect QR code."""
    share = db.query(ShareToken).filter(ShareToken.token == token).first()
    if not share:
        raise HTTPException(status_code=404, detail="Share link not found or invalid")
    if share.is_revoked:
        raise HTTPException(status_code=410, detail="This share link has been revoked")

    expires_at = share.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=410, detail="This share link has expired")
    if share.view_count >= share.max_views:
        raise HTTPException(status_code=410, detail="Maximum view limit reached for this link")

    share.view_count += 1
    db.commit()

    record = share.record
    patient_name = record.owner.full_name if record.owner else "Patient"

    log_audit(
        db,
        action="SHARE_VIEWED",
        resource_type="share_token",
        resource_id=share.id,
        details=f"Public QR view #{share.view_count}/{share.max_views} of '{record.title}'",
        request=request,
    )

    return SharedRecordView(
        title=record.title,
        category=record.category,
        provider_name=record.provider_name,
        record_date=record.record_date,
        original_filename=record.original_filename,
        content_type=record.content_type,
        patient_name=patient_name,
        ai_summary=record.ai_summary if share.include_ai_summary else None,
        ai_summary_structured=record.ai_summary_structured if share.include_ai_summary else None,
        extracted_text=record.extracted_text if share.include_extracted_text else None,
        expires_at=share.expires_at,
        views_remaining=max(0, share.max_views - share.view_count),
        label=share.label,
    )
