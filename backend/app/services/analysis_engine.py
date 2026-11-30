from typing import Dict, Any, List
import re
from datetime import datetime, timezone


def generate_incident_analysis(
    title: str,
    category: str,
    severity: str,
    description: str,
    affected_systems: str = ""
) -> Dict[str, Any]:
    """
    Generates a realistic, structured cybersecurity analysis for an incident.
    Produces plain-language threat summaries, suspicious indicators, and prioritized
    actionable recommendations.
    """
    cat = (category or "").lower().strip()
    sev = (severity or "medium").lower().strip()
    desc = (description or "").lower()

    # Rule-based heuristics tailored to cybersecurity incident taxonomy
    if "phish" in cat:
        threat_level = "critical" if sev in ("critical", "high") else "high"
        threat_category = "Phishing & Credential Harvester"
        confidence = 0.92
        summary = (
            f"The incident indicates an active phishing or credential interception campaign. "
            f"The reported communication employs spoofed identity elements and coercive language "
            f"designed to trick users into divulging authentication credentials or session tokens."
        )
        explanation = (
            f"Attackers commonly mimic trusted institutional services (e.g. IT Helpdesk, Microsoft 365, "
            f"or University Portal). When victims click embedded links, they are directed to an adversary-controlled "
            f"reverse-proxy that intercepts credentials and multi-factor authentication codes in real time."
        )
        indicators = [
            {"description": "Deceptive sender display name masking external source domain", "type": "header", "severity": "high"},
            {"description": "Embedded hyperlink redirecting to unauthorized third-party host", "type": "url", "severity": "critical"},
            {"description": "Artificial urgency language demanding immediate verification", "type": "behavioral", "severity": "medium"},
            {"description": "Discrepancy between mail server PTR record and claimed sender identity", "type": "domain", "severity": "high"},
        ]
        recommendations = [
            {"action": "Immediately reset user account password via official self-service portal or out-of-band contact", "priority": "immediate", "category": "containment", "order": 1},
            {"action": "Revoke all active OAuth tokens, session cookies, and app passwords for the targeted identity", "priority": "immediate", "category": "containment", "order": 2},
            {"action": "Block the malicious domain and destination IP across organizational DNS and boundary firewalls", "priority": "high", "category": "remediation", "order": 3},
            {"action": "Search institutional mail server logs for identical subject lines or sender IPs across the user base", "priority": "high", "category": "investigation", "order": 4},
            {"action": "Enable FIDO2/WebAuthn hardware-bound multi-factor authentication to prevent proxy interception", "priority": "medium", "category": "prevention", "order": 5},
        ]

    elif "ransomware" in cat:
        threat_level = "critical"
        threat_category = "Ransomware & Host Extortion"
        confidence = 0.96
        summary = (
            f"High-severity ransomware encryption or extortion event identified on {affected_systems or 'affected assets'}. "
            f"Immediate containment is required to prevent lateral propagation across organizational network segments."
        )
        explanation = (
            f"Ransomware typically establishes a foothold via exposed services or compromised credentials, "
            f"attempts volume shadow copy deletion, and systematically encrypts local and networked file shares."
        )
        indicators = [
            {"description": "Anomalous mass file modification with unfamiliar file extensions", "type": "artifact", "severity": "critical"},
            {"description": "Dropper or ransom note executable left in system directories", "type": "artifact", "severity": "critical"},
            {"description": "Unauthorized outbound C2 communication attempt detected", "type": "ip", "severity": "high"},
            {"description": "Attempted termination of endpoint protection and backup processes", "type": "behavioral", "severity": "critical"},
        ]
        recommendations = [
            {"action": "Physically disconnect affected endpoint from Ethernet and disable all wireless/Bluetooth interfaces", "priority": "immediate", "category": "containment", "order": 1},
            {"action": "Do NOT pay any ransom demand or communicate with extortionist channels without legal and executive direction", "priority": "immediate", "category": "containment", "order": 2},
            {"action": "Isolate the network VLAN segment to prevent lateral SMB/WMI propagation", "priority": "immediate", "category": "containment", "order": 3},
            {"action": "Capture volatile RAM image and forensic drive image before rebooting or modifying system state", "priority": "high", "category": "investigation", "order": 4},
            {"action": "Audit integrity of offline and immutable cloud backup snapshots prior to restoration", "priority": "high", "category": "remediation", "order": 5},
        ]

    elif "unauthorized_access" in cat or "unauthorized" in cat:
        threat_level = "high"
        threat_category = "Account Compromise & Unauthorized Access"
        confidence = 0.89
        summary = (
            f"Anomalous access patterns or unauthorized authentication detected for {affected_systems or 'account identity'}. "
            f"Session indicators suggest credentials may be compromised or accessed from an unfamiliar source location."
        )
        explanation = (
            f"Adversaries utilize credential stuffing, session hijacking, or stolen tokens to establish persistent "
            f"access to organizational services and explore connected resources."
        )
        indicators = [
            {"description": "Simultaneous or geographically impossible travel authentication attempts", "type": "behavioral", "severity": "high"},
            {"description": "Unrecognized user-agent string and VPN/Tor exit node IP address", "type": "ip", "severity": "high"},
            {"description": "Attempted privilege escalation or access to restricted administrative panels", "type": "behavioral", "severity": "high"},
        ]
        recommendations = [
            {"action": "Terminate all current sessions across all devices for the compromised account", "priority": "immediate", "category": "containment", "order": 1},
            {"action": "Rotate primary credentials and re-enroll MFA authenticators", "priority": "immediate", "category": "containment", "order": 2},
            {"action": "Review recent audit logs for unauthorized file downloads, email forwarding rules, or permission changes", "priority": "high", "category": "investigation", "order": 3},
            {"action": "Verify no new OAuth application consents or API access keys were provisioned", "priority": "medium", "category": "remediation", "order": 4},
        ]

    elif "data_breach" in cat or "breach" in cat:
        threat_level = "critical"
        threat_category = "Data Exposure & Exfiltration"
        confidence = 0.91
        summary = (
            f"Potential unauthorized access or exfiltration of sensitive organizational records reported. "
            f"Containment and statutory notification evaluation required."
        )
        explanation = (
            f"Data leakage events expose student or customer personally identifiable information (PII), "
            f"requiring prompt classification of compromised datasets and security boundary restoration."
        )
        indicators = [
            {"description": "Unexpected spike in outbound data transfer volume to external endpoints", "type": "ip", "severity": "critical"},
            {"description": "Public indexing or unauthorized bucket access permissions detected", "type": "artifact", "severity": "high"},
            {"description": "Compromise of privileged database or service credentials", "type": "behavioral", "severity": "critical"},
        ]
        recommendations = [
            {"action": "Restrict public access to exposed storage buckets, repositories, or databases immediately", "priority": "immediate", "category": "containment", "order": 1},
            {"action": "Rotate all database passwords, API secrets, and encryption keys involved", "priority": "immediate", "category": "containment", "order": 2},
            {"action": "Preserve access logs and establish forensic timeline of exfiltrated records", "priority": "high", "category": "investigation", "order": 3},
            {"action": "Consult legal counsel and Data Protection Officer regarding compliance and notification windows", "priority": "high", "category": "remediation", "order": 4},
        ]

    elif "ddos" in cat:
        threat_level = "high"
        threat_category = "Distributed Denial of Service (DDoS)"
        confidence = 0.94
        summary = (
            f"Volumetric or application-layer denial of service flooding targeting {affected_systems or 'network services'}. "
            f"Service degradation observed."
        )
        explanation = (
            f"Coordinated botnets generate high volumes of SYN floods, UDP amplification, or HTTP GET/POST floods "
            f"to exhaust bandwidth and computational resources of targeted infrastructure."
        )
        indicators = [
            {"description": "Unprecedented incoming traffic spike originating from geographically distributed botnets", "type": "ip", "severity": "high"},
            {"description": "Connection pool exhaustion on web server frontends", "type": "behavioral", "severity": "high"},
            {"description": "Abnormal ratio of TCP SYN requests without completing ACK handshakes", "type": "header", "severity": "high"},
        ]
        recommendations = [
            {"action": "Route traffic through cloud DDoS scrubbing provider or upstream CDN proxy", "priority": "immediate", "category": "containment", "order": 1},
            {"action": "Deploy aggressive rate-limiting on gateway WAF for repetitive HTTP request patterns", "priority": "high", "category": "containment", "order": 2},
            {"action": "Engage upstream ISP to apply BGP Flowspec or blackhole filtering on targeted subnets", "priority": "high", "category": "remediation", "order": 3},
            {"action": "Monitor internal critical services to ensure backend databases remain isolated and healthy", "priority": "medium", "category": "investigation", "order": 4},
        ]

    else:  # Generic malware or other
        threat_level = "high" if sev in ("critical", "high") else "medium"
        threat_category = "Malicious Software / Endpoint Compromise"
        confidence = 0.87
        summary = (
            f"Suspicious executable or script activity detected on {affected_systems or 'host system'}. "
            f"Potential backdoor, trojan, or unauthorized tooling."
        )
        explanation = (
            f"Malicious binaries attempt to bypass detection, establish persistence in startup registries or scheduled tasks, "
            f"and execute commands on behalf of remote operators."
        )
        indicators = [
            {"description": "Unsigned binary executing from temporary user directories", "type": "artifact", "severity": "high"},
            {"description": "Registry modification or persistence hook created", "type": "behavioral", "severity": "medium"},
            {"description": "Known malware hash match in threat intelligence database", "type": "artifact", "severity": "high"},
        ]
        recommendations = [
            {"action": "Quarantine the suspicious file and terminate related parent processes", "priority": "immediate", "category": "containment", "order": 1},
            {"action": "Isolate the endpoint from organizational network pending complete scan", "priority": "high", "category": "containment", "order": 2},
            {"action": "Perform full offline anti-malware and memory inspection", "priority": "high", "category": "remediation", "order": 3},
            {"action": "Submit binary hash to SOC sandbox for automated behavior telemetry", "priority": "medium", "category": "investigation", "order": 4},
        ]

    return {
        "threat_level": threat_level,
        "threat_category": threat_category,
        "summary": summary,
        "confidence_score": confidence,
        "explanation": explanation,
        "indicators": indicators,
        "recommendations": recommendations,
        "model_version": "CyberShield-Heuristic-v1.0",
        "analyzed_at": datetime.now(timezone.utc)
    }
