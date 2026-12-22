import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class UserRole(str, enum.Enum):
    PATIENT = "patient"
    DOCTOR = "doctor"
    ADMIN = "admin"


class RecordCategory(str, enum.Enum):
    LAB_REPORT = "lab_report"
    PRESCRIPTION = "prescription"
    IMAGING = "imaging"
    DISCHARGE_SUMMARY = "discharge_summary"
    VACCINATION = "vaccination"
    OTHER = "other"


class ProcessingStatus(str, enum.Enum):
    UPLOADED = "uploaded"
    OCR_COMPLETED = "ocr_completed"
    SUMMARIZED = "summarized"
    FAILED = "failed"


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=new_uuid)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(150), nullable=False)
    hashed_password = Column(String(255), nullable=True)  # Nullable for OAuth-only users
    role = Column(Enum(UserRole), default=UserRole.PATIENT, nullable=False)
    oauth_provider = Column(String(50), nullable=True)
    oauth_subject = Column(String(255), nullable=True, index=True)
    phone = Column(String(40), nullable=True)
    specialization = Column(String(120), nullable=True)  # For doctors
    blood_group = Column(String(10), nullable=True)  # For patients
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    records = relationship(
        "MedicalRecord",
        back_populates="owner",
        cascade="all, delete-orphan",
        foreign_keys="MedicalRecord.owner_id",
    )
    audit_logs = relationship("AuditLog", back_populates="user")


class MedicalRecord(Base):
    __tablename__ = "medical_records"

    id = Column(String(36), primary_key=True, default=new_uuid)
    owner_id = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    uploaded_by_id = Column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    title = Column(String(200), nullable=False)
    category = Column(Enum(RecordCategory), default=RecordCategory.LAB_REPORT, nullable=False)
    provider_name = Column(String(160), nullable=True)  # Hospital / Lab / Doctor name
    record_date = Column(String(32), nullable=True)  # ISO date string YYYY-MM-DD
    notes = Column(Text, nullable=True)

    # Storage metadata
    original_filename = Column(String(255), nullable=False)
    content_type = Column(String(120), nullable=False)
    file_size_bytes = Column(Integer, default=0, nullable=False)
    storage_backend = Column(String(30), default="local", nullable=False)
    storage_path = Column(String(500), nullable=False)  # Local path or Cloudinary public_id/URL
    storage_url = Column(String(500), nullable=True)

    # OCR & AI fields
    status = Column(
        Enum(ProcessingStatus), default=ProcessingStatus.UPLOADED, nullable=False
    )
    extracted_text = Column(Text, nullable=True)
    ocr_engine = Column(String(60), nullable=True)
    ai_summary = Column(Text, nullable=True)
    ai_summary_structured = Column(JSON, nullable=True)
    ai_provider_used = Column(String(60), nullable=True)
    is_indexed_for_rag = Column(Boolean, default=False, nullable=False)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    owner = relationship("User", back_populates="records", foreign_keys=[owner_id])
    share_tokens = relationship(
        "ShareToken", back_populates="record", cascade="all, delete-orphan"
    )


class ShareToken(Base):
    __tablename__ = "share_tokens"

    id = Column(String(36), primary_key=True, default=new_uuid)
    record_id = Column(
        String(36),
        ForeignKey("medical_records.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    created_by_id = Column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    token = Column(String(96), unique=True, index=True, nullable=False)
    label = Column(String(120), nullable=True)  # e.g., "Dr. Sharma Consultation"
    expires_at = Column(DateTime(timezone=True), nullable=False)
    max_views = Column(Integer, default=10, nullable=False)
    view_count = Column(Integer, default=0, nullable=False)
    is_revoked = Column(Boolean, default=False, nullable=False)
    include_ai_summary = Column(Boolean, default=True, nullable=False)
    include_extracted_text = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    record = relationship("MedicalRecord", back_populates="share_tokens")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=new_uuid)
    user_id = Column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    action = Column(String(80), nullable=False, index=True)
    resource_type = Column(String(60), nullable=False)
    resource_id = Column(String(36), nullable=True)
    details = Column(Text, nullable=True)
    ip_address = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)

    user = relationship("User", back_populates="audit_logs")
