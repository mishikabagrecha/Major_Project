import os
import uuid
from datetime import datetime, timezone
import hashlib
from typing import Optional, List
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form, Request
from sqlalchemy import select, func, or_, desc, asc
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from backend.app.core.config import settings
from backend.app.db.session import get_db
from backend.app.models.entities import (
    User, Incident, Evidence, IncidentAnalysis, Recommendation,
    StatusHistory, AnalystNote, AuditLog
)
from backend.app.schemas import (
    IncidentCreate, IncidentStatusUpdate, IncidentListItem,
    IncidentDetailResponse, PaginatedIncidents, EvidenceResponse,
    AnalysisResponse, RecommendationResponse, StatusHistoryResponse,
    AnalystNoteCreate, AnalystNoteResponse, IndicatorItem,
    AnalystSummary, AssignIncidentRequest, ResolveIncidentRequest, FalsePositiveRequest
)
from backend.app.api.deps import get_current_user, require_analyst_or_admin
from backend.app.services.analysis_engine import generate_incident_analysis

router = APIRouter()


async def get_next_incident_number(db: AsyncSession) -> str:
    """Generates the next sequential incident number (e.g. INC-2026-006)."""
    year = datetime.now().year
    stmt = select(func.count(Incident.id))
    result = await db.execute(stmt)
    count = result.scalar_one() or 0
    return f"INC-{year}-{count + 1:03d}"


@router.get("", response_model=PaginatedIncidents)
async def list_incidents(
    category: Optional[str] = None,
    severity: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    search: Optional[str] = None,
    assigned_to_me: Optional[bool] = Query(False),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    sort_by: str = Query("reported_at", description="reported_at, severity, status, title"),
    sort_order: str = Query("desc", description="asc, desc"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    query = select(Incident).options(
        selectinload(Incident.reporter),
        selectinload(Incident.assigned_to),
        selectinload(Incident.evidence_files),
        selectinload(Incident.analysis),
    )

    # Role-based scoping: regular users only see their own incidents
    if current_user.role not in ("analyst", "admin"):
        query = query.where(Incident.reporter_id == current_user.id)

    # Filters
    if category and category != "all":
        query = query.where(Incident.category == category)
    if severity and severity != "all":
        query = query.where(Incident.severity == severity)
    if status_filter and status_filter != "all":
        query = query.where(Incident.status == status_filter)
    if assigned_to_me:
        query = query.where(Incident.assigned_to_id == current_user.id)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.where(
            or_(
                Incident.title.ilike(pattern),
                Incident.description.ilike(pattern),
                Incident.incident_number.ilike(pattern),
                Incident.affected_systems.ilike(pattern)
            )
        )

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    # Sorting
    sort_col = getattr(Incident, sort_by, Incident.reported_at)
    order_func = desc if sort_order.lower() == "desc" else asc
    query = query.order_by(order_func(sort_col))

    # Pagination
    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size)

    result = await db.execute(query)
    incidents = result.scalars().all()

    items = [
        IncidentListItem(
            id=str(inc.id),
            incident_number=inc.incident_number,
            title=inc.title,
            category=inc.category,
            severity=inc.severity,
            status=inc.status,
            description=inc.description,
            affected_systems=inc.affected_systems,
            reporter_id=str(inc.reporter_id),
            reporter_name=inc.reporter.full_name if inc.reporter else None,
            assigned_to_id=str(inc.assigned_to_id) if inc.assigned_to_id else None,
            assigned_to_name=inc.assigned_to.full_name if inc.assigned_to else None,
            reported_at=inc.reported_at,
            updated_at=inc.updated_at,
            evidence_count=len(inc.evidence_files) if inc.evidence_files else 0,
            has_analysis=inc.analysis is not None,
        )
        for inc in incidents
    ]

    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return PaginatedIncidents(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )


@router.post("", response_model=IncidentListItem, status_code=status.HTTP_201_CREATED)
async def create_incident(
    data: IncidentCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    inc_number = await get_next_incident_number(db)
    now = datetime.now(timezone.utc)

    incident = Incident(
        id=uuid.uuid4(),
        incident_number=inc_number,
        title=data.title.strip(),
        category=data.category,
        severity=data.severity,
        status="new",
        description=data.description.strip(),
        affected_systems=data.affected_systems.strip() if data.affected_systems else None,
        reporter_id=current_user.id,
        reported_at=now,
        updated_at=now,
    )
    db.add(incident)

    # Initial status history
    hist = StatusHistory(
        id=uuid.uuid4(),
        incident_id=incident.id,
        old_status=None,
        new_status="new",
        changed_by_id=current_user.id,
        comment="Incident report created by user",
        changed_at=now
    )
    db.add(hist)

    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="INCIDENT_CREATED",
        entity_type="Incident",
        entity_id=str(incident.id),
        ip_address=request.client.host if request.client else None,
        details={"incident_number": inc_number, "category": data.category, "severity": data.severity}
    )
    db.add(audit)

    await db.commit()
    await db.refresh(incident)

    return IncidentListItem(
        id=str(incident.id),
        incident_number=incident.incident_number,
        title=incident.title,
        category=incident.category,
        severity=incident.severity,
        status=incident.status,
        description=incident.description,
        affected_systems=incident.affected_systems,
        reporter_id=str(incident.reporter_id),
        reporter_name=current_user.full_name,
        reported_at=incident.reported_at,
        updated_at=incident.updated_at,
        evidence_count=0,
        has_analysis=False,
    )


@router.get("/analysts", response_model=List[AnalystSummary])
async def list_analysts(
    current_user: User = Depends(require_analyst_or_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(User).where(User.role.in_(["analyst", "admin"]), User.is_active == True).order_by(User.full_name.asc())
    res = await db.execute(stmt)
    users = res.scalars().all()
    return [
        AnalystSummary(
            id=str(u.id),
            full_name=u.full_name,
            email=u.email,
            role=u.role
        )
        for u in users
    ]


@router.get("/{incident_id}", response_model=IncidentDetailResponse)
async def get_incident(
    incident_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    stmt = select(Incident).options(
        selectinload(Incident.reporter),
        selectinload(Incident.assigned_to),
        selectinload(Incident.resolved_by),
        selectinload(Incident.evidence_files),
        selectinload(Incident.analysis).selectinload(IncidentAnalysis.recommendations),
        selectinload(Incident.status_history),
        selectinload(Incident.notes).selectinload(AnalystNote.author),
    ).where(Incident.id == u_id)

    result = await db.execute(stmt)
    inc = result.scalar_one_or_none()

    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    # Authorization check
    if current_user.role not in ("analyst", "admin") and inc.reporter_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to view this incident"
        )

    # Format analysis response if present
    analysis_resp = None
    if inc.analysis:
        recs = [
            RecommendationResponse(
                id=str(r.id),
                analysis_id=str(r.analysis_id),
                action=r.action,
                priority=r.priority,
                category=r.category,
                order=r.order,
                is_completed=r.is_completed,
                completed_at=r.completed_at
            )
            for r in inc.analysis.recommendations
        ]
        indicators = [
            IndicatorItem(
                description=ind.get("description", ""),
                type=ind.get("type", "behavioral"),
                severity=ind.get("severity", "medium")
            )
            for ind in (inc.analysis.indicators or [])
        ]
        analysis_resp = AnalysisResponse(
            id=str(inc.analysis.id),
            incident_id=str(inc.analysis.incident_id),
            threat_level=inc.analysis.threat_level,
            threat_category=inc.analysis.threat_category,
            summary=inc.analysis.summary,
            confidence_score=inc.analysis.confidence_score,
            explanation=inc.analysis.explanation,
            indicators=indicators,
            analyst_notes=inc.analysis.analyst_notes,
            analyzed_at=inc.analysis.analyzed_at,
            model_version=inc.analysis.model_version,
            recommendations=recs
        )

    # Format notes (filter internal notes if student)
    notes_list = []
    for n in (inc.notes or []):
        if n.is_internal and current_user.role not in ("analyst", "admin"):
            continue
        notes_list.append(
            AnalystNoteResponse(
                id=str(n.id),
                incident_id=str(n.incident_id),
                author_id=str(n.author_id),
                author_name=n.author.full_name if n.author else "SOC Analyst",
                content=n.content,
                is_internal=n.is_internal,
                created_at=n.created_at
            )
        )

    evidence_list = [
        EvidenceResponse(
            id=str(ev.id),
            incident_id=str(ev.incident_id),
            file_name=ev.file_name,
            file_size=ev.file_size,
            file_type=ev.file_type,
            uploaded_at=ev.uploaded_at,
            file_hash=ev.file_hash
        )
        for ev in (inc.evidence_files or [])
    ]

    history_list = [
        StatusHistoryResponse(
            id=str(h.id),
            incident_id=str(h.incident_id),
            old_status=h.old_status,
            new_status=h.new_status,
            changed_by_name=None,
            comment=h.comment,
            changed_at=h.changed_at
        )
        for h in (inc.status_history or [])
    ]

    return IncidentDetailResponse(
        id=str(inc.id),
        incident_number=inc.incident_number,
        title=inc.title,
        category=inc.category,
        severity=inc.severity,
        status=inc.status,
        description=inc.description,
        affected_systems=inc.affected_systems,
        reporter_id=str(inc.reporter_id),
        reporter_name=inc.reporter.full_name if inc.reporter else None,
        assigned_to_id=str(inc.assigned_to_id) if inc.assigned_to_id else None,
        assigned_to_name=inc.assigned_to.full_name if inc.assigned_to else None,
        assigned_to_email=inc.assigned_to.email if inc.assigned_to else None,
        resolution_category=inc.resolution_category,
        resolution_summary=inc.resolution_summary,
        actions_taken=inc.actions_taken,
        resolved_at=inc.resolved_at,
        resolved_by_name=inc.resolved_by.full_name if inc.resolved_by else None,
        false_positive_reason=inc.false_positive_reason,
        reported_at=inc.reported_at,
        updated_at=inc.updated_at,
        evidence_files=evidence_list,
        analysis=analysis_resp,
        status_history=history_list,
        notes=notes_list
    )


@router.patch("/{incident_id}/status", response_model=IncidentListItem)
@router.put("/{incident_id}/status", response_model=IncidentListItem)
async def update_incident_status(
    incident_id: str,
    data: IncidentStatusUpdate,
    request: Request,
    current_user: User = Depends(require_analyst_or_admin),
    db: AsyncSession = Depends(get_db)
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    stmt = select(Incident).options(
        selectinload(Incident.reporter),
        selectinload(Incident.evidence_files),
        selectinload(Incident.analysis),
    ).where(Incident.id == u_id)
    result = await db.execute(stmt)
    inc = result.scalar_one_or_none()

    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    old_status = inc.status
    inc.status = data.status
    inc.updated_at = datetime.now(timezone.utc)

    # Record in history
    hist = StatusHistory(
        id=uuid.uuid4(),
        incident_id=inc.id,
        old_status=old_status,
        new_status=data.status,
        changed_by_id=current_user.id,
        comment=data.comment or f"Status updated to {data.status} by analyst",
        changed_at=datetime.now(timezone.utc)
    )
    db.add(hist)

    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="INCIDENT_STATUS_UPDATED",
        entity_type="Incident",
        entity_id=str(inc.id),
        ip_address=request.client.host if request.client else None,
        details={"old_status": old_status, "new_status": data.status, "comment": data.comment}
    )
    db.add(audit)

    await db.commit()
    await db.refresh(inc)

    return IncidentListItem(
        id=str(inc.id),
        incident_number=inc.incident_number,
        title=inc.title,
        category=inc.category,
        severity=inc.severity,
        status=inc.status,
        description=inc.description,
        affected_systems=inc.affected_systems,
        reporter_id=str(inc.reporter_id),
        reporter_name=inc.reporter.full_name if inc.reporter else None,
        assigned_to_id=str(inc.assigned_to_id) if inc.assigned_to_id else None,
        assigned_to_name=inc.assigned_to.full_name if inc.assigned_to else None,
        assigned_to_email=inc.assigned_to.email if inc.assigned_to else None,
        resolution_category=inc.resolution_category,
        resolution_summary=inc.resolution_summary,
        actions_taken=inc.actions_taken,
        resolved_at=inc.resolved_at,
        resolved_by_name=inc.resolved_by.full_name if inc.resolved_by else None,
        false_positive_reason=inc.false_positive_reason,
        reported_at=inc.reported_at,
        updated_at=inc.updated_at,
        evidence_count=len(inc.evidence_files) if inc.evidence_files else 0,
        has_analysis=inc.analysis is not None,
    )


class IncidentEscalateRequest(BaseModel):
    comment: Optional[str] = "Urgent security escalation requested via AI Incident Copilot"


@router.post("/{incident_id}/escalate", response_model=IncidentListItem)
async def escalate_incident(
    incident_id: str,
    request: Request,
    data: Optional[IncidentEscalateRequest] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    stmt = select(Incident).options(
        selectinload(Incident.reporter),
        selectinload(Incident.evidence_files),
        selectinload(Incident.analysis),
    ).where(Incident.id == u_id)
    result = await db.execute(stmt)
    inc = result.scalar_one_or_none()

    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    if current_user.role not in ("analyst", "admin") and inc.reporter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to escalate this incident")

    old_status = inc.status
    inc.status = "action_required"
    if inc.severity in ("low", "medium"):
        inc.severity = "high"
    now = datetime.now(timezone.utc)
    inc.updated_at = now

    escalation_reason = (data.comment if data and data.comment else "").strip() or "Urgent security escalation requested via AI Copilot"

    hist = StatusHistory(
        id=uuid.uuid4(),
        incident_id=inc.id,
        old_status=old_status,
        new_status="action_required",
        changed_by_id=current_user.id,
        comment=f"Escalated to SOC security team: {escalation_reason}",
        changed_at=now
    )
    db.add(hist)

    escalate_note = AnalystNote(
        id=uuid.uuid4(),
        incident_id=inc.id,
        author_id=current_user.id,
        content=f"[EMERGENCY ESCALATION] {escalation_reason}",
        is_internal=False,
        created_at=now
    )
    db.add(escalate_note)

    audit = AuditLog(
        user_id=current_user.id,
        action="INCIDENT_ESCALATED",
        entity_type="Incident",
        entity_id=str(inc.id),
        ip_address=request.client.host if request.client else None,
        details={"old_status": old_status, "new_status": "action_required", "reason": escalation_reason}
    )
    db.add(audit)

    await db.commit()
    await db.refresh(inc)

    return IncidentListItem(
        id=str(inc.id),
        incident_number=inc.incident_number,
        title=inc.title,
        category=inc.category,
        severity=inc.severity,
        status=inc.status,
        description=inc.description,
        affected_systems=inc.affected_systems,
        reporter_id=str(inc.reporter_id),
        reporter_name=inc.reporter.full_name if inc.reporter else None,
        assigned_to_id=str(inc.assigned_to_id) if inc.assigned_to_id else None,
        assigned_to_name=inc.assigned_to.full_name if inc.assigned_to else None,
        assigned_to_email=inc.assigned_to.email if inc.assigned_to else None,
        resolution_category=inc.resolution_category,
        resolution_summary=inc.resolution_summary,
        actions_taken=inc.actions_taken,
        resolved_at=inc.resolved_at,
        resolved_by_name=inc.resolved_by.full_name if inc.resolved_by else None,
        false_positive_reason=inc.false_positive_reason,
        reported_at=inc.reported_at,
        updated_at=inc.updated_at,
        evidence_count=len(inc.evidence_files) if inc.evidence_files else 0,
        has_analysis=inc.analysis is not None,
    )


@router.post("/{incident_id}/notes", response_model=AnalystNoteResponse)
async def add_analyst_note(
    incident_id: str,
    data: AnalystNoteCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    stmt = select(Incident).where(Incident.id == u_id)
    result = await db.execute(stmt)
    inc = result.scalar_one_or_none()

    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    if current_user.role not in ("analyst", "admin") and inc.reporter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to add notes to this incident")

    # Regular users can only post non-internal notes (public conversation entries)
    is_internal = data.is_internal if current_user.role in ("analyst", "admin") else False

    now = datetime.now(timezone.utc)
    note = AnalystNote(
        id=uuid.uuid4(),
        incident_id=inc.id,
        author_id=current_user.id,
        content=data.content.strip(),
        is_internal=is_internal,
        created_at=now
    )
    db.add(note)

    audit = AuditLog(
        user_id=current_user.id,
        action="NOTE_ADDED",
        entity_type="Incident",
        entity_id=str(inc.id),
        ip_address=request.client.host if request.client else None,
        details={"note_id": str(note.id), "is_internal": is_internal}
    )
    db.add(audit)

    await db.commit()
    await db.refresh(note)

    return AnalystNoteResponse(
        id=str(note.id),
        incident_id=str(note.incident_id),
        author_id=str(current_user.id),
        author_name=current_user.full_name,
        content=note.content,
        is_internal=note.is_internal,
        created_at=note.created_at
    )


@router.post("/{incident_id}/evidence", response_model=EvidenceResponse)
async def upload_evidence(
    incident_id: str,
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    stmt = select(Incident).where(Incident.id == u_id)
    result = await db.execute(stmt)
    inc = result.scalar_one_or_none()

    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    # Authorization
    if current_user.role not in ("analyst", "admin") and inc.reporter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to attach files to this incident")

    # Sanitize and validate filename & extension
    original_name = file.filename or "evidence"
    clean_name = os.path.basename(original_name).replace("..", "").strip()
    ext = clean_name.split(".")[-1].lower() if "." in clean_name else ""

    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File extension '.{ext}' is not permitted. Allowed: {', '.join(sorted(settings.ALLOWED_EXTENSIONS))}"
        )

    # Read and validate file content
    content = await file.read()
    if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"File size exceeds maximum permitted limit ({settings.MAX_UPLOAD_SIZE_BYTES // (1024*1024)}MB)"
        )

    # Compute SHA-256 hash
    file_hash = hashlib.sha256(content).hexdigest()

    # Ensure upload directory exists
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    saved_filename = f"{u_id}_{uuid.uuid4().hex[:8]}_{clean_name}"
    storage_path = os.path.join(settings.UPLOAD_DIR, saved_filename)

    with open(storage_path, "wb") as f:
        f.write(content)

    evidence = Evidence(
        id=uuid.uuid4(),
        incident_id=inc.id,
        file_name=clean_name,
        file_size=len(content),
        file_type=file.content_type or "application/octet-stream",
        storage_path=storage_path,
        file_hash=file_hash,
        uploaded_by_id=current_user.id,
        uploaded_at=datetime.now(timezone.utc)
    )
    db.add(evidence)

    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="EVIDENCE_UPLOADED",
        entity_type="Evidence",
        entity_id=str(evidence.id),
        ip_address=request.client.host if request and request.client else None,
        details={"file_name": clean_name, "file_size": len(content), "hash": file_hash}
    )
    db.add(audit)

    await db.commit()
    await db.refresh(evidence)

    return EvidenceResponse(
        id=str(evidence.id),
        incident_id=str(evidence.incident_id),
        file_name=evidence.file_name,
        file_size=evidence.file_size,
        file_type=evidence.file_type,
        uploaded_at=evidence.uploaded_at,
        file_hash=evidence.file_hash
    )


@router.patch("/{incident_id}/assign", response_model=IncidentListItem)
async def assign_incident(
    incident_id: str,
    body: AssignIncidentRequest,
    current_user: User = Depends(require_analyst_or_admin),
    db: AsyncSession = Depends(get_db)
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    stmt = select(Incident).options(
        selectinload(Incident.reporter),
        selectinload(Incident.assigned_to),
        selectinload(Incident.evidence_files),
        selectinload(Incident.analysis),
    ).where(Incident.id == u_id)
    res = await db.execute(stmt)
    inc = res.scalar_one_or_none()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    assignee = None
    if body.assigned_to_id:
        try:
            assignee_uuid = uuid.UUID(body.assigned_to_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid analyst UUID format")
        user_res = await db.execute(select(User).where(User.id == assignee_uuid, User.role.in_(["analyst", "admin"])))
        assignee = user_res.scalar_one_or_none()
        if not assignee:
            raise HTTPException(status_code=404, detail="Target analyst not found")
        inc.assigned_to_id = assignee.id
        action_comment = body.comment or f"Assigned to {assignee.full_name} ({assignee.email})"
    else:
        inc.assigned_to_id = None
        action_comment = body.comment or "Incident unassigned"

    if inc.status in ("new", "submitted") and inc.assigned_to_id is not None:
        old_status = inc.status
        inc.status = "in_review"
    else:
        old_status = inc.status

    history = StatusHistory(
        incident_id=inc.id,
        old_status=old_status,
        new_status=inc.status,
        changed_by_id=current_user.id,
        comment=action_comment
    )
    db.add(history)
    db.add(AuditLog(
        user_id=current_user.id,
        action="assign_incident",
        entity_type="incident",
        entity_id=str(inc.id),
        details={"assigned_to_id": body.assigned_to_id, "comment": action_comment}
    ))
    await db.commit()
    await db.refresh(inc)

    return IncidentListItem(
        id=str(inc.id),
        incident_number=inc.incident_number,
        title=inc.title,
        category=inc.category,
        severity=inc.severity,
        status=inc.status,
        description=inc.description,
        affected_systems=inc.affected_systems,
        reporter_id=str(inc.reporter_id),
        reporter_name=inc.reporter.full_name if inc.reporter else None,
        assigned_to_id=str(inc.assigned_to_id) if inc.assigned_to_id else None,
        assigned_to_name=assignee.full_name if assignee else None,
        reported_at=inc.reported_at,
        updated_at=inc.updated_at,
        evidence_count=len(inc.evidence_files) if inc.evidence_files else 0,
        has_analysis=inc.analysis is not None,
    )


@router.post("/{incident_id}/resolve", response_model=IncidentListItem)
async def resolve_incident(
    incident_id: str,
    body: ResolveIncidentRequest,
    current_user: User = Depends(require_analyst_or_admin),
    db: AsyncSession = Depends(get_db)
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    stmt = select(Incident).options(
        selectinload(Incident.reporter),
        selectinload(Incident.assigned_to),
        selectinload(Incident.evidence_files),
        selectinload(Incident.analysis),
    ).where(Incident.id == u_id)
    res = await db.execute(stmt)
    inc = res.scalar_one_or_none()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    old_status = inc.status
    inc.status = "resolved"
    inc.resolution_category = body.resolution_category.strip()
    inc.resolution_summary = body.resolution_summary.strip()
    inc.actions_taken = body.actions_taken.strip()
    inc.resolved_at = datetime.now(timezone.utc)
    inc.resolved_by_id = current_user.id

    history = StatusHistory(
        incident_id=inc.id,
        old_status=old_status,
        new_status="resolved",
        changed_by_id=current_user.id,
        comment=f"Resolved ({inc.resolution_category}): {inc.resolution_summary[:120]}"
    )
    db.add(history)
    db.add(AuditLog(
        user_id=current_user.id,
        action="resolve_incident",
        entity_type="incident",
        entity_id=str(inc.id),
        details={"resolution_category": inc.resolution_category}
    ))
    await db.commit()
    await db.refresh(inc)

    return IncidentListItem(
        id=str(inc.id),
        incident_number=inc.incident_number,
        title=inc.title,
        category=inc.category,
        severity=inc.severity,
        status=inc.status,
        description=inc.description,
        affected_systems=inc.affected_systems,
        reporter_id=str(inc.reporter_id),
        reporter_name=inc.reporter.full_name if inc.reporter else None,
        assigned_to_id=str(inc.assigned_to_id) if inc.assigned_to_id else None,
        assigned_to_name=inc.assigned_to.full_name if inc.assigned_to else None,
        reported_at=inc.reported_at,
        updated_at=inc.updated_at,
        evidence_count=len(inc.evidence_files) if inc.evidence_files else 0,
        has_analysis=inc.analysis is not None,
    )


@router.post("/{incident_id}/false-positive", response_model=IncidentListItem)
async def report_false_positive(
    incident_id: str,
    body: FalsePositiveRequest,
    current_user: User = Depends(require_analyst_or_admin),
    db: AsyncSession = Depends(get_db)
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    stmt = select(Incident).options(
        selectinload(Incident.reporter),
        selectinload(Incident.assigned_to),
        selectinload(Incident.evidence_files),
        selectinload(Incident.analysis),
    ).where(Incident.id == u_id)
    res = await db.execute(stmt)
    inc = res.scalar_one_or_none()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    old_status = inc.status
    inc.status = "false_positive"
    inc.false_positive_reason = body.explanation.strip()
    inc.resolved_at = datetime.now(timezone.utc)
    inc.resolved_by_id = current_user.id

    history = StatusHistory(
        incident_id=inc.id,
        old_status=old_status,
        new_status="false_positive",
        changed_by_id=current_user.id,
        comment=f"Marked as False Positive: {inc.false_positive_reason[:120]}"
    )
    db.add(history)
    db.add(AuditLog(
        user_id=current_user.id,
        action="false_positive_incident",
        entity_type="incident",
        entity_id=str(inc.id),
        details={"explanation": inc.false_positive_reason}
    ))
    await db.commit()
    await db.refresh(inc)

    return IncidentListItem(
        id=str(inc.id),
        incident_number=inc.incident_number,
        title=inc.title,
        category=inc.category,
        severity=inc.severity,
        status=inc.status,
        description=inc.description,
        affected_systems=inc.affected_systems,
        reporter_id=str(inc.reporter_id),
        reporter_name=inc.reporter.full_name if inc.reporter else None,
        assigned_to_id=str(inc.assigned_to_id) if inc.assigned_to_id else None,
        assigned_to_name=inc.assigned_to.full_name if inc.assigned_to else None,
        reported_at=inc.reported_at,
        updated_at=inc.updated_at,
        evidence_count=len(inc.evidence_files) if inc.evidence_files else 0,
        has_analysis=inc.analysis is not None,
    )
