from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AuditLog, User, UserRole
from app.schemas import AuditLogOut, UserOut
from app.security import get_current_user, require_roles

router = APIRouter(prefix="/admin", tags=["Audit & RBAC"])


@router.get("/audit-logs", response_model=List[AuditLogOut])
def get_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(AuditLog)
    if current_user.role == UserRole.PATIENT:
        query = query.filter(AuditLog.user_id == current_user.id)
    logs = query.order_by(AuditLog.created_at.desc()).limit(limit).all()

    user_ids = {log.user_id for log in logs if log.user_id}
    users_map = (
        {u.id: u.email for u in db.query(User).filter(User.id.in_(user_ids)).all()}
        if user_ids
        else {}
    )

    return [
        AuditLogOut(
            id=log.id,
            user_id=log.user_id,
            user_email=users_map.get(log.user_id),
            action=log.action,
            resource_type=log.resource_type,
            resource_id=log.resource_id,
            details=log.details,
            ip_address=log.ip_address,
            created_at=log.created_at,
        )
        for log in logs
    ]


@router.get("/users", response_model=List[UserOut])
def list_users(
    _current_user: User = Depends(require_roles(UserRole.DOCTOR, UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    return db.query(User).order_by(User.created_at.desc()).all()
