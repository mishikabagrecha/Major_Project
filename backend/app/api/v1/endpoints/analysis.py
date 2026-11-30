import uuid
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from backend.app.db.session import get_db
from backend.app.models.entities import (
    User, Incident, IncidentAnalysis, Recommendation, AuditLog, StatusHistory
)
from backend.app.schemas import (
    AnalysisResponse, RecommendationResponse, RecommendationToggle, IndicatorItem
)
from backend.app.api.deps import get_current_user
from backend.app.ml.pipeline import copilot_pipeline

router = APIRouter()


@router.get("/{incident_id}/analysis", response_model=AnalysisResponse)
async def get_incident_analysis(
    incident_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    stmt = select(Incident).options(
        selectinload(Incident.evidence_files)
    ).where(Incident.id == u_id)
    result = await db.execute(stmt)
    inc = result.scalar_one_or_none()

    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    # Authorization
    if current_user.role not in ("analyst", "admin") and inc.reporter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view analysis for this incident")

    analysis_stmt = select(IncidentAnalysis).options(
        selectinload(IncidentAnalysis.recommendations)
    ).where(IncidentAnalysis.incident_id == u_id)
    analysis_res = await db.execute(analysis_stmt)
    analysis = analysis_res.scalar_one_or_none()

    if not analysis:
        # If no analysis exists yet, auto-generate on first request
        return await perform_analysis_for_incident(inc, current_user, db, client_ip=None)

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
        for r in analysis.recommendations
    ]
    indicators = [
        IndicatorItem(
            description=ind.get("description", ""),
            type=ind.get("type", "behavioral"),
            severity=ind.get("severity", "medium")
        )
        for ind in (analysis.indicators or [])
    ]

    return AnalysisResponse(
        id=str(analysis.id),
        incident_id=str(analysis.incident_id),
        threat_level=analysis.threat_level,
        threat_category=analysis.threat_category,
        summary=analysis.summary,
        confidence_score=analysis.confidence_score,
        explanation=analysis.explanation,
        indicators=indicators,
        analyst_notes=analysis.analyst_notes,
        analyzed_at=analysis.analyzed_at,
        model_version=analysis.model_version,
        recommendations=recs
    )


@router.post("/{incident_id}/analyze", response_model=AnalysisResponse)
async def trigger_incident_analysis(
    incident_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    stmt = select(Incident).options(
        selectinload(Incident.evidence_files)
    ).where(Incident.id == u_id)
    result = await db.execute(stmt)
    inc = result.scalar_one_or_none()

    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    if current_user.role not in ("analyst", "admin") and inc.reporter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to trigger analysis for this incident")

    client_ip = request.client.host if request.client else None
    return await perform_analysis_for_incident(inc, current_user, db, client_ip=client_ip)


async def perform_analysis_for_incident(
    inc: Incident,
    current_user: User,
    db: AsyncSession,
    client_ip: Optional[str] = None
) -> AnalysisResponse:
    # Run AI Copilot Pipeline (NLP classification + indicator extraction + severity policy)
    evidence_names = [e.file_name for e in (inc.evidence_files or [])] if hasattr(inc, "evidence_files") and inc.evidence_files else []
    analysis_data = copilot_pipeline.analyze_incident(
        title=inc.title,
        category=inc.category,
        severity=inc.severity,
        description=inc.description,
        affected_systems=inc.affected_systems or "",
        evidence_filenames=evidence_names
    )

    # Check for existing analysis to update, or create new
    analysis_stmt = select(IncidentAnalysis).options(
        selectinload(IncidentAnalysis.recommendations)
    ).where(IncidentAnalysis.incident_id == inc.id)
    res = await db.execute(analysis_stmt)
    existing_analysis = res.scalar_one_or_none()

    now = datetime.now(timezone.utc)

    if existing_analysis:
        existing_analysis.threat_level = analysis_data["threat_level"]
        existing_analysis.threat_category = analysis_data["threat_category"]
        existing_analysis.summary = analysis_data["summary"]
        existing_analysis.confidence_score = analysis_data["confidence_score"]
        existing_analysis.explanation = analysis_data["explanation"]
        existing_analysis.indicators = analysis_data["indicators"]
        existing_analysis.analyzed_at = now
        analysis = existing_analysis
    else:
        analysis = IncidentAnalysis(
            id=uuid.uuid4(),
            incident_id=inc.id,
            threat_level=analysis_data["threat_level"],
            threat_category=analysis_data["threat_category"],
            summary=analysis_data["summary"],
            confidence_score=analysis_data["confidence_score"],
            explanation=analysis_data["explanation"],
            indicators=analysis_data["indicators"],
            analyst_notes="Automated incident copilot assessment performed.",
            analyzed_at=now,
            model_version=analysis_data["model_version"]
        )
        db.add(analysis)
        await db.flush()

        for rec in analysis_data["recommendations"]:
            r = Recommendation(
                id=uuid.uuid4(),
                analysis_id=analysis.id,
                action=rec["action"],
                priority=rec["priority"],
                category=rec["category"],
                order=rec["order"],
                is_completed=False
            )
            db.add(r)

    # If incident was 'new', update status to 'analyzed'
    if inc.status == "new":
        inc.status = "analyzed"
        inc.updated_at = now
        hist = StatusHistory(
            id=uuid.uuid4(),
            incident_id=inc.id,
            old_status="new",
            new_status="analyzed",
            changed_by_id=current_user.id,
            comment="Status automatically advanced to analyzed upon copilot assessment",
            changed_at=now
        )
        db.add(hist)

    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="INCIDENT_ANALYZED",
        entity_type="IncidentAnalysis",
        entity_id=str(analysis.id),
        ip_address=client_ip,
        details={"threat_level": analysis.threat_level, "confidence": analysis.confidence_score}
    )
    db.add(audit)

    await db.commit()
    await db.refresh(analysis)

    # Re-query with recommendations
    final_stmt = select(IncidentAnalysis).options(
        selectinload(IncidentAnalysis.recommendations)
    ).where(IncidentAnalysis.id == analysis.id)
    final_res = await db.execute(final_stmt)
    refreshed = final_res.scalar_one()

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
        for r in refreshed.recommendations
    ]
    indicators = [
        IndicatorItem(
            description=ind.get("description", ""),
            type=ind.get("type", "behavioral"),
            severity=ind.get("severity", "medium")
        )
        for ind in (refreshed.indicators or [])
    ]

    return AnalysisResponse(
        id=str(refreshed.id),
        incident_id=str(refreshed.incident_id),
        threat_level=refreshed.threat_level,
        threat_category=refreshed.threat_category,
        summary=refreshed.summary,
        confidence_score=refreshed.confidence_score,
        explanation=refreshed.explanation,
        indicators=indicators,
        analyst_notes=refreshed.analyst_notes,
        analyzed_at=refreshed.analyzed_at,
        model_version=refreshed.model_version,
        recommendations=recs
    )


@router.patch("/{incident_id}/recommendations/{rec_id}", response_model=RecommendationResponse)
async def toggle_recommendation(
    incident_id: str,
    rec_id: str,
    data: RecommendationToggle,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        r_id = uuid.UUID(rec_id)
        inc_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format")

    stmt = select(Recommendation).options(
        selectinload(Recommendation.analysis)
    ).where(Recommendation.id == r_id)
    result = await db.execute(stmt)
    rec = result.scalar_one_or_none()

    if not rec or rec.analysis.incident_id != inc_id:
        raise HTTPException(status_code=404, detail="Recommendation item not found")

    rec.is_completed = data.is_completed
    rec.completed_at = datetime.now(timezone.utc) if data.is_completed else None
    rec.completed_by_id = current_user.id if data.is_completed else None

    await db.commit()
    await db.refresh(rec)

    return RecommendationResponse(
        id=str(rec.id),
        analysis_id=str(rec.analysis_id),
        action=rec.action,
        priority=rec.priority,
        category=rec.category,
        order=rec.order,
        is_completed=rec.is_completed,
        completed_at=rec.completed_at
    )


from pydantic import BaseModel
from backend.app.ml.url_analyzer import analyze_url_safely


class UrlAnalysisRequest(BaseModel):
    url: str


class IncidentTriageRequest(BaseModel):
    title: Optional[str] = "Incident Triage"
    description: str
    category: Optional[str] = "other"
    severity: Optional[str] = "medium"
    affected_systems: Optional[str] = ""


@router.post("/analyze-url")
async def analyze_url_endpoint(
    data: UrlAnalysisRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Safely evaluates a URL using structural and lexical inspection.
    Never establishes an outbound network connection to the submitted target.
    """
    return analyze_url_safely(data.url)


@router.post("/triage", response_model=AnalysisResponse)
async def triage_incident_endpoint(
    data: IncidentTriageRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Runs the full ML copilot analysis pipeline on arbitrary incident description text.
    """
    analysis_data = copilot_pipeline.analyze_incident(
        title=data.title or "Incident Triage",
        category=data.category or "other",
        severity=data.severity or "medium",
        description=data.description,
        affected_systems=data.affected_systems or "",
        evidence_filenames=[]
    )
    now = datetime.now(timezone.utc)
    triage_id = str(uuid.uuid4())
    fake_incident_id = str(uuid.uuid4())

    recs = [
        RecommendationResponse(
            id=str(uuid.uuid4()),
            analysis_id=triage_id,
            action=rec["action"],
            priority=rec["priority"],
            category=rec["category"],
            order=rec["order"],
            is_completed=False,
            completed_at=None
        )
        for rec in analysis_data.get("recommendations", [])
    ]
    indicators = [
        IndicatorItem(
            description=ind.get("description", ""),
            type=ind.get("type", "behavioral"),
            severity=ind.get("severity", "medium")
        )
        for ind in (analysis_data.get("indicators") or [])
    ]

    return AnalysisResponse(
        id=triage_id,
        incident_id=fake_incident_id,
        threat_level=analysis_data["threat_level"],
        threat_category=analysis_data["threat_category"],
        summary=analysis_data["summary"],
        confidence_score=analysis_data["confidence_score"],
        explanation=analysis_data["explanation"],
        indicators=indicators,
        analyst_notes="Live real-time ML copilot assessment.",
        analyzed_at=now,
        model_version=analysis_data["model_version"],
        recommendations=recs
    )


