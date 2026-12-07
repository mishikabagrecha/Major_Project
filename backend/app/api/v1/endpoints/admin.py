import os
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Any, Dict
from pydantic import BaseModel, EmailStr, Field
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select, func, desc, or_, text
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.db.session import get_db
from backend.app.models.entities import User, Incident, AuditLog, StatusHistory, SystemSetting
from backend.app.core.security import hash_password
from backend.app.core.config import settings
from backend.app.api.deps import require_admin

router = APIRouter()


# ─── Schemas ──────────────────────────────────────────────────────────────────

class AdminUserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=255)
    role: str = Field(..., pattern="^(student|staff|user|analyst|admin)$")
    department: Optional[str] = Field(None, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class AdminUserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=255)
    role: Optional[str] = Field(None, pattern="^(student|staff|user|analyst|admin)$")
    department: Optional[str] = Field(None, max_length=255)
    is_active: Optional[bool] = None


class AdminPasswordReset(BaseModel):
    new_password: str = Field(..., min_length=8, max_length=128)


class ReopenIncidentRequest(BaseModel):
    reason: str = Field(..., min_length=5, max_length=1000)


class PlatformSettingsPayload(BaseModel):
    email_notifications: bool = True
    critical_alert_webhook: bool = True
    auto_assign_critical: bool = False
    session_timeout_minutes: int = Field(60, ge=5, le=1440)
    require_mfa_for_admins: bool = False
    max_failed_logins: int = Field(5, ge=3, le=20)


DEFAULT_PLATFORM_SETTINGS = {
    "email_notifications": True,
    "critical_alert_webhook": True,
    "auto_assign_critical": False,
    "session_timeout_minutes": 60,
    "require_mfa_for_admins": False,
    "max_failed_logins": 5,
}


async def _get_system_health(db: AsyncSession) -> Dict[str, Any]:
    db_status = "healthy"
    try:
        await db.execute(text("SELECT 1"))
    except Exception:
        db_status = "degraded"

    model_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
        "ml",
        "models",
        "incident_classifier.joblib",
    )
    ai_status = "operational" if os.path.exists(model_path) else "fallback"

    return {
        "application_status": "operational",
        "environment": getattr(settings, "ENVIRONMENT", "production" if not settings.DEMO_MODE else "development"),
        "version": settings.VERSION,
        "database_status": db_status,
        "ai_service_status": ai_status,
        "scanner_status": "operational",
        "checked_at": datetime.now(timezone.utc).isoformat(),
    }


# ─── 1. Admin Overview ────────────────────────────────────────────────────────

@router.get("/overview")
async def get_admin_overview(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    total_users = (await db.execute(select(func.count(User.id)))).scalar_one() or 0
    active_analysts = (
        await db.execute(
            select(func.count(User.id)).where(
                User.role.in_(["analyst", "admin"]),
                User.is_active == True,
            )
        )
    ).scalar_one() or 0

    total_incidents = (await db.execute(select(func.count(Incident.id)))).scalar_one() or 0
    unresolved_incidents = (
        await db.execute(
            select(func.count(Incident.id)).where(
                Incident.status.notin_(["resolved", "closed", "false_positive"])
            )
        )
    ).scalar_one() or 0
    critical_incidents = (
        await db.execute(
            select(func.count(Incident.id)).where(Incident.severity == "critical")
        )
    ).scalar_one() or 0

    # Incident trends over last 14 days
    cutoff = datetime.now(timezone.utc) - timedelta(days=13)
    recent_incs_res = await db.execute(
        select(Incident.reported_at, Incident.severity).where(Incident.reported_at >= cutoff)
    )
    trend_map: Dict[str, Dict[str, int]] = {}
    for i in range(14):
        day_str = (cutoff + timedelta(days=i)).strftime("%Y-%m-%d")
        trend_map[day_str] = {"total": 0, "critical": 0}
    for rep_at, sev in recent_incs_res.all():
        if rep_at:
            d = rep_at.strftime("%Y-%m-%d")
            if d in trend_map:
                trend_map[d]["total"] += 1
                if sev == "critical":
                    trend_map[d]["critical"] += 1
    incident_trends = [
        {"date": k, "total": v["total"], "critical": v["critical"]}
        for k, v in sorted(trend_map.items())
    ]

    # Recent platform activity (AuditLog)
    audit_res = await db.execute(
        select(AuditLog)
        .options(selectinload(AuditLog.user))
        .order_by(desc(AuditLog.created_at))
        .limit(15)
    )
    recent_activity = [
        {
            "id": str(log.id),
            "action": log.action,
            "entity_type": log.entity_type,
            "entity_id": log.entity_id,
            "actor_name": log.user.full_name if log.user else "System",
            "actor_email": log.user.email if log.user else None,
            "details": log.details,
            "created_at": log.created_at.isoformat(),
        }
        for log in audit_res.scalars().all()
    ]

    system_health = await _get_system_health(db)

    return {
        "metrics": {
            "total_users": total_users,
            "active_analysts": active_analysts,
            "total_incidents": total_incidents,
            "unresolved_incidents": unresolved_incidents,
            "critical_incidents": critical_incidents,
        },
        "incident_trends": incident_trends,
        "recent_activity": recent_activity,
        "system_health": system_health,
    }


# ─── 2. User Management ───────────────────────────────────────────────────────

@router.get("/users")
async def list_users(
    search: Optional[str] = None,
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    query = select(User)
    if role and role != "all":
        query = query.where(User.role == role)
    if is_active is not None:
        query = query.where(User.is_active == is_active)
    if search:
        pat = f"%{search.strip()}%"
        query = query.where(
            or_(
                User.full_name.ilike(pat),
                User.email.ilike(pat),
                User.department.ilike(pat),
            )
        )

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar_one() or 0
    query = query.order_by(desc(User.created_at)).offset((page - 1) * page_size).limit(page_size)
    users = (await db.execute(query)).scalars().all()

    return {
        "items": [
            {
                "id": str(u.id),
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role,
                "department": u.department,
                "is_active": u.is_active,
                "created_at": u.created_at.isoformat(),
                "updated_at": u.updated_at.isoformat(),
            }
            for u in users
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


@router.post("/users", status_code=status.HTTP_201_CREATED)
async def create_user(
    body: AdminUserCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    existing = (await db.execute(select(User).where(User.email == body.email.lower()))).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail="Email is already registered")

    new_user = User(
        email=body.email.lower(),
        hashed_password=hash_password(body.password),
        full_name=body.full_name.strip(),
        role=body.role,
        department=body.department.strip() if body.department else None,
        is_active=True,
    )
    db.add(new_user)
    await db.flush()

    db.add(AuditLog(
        user_id=current_user.id,
        action="admin_create_user",
        entity_type="user",
        entity_id=str(new_user.id),
        details={"email": new_user.email, "role": new_user.role},
    ))
    await db.commit()
    await db.refresh(new_user)

    return {
        "id": str(new_user.id),
        "email": new_user.email,
        "full_name": new_user.full_name,
        "role": new_user.role,
        "department": new_user.department,
        "is_active": new_user.is_active,
        "created_at": new_user.created_at.isoformat(),
    }


@router.patch("/users/{user_id}")
async def update_user(
    user_id: str,
    body: AdminUserUpdate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        u_id = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid user UUID format")

    user = (await db.execute(select(User).where(User.id == u_id))).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.id == current_user.id:
        if body.is_active is False:
            raise HTTPException(status_code=400, detail="Administrators cannot deactivate their own account")
        if body.role is not None and body.role != "admin":
            raise HTTPException(status_code=400, detail="Administrators cannot demote their own role")

    changes: Dict[str, Any] = {}
    action_name = "admin_update_user"

    if body.full_name is not None:
        user.full_name = body.full_name.strip()
        changes["full_name"] = user.full_name
    if body.department is not None:
        user.department = body.department.strip() or None
        changes["department"] = user.department
    if body.role is not None and body.role != user.role:
        changes["old_role"] = user.role
        changes["new_role"] = body.role
        user.role = body.role
        action_name = "admin_role_change"
    if body.is_active is not None and body.is_active != user.is_active:
        changes["is_active"] = body.is_active
        user.is_active = body.is_active
        if action_name == "admin_update_user":
            action_name = "admin_toggle_active"

    db.add(AuditLog(
        user_id=current_user.id,
        action=action_name,
        entity_type="user",
        entity_id=str(user.id),
        details=changes,
    ))
    await db.commit()
    await db.refresh(user)

    return {
        "id": str(user.id),
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "department": user.department,
        "is_active": user.is_active,
        "updated_at": user.updated_at.isoformat(),
    }


@router.post("/users/{user_id}/reset-password")
async def reset_user_password(
    user_id: str,
    body: AdminPasswordReset,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        u_id = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid user UUID format")

    user = (await db.execute(select(User).where(User.id == u_id))).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.hashed_password = hash_password(body.new_password)
    db.add(AuditLog(
        user_id=current_user.id,
        action="admin_reset_password",
        entity_type="user",
        entity_id=str(user.id),
        details={"target_email": user.email},
    ))
    await db.commit()
    return {"message": "Password reset successfully"}


# ─── 3. Analyst Management ────────────────────────────────────────────────────

@router.get("/analysts")
async def get_analyst_workloads(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    users_res = await db.execute(
        select(User).where(User.role.in_(["analyst", "admin"])).order_by(User.full_name.asc())
    )
    analysts = users_res.scalars().all()

    items = []
    for a in analysts:
        assigned_count = (
            await db.execute(select(func.count(Incident.id)).where(Incident.assigned_to_id == a.id))
        ).scalar_one() or 0
        pending_count = (
            await db.execute(
                select(func.count(Incident.id)).where(
                    Incident.assigned_to_id == a.id,
                    Incident.status.notin_(["resolved", "closed", "false_positive"]),
                )
            )
        ).scalar_one() or 0
        resolved_count = (
            await db.execute(
                select(func.count(Incident.id)).where(
                    Incident.assigned_to_id == a.id,
                    Incident.status.in_(["resolved", "closed", "false_positive"]),
                )
            )
        ).scalar_one() or 0
        critical_count = (
            await db.execute(
                select(func.count(Incident.id)).where(
                    Incident.assigned_to_id == a.id,
                    Incident.severity == "critical",
                    Incident.status.notin_(["resolved", "closed", "false_positive"]),
                )
            )
        ).scalar_one() or 0

        resolution_rate = round((resolved_count / assigned_count) * 100, 1) if assigned_count > 0 else 0.0
        items.append({
            "id": str(a.id),
            "full_name": a.full_name,
            "email": a.email,
            "role": a.role,
            "is_active": a.is_active,
            "assigned_count": assigned_count,
            "pending_count": pending_count,
            "resolved_count": resolved_count,
            "critical_count": critical_count,
            "resolution_rate": resolution_rate,
        })

    return {"items": items}


# ─── 4. Incident Management (Reopen) ──────────────────────────────────────────

@router.post("/incidents/{incident_id}/reopen")
async def reopen_incident(
    incident_id: str,
    body: ReopenIncidentRequest,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        u_id = uuid.UUID(incident_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid incident UUID format")

    inc = (await db.execute(select(Incident).where(Incident.id == u_id))).scalar_one_or_none()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    if inc.status not in ("resolved", "closed", "false_positive"):
        raise HTTPException(status_code=400, detail="Only resolved, closed, or false-positive incidents can be reopened")

    old_status = inc.status
    inc.status = "in_review"
    inc.resolved_at = None
    inc.resolved_by_id = None

    db.add(StatusHistory(
        incident_id=inc.id,
        old_status=old_status,
        new_status="in_review",
        changed_by_id=current_user.id,
        comment=f"Reopened by Admin: {body.reason.strip()}",
    ))
    db.add(AuditLog(
        user_id=current_user.id,
        action="admin_reopen_incident",
        entity_type="incident",
        entity_id=str(inc.id),
        details={"old_status": old_status, "reason": body.reason.strip()},
    ))
    await db.commit()
    return {"id": str(inc.id), "status": inc.status, "message": "Incident reopened successfully"}


# ─── 5. Audit Logs (Read-Only) ────────────────────────────────────────────────

@router.get("/audit-logs")
async def list_audit_logs(
    search: Optional[str] = None,
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    query = select(AuditLog).options(selectinload(AuditLog.user))
    if action and action != "all":
        query = query.where(AuditLog.action == action)
    if entity_type and entity_type != "all":
        query = query.where(AuditLog.entity_type == entity_type)
    if search:
        pat = f"%{search.strip()}%"
        query = query.where(
            or_(
                AuditLog.action.ilike(pat),
                AuditLog.entity_type.ilike(pat),
                AuditLog.entity_id.ilike(pat),
            )
        )

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar_one() or 0
    query = query.order_by(desc(AuditLog.created_at)).offset((page - 1) * page_size).limit(page_size)
    logs = (await db.execute(query)).scalars().all()

    return {
        "items": [
            {
                "id": str(log.id),
                "user_id": str(log.user_id) if log.user_id else None,
                "actor_name": log.user.full_name if log.user else "System",
                "actor_email": log.user.email if log.user else None,
                "action": log.action,
                "entity_type": log.entity_type,
                "entity_id": log.entity_id,
                "ip_address": log.ip_address,
                "details": log.details,
                "created_at": log.created_at.isoformat(),
            }
            for log in logs
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


# ─── 6. System Settings & Health ──────────────────────────────────────────────

@router.get("/settings")
async def get_system_settings(
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    health = await _get_system_health(db)
    row = (
        await db.execute(select(SystemSetting).where(SystemSetting.key == "platform_config"))
    ).scalar_one_or_none()
    config = {**DEFAULT_PLATFORM_SETTINGS, **(row.value if row and isinstance(row.value, dict) else {})}
    return {
        "health": health,
        "settings": config,
        "updated_at": row.updated_at.isoformat() if row else None,
    }


@router.put("/settings")
async def update_system_settings(
    body: PlatformSettingsPayload,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    row = (
        await db.execute(select(SystemSetting).where(SystemSetting.key == "platform_config"))
    ).scalar_one_or_none()
    payload = body.model_dump()
    if row:
        row.value = payload
        row.updated_by_id = current_user.id
    else:
        row = SystemSetting(
            key="platform_config",
            value=payload,
            updated_by_id=current_user.id,
        )
        db.add(row)

    db.add(AuditLog(
        user_id=current_user.id,
        action="admin_update_settings",
        entity_type="system_setting",
        entity_id="platform_config",
        details=payload,
    ))
    await db.commit()
    await db.refresh(row)

    return {
        "settings": row.value,
        "updated_at": row.updated_at.isoformat(),
    }
