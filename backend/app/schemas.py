from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import ProcessingStatus, RecordCategory, UserRole


# ---- Auth & Users ----
class UserRegister(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=150)
    password: str = Field(min_length=8, max_length=128)
    role: UserRole = UserRole.PATIENT
    phone: Optional[str] = None
    specialization: Optional[str] = None
    blood_group: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: EmailStr
    full_name: str
    role: UserRole
    oauth_provider: Optional[str] = None
    phone: Optional[str] = None
    specialization: Optional[str] = None
    blood_group: Optional[str] = None
    is_active: bool
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut


class RefreshRequest(BaseModel):
    refresh_token: str


# ---- Medical Records ----
class StructuredSummary(BaseModel):
    overview: str
    key_findings: List[str] = []
    medications: List[str] = []
    abnormal_values: List[str] = []
    recommended_actions: List[str] = []
    disclaimer: str = (
        "AI-generated summary for informational purposes only. "
        "Always consult a licensed physician."
    )


class MedicalRecordOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    owner_id: str
    title: str
    category: RecordCategory
    provider_name: Optional[str] = None
    record_date: Optional[str] = None
    notes: Optional[str] = None
    original_filename: str
    content_type: str
    file_size_bytes: int
    storage_backend: str
    storage_url: Optional[str] = None
    status: ProcessingStatus
    extracted_text: Optional[str] = None
    ocr_engine: Optional[str] = None
    ai_summary: Optional[str] = None
    ai_summary_structured: Optional[Dict[str, Any]] = None
    ai_provider_used: Optional[str] = None
    is_indexed_for_rag: bool
    created_at: datetime
    updated_at: datetime


class SummarizeRequest(BaseModel):
    provider: Optional[str] = None  # optional override: "groq" | "openai"


# ---- QR Share ----
class ShareTokenCreate(BaseModel):
    record_id: str
    label: Optional[str] = Field(default=None, max_length=120)
    expires_in_hours: int = Field(default=24, ge=1, le=720)
    max_views: int = Field(default=10, ge=1, le=100)
    include_ai_summary: bool = True
    include_extracted_text: bool = True


class ShareTokenOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    record_id: str
    record_title: Optional[str] = None
    token: str
    label: Optional[str] = None
    share_url: str
    qr_code_base64: str
    expires_at: datetime
    max_views: int
    view_count: int
    is_revoked: bool
    include_ai_summary: bool
    include_extracted_text: bool
    created_at: datetime


class SharedRecordView(BaseModel):
    title: str
    category: RecordCategory
    provider_name: Optional[str] = None
    record_date: Optional[str] = None
    original_filename: str
    content_type: str
    patient_name: str
    ai_summary: Optional[str] = None
    ai_summary_structured: Optional[Dict[str, Any]] = None
    extracted_text: Optional[str] = None
    expires_at: datetime
    views_remaining: int
    label: Optional[str] = None


# ---- RAG ----
class RagQueryRequest(BaseModel):
    question: str = Field(min_length=2, max_length=1000)
    record_ids: Optional[List[str]] = None
    top_k: int = Field(default=4, ge=1, le=10)


class RagSource(BaseModel):
    record_id: str
    title: str
    snippet: str
    score: Optional[float] = None


class RagQueryResponse(BaseModel):
    answer: str
    sources: List[RagSource]
    provider: str
    indexed_records: int


# ---- Audit Logs ----
class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    details: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: datetime


# ---- Dashboard ----
class DashboardStats(BaseModel):
    total_records: int
    summarized_records: int
    indexed_records: int
    active_shares: int
    total_share_views: int
    recent_records: List[MedicalRecordOut]
