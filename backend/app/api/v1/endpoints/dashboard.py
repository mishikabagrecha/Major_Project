import uuid
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy import select, func, desc
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from backend.app.db.session import get_db
from backend.app.models.entities import User, Incident, StatusHistory, AuditLog
from backend.app.schemas import (
    DashboardSummary, MetricStats, CategoryCount, StatusCount,
    IncidentListItem, ActivityEvent
)
from backend.app.api.deps import get_current_user

router = APIRouter()


@router.get("/summary", response_model=DashboardSummary)
async def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    base_query = select(Incident)
    is_analyst_or_admin = current_user.role in ("analyst", "admin")

    if not is_analyst_or_admin:
        base_query = base_query.where(Incident.reporter_id == current_user.id)

    # 1. Metric Stats
    # Total
    total_q = select(func.count(Incident.id))
    if not is_analyst_or_admin:
        total_q = total_q.where(Incident.reporter_id == current_user.id)
    total_incidents = (await db.execute(total_q)).scalar_one() or 0

    # In Review
    in_review_q = select(func.count(Incident.id)).where(Incident.status == "in_review")
    if not is_analyst_or_admin:
        in_review_q = in_review_q.where(Incident.reporter_id == current_user.id)
    in_review = (await db.execute(in_review_q)).scalar_one() or 0

    # Resolved
    resolved_q = select(func.count(Incident.id)).where(Incident.status == "resolved")
    if not is_analyst_or_admin:
        resolved_q = resolved_q.where(Incident.reporter_id == current_user.id)
    resolved = (await db.execute(resolved_q)).scalar_one() or 0

    # Critical
    critical_q = select(func.count(Incident.id)).where(Incident.severity == "critical")
    if not is_analyst_or_admin:
        critical_q = critical_q.where(Incident.reporter_id == current_user.id)
    critical = (await db.execute(critical_q)).scalar_one() or 0

    metrics = MetricStats(
        total_incidents=total_incidents,
        in_review=in_review,
        resolved=resolved,
        critical=critical
    )

    # 2. Category Distribution
    cat_q = select(Incident.category, func.count(Incident.id)).group_by(Incident.category)
    if not is_analyst_or_admin:
        cat_q = cat_q.where(Incident.reporter_id == current_user.id)
    cat_res = await db.execute(cat_q)
    category_distribution = [CategoryCount(category=row[0], count=row[1]) for row in cat_res.all()]

    # 3. Status Breakdown
    stat_q = select(Incident.status, func.count(Incident.id)).group_by(Incident.status)
    if not is_analyst_or_admin:
        stat_q = stat_q.where(Incident.reporter_id == current_user.id)
    stat_res = await db.execute(stat_q)
    status_breakdown = [StatusCount(status=row[0], count=row[1]) for row in stat_res.all()]

    # 4. Recent Incidents (up to 5)
    recent_q = base_query.options(
        selectinload(Incident.reporter),
        selectinload(Incident.evidence_files),
        selectinload(Incident.analysis),
    ).order_by(desc(Incident.reported_at)).limit(5)
    recent_res = await db.execute(recent_q)
    recent_rows = recent_res.scalars().all()

    recent_incidents = [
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
            reported_at=inc.reported_at,
            updated_at=inc.updated_at,
            evidence_count=len(inc.evidence_files) if inc.evidence_files else 0,
            has_analysis=inc.analysis is not None,
        )
        for inc in recent_rows
    ]

    # 5. Activity Timeline
    activity_timeline = []
    # Status history events
    hist_q = select(StatusHistory).options(
        selectinload(StatusHistory.incident)
    ).order_by(desc(StatusHistory.changed_at)).limit(8)
    hist_res = await db.execute(hist_q)
    hist_items = hist_res.scalars().all()

    for h in hist_items:
        if not is_analyst_or_admin and h.incident and h.incident.reporter_id != current_user.id:
            continue
        inc_num = h.incident.incident_number if h.incident else "INC"
        desc_text = f"Status changed to {h.new_status.replace('_', ' ').title()} for {inc_num}"
        if h.comment:
            desc_text += f": {h.comment}"
        activity_timeline.append(
            ActivityEvent(
                id=str(h.id),
                type="status_changed",
                description=desc_text,
                timestamp=h.changed_at,
                incident_id=str(h.incident_id),
                incident_number=inc_num
            )
        )

    # Sort activity by timestamp desc
    activity_timeline.sort(key=lambda x: x.timestamp, reverse=True)
    activity_timeline = activity_timeline[:6]

    return DashboardSummary(
        metrics=metrics,
        category_distribution=category_distribution,
        status_breakdown=status_breakdown,
        recent_incidents=recent_incidents,
        activity_timeline=activity_timeline
    )
