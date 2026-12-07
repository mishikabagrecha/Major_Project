import uuid
from datetime import datetime, timezone, timedelta
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.app.core.security import hash_password
from backend.app.models.entities import (
    User, Incident, Evidence, IncidentAnalysis, Recommendation,
    StatusHistory, AnalystNote, AuditLog
)
from backend.app.services.analysis_engine import generate_incident_analysis


async def seed_initial_data(db: AsyncSession) -> None:
    """Populates the database with initial demo accounts and realistic incidents if empty."""
    # Check if users already exist
    result = await db.execute(select(User))
    if result.scalars().first() is not None:
        return  # Already seeded

    # 1. Create Demo Users
    alice = User(
        id=uuid.uuid4(),
        email="alice@university.edu",
        hashed_password=hash_password("password123"),
        full_name="Ananya Sharma",
        role="student",
        department="Computer Science",
        is_active=True,
    )
    
    bob = User(
        id=uuid.uuid4(),
        email="bob.analyst@cyberdefense.org",
        hashed_password=hash_password("analyst123"),
        full_name="Rohan Verma",
        role="analyst",
        department="Security Operations Center",
        is_active=True,
    )

    alice_demo = User(
        id=uuid.uuid4(),
        email="alice@demo.cybershield",
        hashed_password=hash_password("demo1234"),
        full_name="Ananya Sharma",
        role="student",
        department="Computer Science",
        is_active=True,
    )

    marcus_demo = User(
        id=uuid.uuid4(),
        email="analyst@demo.cybershield",
        hashed_password=hash_password("demo1234"),
        full_name="Vikram Nair",
        role="analyst",
        department="Security Operations Center",
        is_active=True,
    )

    bob_uni = User(
        id=uuid.uuid4(),
        email="bob@university.edu",
        hashed_password=hash_password("password123"),
        full_name="Rohan Verma",
        role="analyst",
        department="Security Operations Center",
        is_active=True,
    )

    admin_user = User(
        id=uuid.uuid4(),
        email="admin@university.edu",
        hashed_password=hash_password("password123"),
        full_name="Arjun Deshmukh",
        role="admin",
        department="Information Security Office",
        is_active=True,
    )

    db.add(alice)
    db.add(bob)
    db.add(bob_uni)
    db.add(admin_user)
    db.add(alice_demo)
    db.add(marcus_demo)
    await db.flush()

    # 2. Sample Incidents
    now = datetime.now(timezone.utc)
    
    sample_incidents = [
        {
            "number": "INC-2026-001",
            "title": "Urgent MFA Reset Phishing Email Targeting CS Faculty",
            "category": "phishing",
            "severity": "high",
            "status": "in_review",
            "description": "Received an urgent email claiming my university portal account was scheduled for termination unless MFA credentials were confirmed on 'verify-university-portal.com'. Multiple faculty received identical messages.",
            "affected_systems": "University Email Gateway, Student & Faculty Portal",
            "hours_ago": 3,
        },
        {
            "number": "INC-2026-002",
            "title": "Suspicious Locker File Extensions on Lab Workstation",
            "category": "ransomware",
            "severity": "critical",
            "status": "action_required",
            "description": "Workstation LAB-WS-09 in Room 302 started creating .crypt_locked files and a README_RECOVERY.txt appeared on the desktop. The network cable was detached immediately.",
            "affected_systems": "Computer Science Lab Workstation 09 (IP: 10.14.3.42)",
            "hours_ago": 6,
        },
        {
            "number": "INC-2026-003",
            "title": "Impossible Travel Authentication from Eastern Europe",
            "category": "unauthorized_access",
            "severity": "medium",
            "status": "resolved",
            "description": "Security logs recorded a successful login from Bucharest, Romania at 03:14 UTC, while user was actively logged in on campus in California at 03:20 UTC.",
            "affected_systems": "Azure Active Directory / Campus Single Sign-On",
            "hours_ago": 28,
        },
        {
            "number": "INC-2026-004",
            "title": "Public S3 Bucket Exposing Department Grading Database",
            "category": "data_breach",
            "severity": "critical",
            "status": "analyzed",
            "description": "An unsecured cloud storage bucket containing midterm grading sheets and student ID numbers was indexed by external web search engines.",
            "affected_systems": "Department AWS S3 Storage Bucket 'cs-course-archive-2026'",
            "hours_ago": 12,
        },
        {
            "number": "INC-2026-005",
            "title": "Volumetric SYN Flood Against Campus Registration Server",
            "category": "ddos",
            "severity": "high",
            "status": "new",
            "description": "During priority course registration, incoming SYN packets reached 4.2 Gbps originating from over 2,000 distinct IP addresses, causing registration gateway timeouts.",
            "affected_systems": "Course Registration Gateway (portal.university.edu)",
            "hours_ago": 1,
        },
    ]

    for item in sample_incidents:
        inc_time = now - timedelta(hours=item["hours_ago"])
        inc = Incident(
            id=uuid.uuid4(),
            incident_number=item["number"],
            title=item["title"],
            category=item["category"],
            severity=item["severity"],
            status=item["status"],
            description=item["description"],
            affected_systems=item["affected_systems"],
            reporter_id=alice.id,
            reported_at=inc_time,
            updated_at=inc_time,
        )
        db.add(inc)
        await db.flush()

        # Status History
        hist = StatusHistory(
            id=uuid.uuid4(),
            incident_id=inc.id,
            old_status=None,
            new_status="new",
            changed_by_id=alice.id,
            comment="Initial incident report filed",
            changed_at=inc_time,
        )
        db.add(hist)

        if item["status"] != "new":
            hist2 = StatusHistory(
                id=uuid.uuid4(),
                incident_id=inc.id,
                old_status="new",
                new_status=item["status"],
                changed_by_id=bob.id,
                comment=f"Incident triaged and moved to {item['status']}",
                changed_at=inc_time + timedelta(minutes=25),
            )
            db.add(hist2)

        # Analyst note from Bob
        note = AnalystNote(
            id=uuid.uuid4(),
            incident_id=inc.id,
            author_id=bob.id,
            content=f"SOC triage conducted. Initial telemetry confirms indicators of {item['category']}. Prioritizing mitigation actions.",
            is_internal=True,
            created_at=inc_time + timedelta(minutes=30),
        )
        db.add(note)

        # Generate realistic AI Analysis & Recommendations
        analysis_data = generate_incident_analysis(
            title=item["title"],
            category=item["category"],
            severity=item["severity"],
            description=item["description"],
            affected_systems=item["affected_systems"]
        )

        analysis = IncidentAnalysis(
            id=uuid.uuid4(),
            incident_id=inc.id,
            threat_level=analysis_data["threat_level"],
            threat_category=analysis_data["threat_category"],
            summary=analysis_data["summary"],
            confidence_score=analysis_data["confidence_score"],
            explanation=analysis_data["explanation"],
            indicators=analysis_data["indicators"],
            analyst_notes="Automated heuristic baseline generated by CyberShield Copilot.",
            analyzed_at=inc_time + timedelta(minutes=5),
            model_version=analysis_data["model_version"],
        )
        db.add(analysis)
        await db.flush()

        for rec in analysis_data["recommendations"]:
            recommendation = Recommendation(
                id=uuid.uuid4(),
                analysis_id=analysis.id,
                action=rec["action"],
                priority=rec["priority"],
                category=rec["category"],
                order=rec["order"],
                is_completed=(item["status"] == "resolved"),
                completed_at=inc_time + timedelta(hours=1) if item["status"] == "resolved" else None,
                completed_by_id=bob.id if item["status"] == "resolved" else None,
            )
            db.add(recommendation)

    await db.commit()
