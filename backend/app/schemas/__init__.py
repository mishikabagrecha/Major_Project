import uuid
from datetime import datetime
from typing import Optional, List, Any, Dict
from pydantic import BaseModel, EmailStr, Field


# ─── Auth & User Schemas ────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, description="Minimum 8 characters")
    full_name: str = Field(..., min_length=2)
    role: str = Field(default="student", description="student, staff, analyst, admin")
    department: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    department: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


# ─── Evidence Schemas ──────────────────────────────────────────────────────────

class EvidenceResponse(BaseModel):
    id: str
    incident_id: str
    file_name: str
    file_size: int
    file_type: str
    uploaded_at: datetime
    file_hash: Optional[str] = None

    class Config:
        from_attributes = True


# ─── Recommendation & Analysis Schemas ─────────────────────────────────────────

class IndicatorItem(BaseModel):
    description: str
    type: str  # url, domain, ip, header, behavioral, artifact
    severity: str  # critical, high, medium, low


class RecommendationResponse(BaseModel):
    id: str
    analysis_id: str
    action: str
    priority: str
    category: str
    order: int
    is_completed: bool
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class RecommendationToggle(BaseModel):
    is_completed: bool


class AnalysisResponse(BaseModel):
    id: str
    incident_id: str
    threat_level: str
    threat_category: str
    summary: str
    confidence_score: float
    explanation: str
    indicators: List[IndicatorItem]
    analyst_notes: Optional[str] = None
    analyzed_at: datetime
    model_version: str
    recommendations: List[RecommendationResponse] = []
    follow_up_questions: List[str] = []
    is_rule_based_fallback: bool = False
    safe_guidance_notice: Optional[str] = None

    class Config:
        from_attributes = True


# ─── Analyst Note Schemas ──────────────────────────────────────────────────────

class AnalystNoteCreate(BaseModel):
    content: str = Field(..., min_length=1)
    is_internal: bool = True


class AnalystNoteResponse(BaseModel):
    id: str
    incident_id: str
    author_id: str
    author_name: str
    content: str
    is_internal: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Status History Schemas ────────────────────────────────────────────────────

class StatusHistoryResponse(BaseModel):
    id: str
    incident_id: str
    old_status: Optional[str] = None
    new_status: str
    changed_by_name: Optional[str] = None
    comment: Optional[str] = None
    changed_at: datetime

    class Config:
        from_attributes = True


# ─── Incident Schemas ──────────────────────────────────────────────────────────

class IncidentCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    category: str = Field(..., description="phishing, ransomware, unauthorized_access, data_breach, ddos, malware")
    severity: str = Field(default="medium", description="critical, high, medium, low")
    description: str = Field(..., min_length=10)
    affected_systems: Optional[str] = None


class IncidentStatusUpdate(BaseModel):
    status: str = Field(..., description="new, in_review, analyzed, action_required, resolved")
    comment: Optional[str] = None


class IncidentListItem(BaseModel):
    id: str
    incident_number: str
    title: str
    category: str
    severity: str
    status: str
    description: str
    affected_systems: Optional[str] = None
    reporter_id: str
    reporter_name: Optional[str] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    reported_at: datetime
    updated_at: datetime
    evidence_count: int = 0
    has_analysis: bool = False

    class Config:
        from_attributes = True


class IncidentDetailResponse(BaseModel):
    id: str
    incident_number: str
    title: str
    category: str
    severity: str
    status: str
    description: str
    affected_systems: Optional[str] = None
    reporter_id: str
    reporter_name: Optional[str] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    assigned_to_email: Optional[str] = None
    resolution_category: Optional[str] = None
    resolution_summary: Optional[str] = None
    actions_taken: Optional[str] = None
    resolved_at: Optional[datetime] = None
    resolved_by_name: Optional[str] = None
    false_positive_reason: Optional[str] = None
    reported_at: datetime
    updated_at: datetime
    evidence_files: List[EvidenceResponse] = []
    analysis: Optional[AnalysisResponse] = None
    status_history: List[StatusHistoryResponse] = []
    notes: List[AnalystNoteResponse] = []

    class Config:
        from_attributes = True


class PaginatedIncidents(BaseModel):
    items: List[IncidentListItem]
    total: int
    page: int
    page_size: int
    total_pages: int


# ─── Dashboard Summary Schemas ─────────────────────────────────────────────────

class MetricStats(BaseModel):
    total_incidents: int
    in_review: int
    resolved: int
    critical: int
    open_incidents: Optional[int] = None
    high_critical: Optional[int] = None
    unassigned: Optional[int] = None
    assigned_to_me: int = 0
    pending_investigations: int = 0


class AnalystSummary(BaseModel):
    id: str
    full_name: str
    email: str
    role: str


class AssignIncidentRequest(BaseModel):
    assigned_to_id: Optional[str] = None
    comment: Optional[str] = None


class ResolveIncidentRequest(BaseModel):
    resolution_category: str = Field(..., min_length=2, max_length=100)
    resolution_summary: str = Field(..., min_length=10)
    actions_taken: str = Field(..., min_length=5)


class FalsePositiveRequest(BaseModel):
    explanation: str = Field(..., min_length=10)


class CategoryCount(BaseModel):
    category: str
    count: int


class StatusCount(BaseModel):
    status: str
    count: int


class SeverityCount(BaseModel):
    severity: str
    count: int


class ActivityEvent(BaseModel):
    id: str
    type: str  # created, analyzed, status_changed, note_added
    description: str
    timestamp: datetime
    incident_id: Optional[str] = None
    incident_number: Optional[str] = None


class DashboardSummary(BaseModel):
    metrics: MetricStats
    category_distribution: List[CategoryCount]
    status_breakdown: List[StatusCount]
    severity_distribution: List[SeverityCount] = []
    recent_incidents: List[IncidentListItem]
    activity_timeline: List[ActivityEvent]

