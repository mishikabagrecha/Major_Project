"""
Curated Rule-Based Recommendation Library

Provides actionable, prioritized guidance tailored to categorized incidents,
observed indicators, and operational severity.
"""

from typing import List, Dict, Any


def get_recommendations_for_incident(
    category: str,
    severity: str,
    indicators: List[Dict[str, Any]],
    is_insufficient_evidence: bool = False
) -> List[Dict[str, Any]]:
    """
    Returns an ordered list of actionable recommendations for the given incident context.
    """
    if is_insufficient_evidence:
        return [
            {
                "action": "Provide additional incident details (exact sender email, full URL, or attached message file)",
                "priority": "immediate",
                "category": "investigation",
                "order": 1
            },
            {
                "action": "Do not interact with or click any suspicious links until an analyst reviews the report",
                "priority": "immediate",
                "category": "containment",
                "order": 2
            },
            {
                "action": "Contact the IT Security Operations Helpdesk directly via official campus telephone",
                "priority": "high",
                "category": "remediation",
                "order": 3
            }
        ]

    recs: List[Dict[str, Any]] = []

    if category == "phishing":
        recs.append({
            "action": "Do NOT click the embedded link or reply to the sender under any circumstances",
            "priority": "immediate",
            "category": "containment",
            "order": 1
        })
        recs.append({
            "action": "If you already submitted credentials on the destination site, immediately reset your password via the official university portal",
            "priority": "immediate",
            "category": "containment",
            "order": 2
        })
        recs.append({
            "action": "Check and confirm active Multi-Factor Authentication (Duo/Microsoft Authenticator) push devices on your account",
            "priority": "high",
            "category": "remediation",
            "order": 3
        })
        recs.append({
            "action": "Forward the original message as an attachment (.eml) to the university SOC spam analysis inbox",
            "priority": "high",
            "category": "investigation",
            "order": 4
        })
        recs.append({
            "action": "Verify the sender's identity using an established, independent communication channel (e.g. call their office phone)",
            "priority": "medium",
            "category": "prevention",
            "order": 5
        })

    elif category == "financial_fraud":
        recs.append({
            "action": "Immediately contact your financial institution or university treasury department via verified official phone numbers to freeze unauthorized transactions",
            "priority": "immediate",
            "category": "containment",
            "order": 1
        })
        recs.append({
            "action": "Do NOT purchase gift cards, initiate wire transfers, or send cryptocurrency based on electronic requests",
            "priority": "immediate",
            "category": "containment",
            "order": 2
        })
        recs.append({
            "action": "Independently verify all payment detail alteration requests through a trusted secondary contact method",
            "priority": "high",
            "category": "investigation",
            "order": 3
        })
        recs.append({
            "action": "Preserve all email headers, invoices, payment requests, and envelope postmarks for forensic review",
            "priority": "high",
            "category": "investigation",
            "order": 4
        })
        recs.append({
            "action": "File an IC3 (Internet Crime Complaint Center) report if significant unauthorized funds were disbursed",
            "priority": "medium",
            "category": "remediation",
            "order": 5
        })

    elif category == "malware":
        recs.append({
            "action": "Physically disconnect the affected computer from the network (unplug Ethernet cable and disable Wi-Fi/Bluetooth)",
            "priority": "immediate",
            "category": "containment",
            "order": 1
        })
        recs.append({
            "action": "Do NOT power down or reboot the computer (volatile memory contains critical forensic evidence)",
            "priority": "immediate",
            "category": "containment",
            "order": 2
        })
        recs.append({
            "action": "Do NOT pay any ransom demand or communicate with extortion contacts",
            "priority": "immediate",
            "category": "containment",
            "order": 3
        })
        recs.append({
            "action": "Alert the SOC Incident Response team to isolate the local network segment and check backup integrity",
            "priority": "high",
            "category": "remediation",
            "order": 4
        })
        recs.append({
            "action": "Submit binary file hash or screenshot of ransom note to SOC portal for signature verification",
            "priority": "medium",
            "category": "investigation",
            "order": 5
        })

    elif category == "unauthorized_access":
        recs.append({
            "action": "Sign out of all active web sessions across all devices immediately via account security settings",
            "priority": "immediate",
            "category": "containment",
            "order": 1
        })
        recs.append({
            "action": "Change your primary account password from a known-clean, trusted device",
            "priority": "immediate",
            "category": "containment",
            "order": 2
        })
        recs.append({
            "action": "Review authorized Multi-Factor Authentication devices and remove any unrecognized phones or tokens",
            "priority": "high",
            "category": "remediation",
            "order": 3
        })
        recs.append({
            "action": "Inspect email inbox rules for unauthorized forwarding or delete rules hiding security notifications",
            "priority": "high",
            "category": "investigation",
            "order": 4
        })
        recs.append({
            "action": "Check authorized third-party OAuth apps and revoke permissions for any unfamiliar services",
            "priority": "medium",
            "category": "prevention",
            "order": 5
        })

    elif category == "credential_theft":
        recs.append({
            "action": "Immediately revoke and sign out all active sessions across all devices from your account security dashboard",
            "priority": "immediate",
            "category": "containment",
            "order": 1
        })
        recs.append({
            "action": "Reset your primary account password immediately from a known-clean device",
            "priority": "immediate",
            "category": "containment",
            "order": 2
        })
        recs.append({
            "action": "If a banking or payment OTP was shared, immediately call your bank's 24/7 fraud emergency number to block your debit/credit card and freeze transactions",
            "priority": "immediate",
            "category": "containment",
            "order": 3
        })
        recs.append({
            "action": "Re-register your Multi-Factor Authentication (MFA) authenticator app and remove any unfamiliar authentication tokens or push devices",
            "priority": "high",
            "category": "remediation",
            "order": 4
        })
        recs.append({
            "action": "Report the fraud attempt to the National Cyber Crime Portal or call Cyber Fraud Helpline 1930",
            "priority": "medium",
            "category": "investigation",
            "order": 5
        })

    elif category == "account_compromise":
        recs.append({
            "action": "Perform an emergency global signout to terminate all active desktop, web, and mobile sessions",
            "priority": "immediate",
            "category": "containment",
            "order": 1
        })
        recs.append({
            "action": "Change the password for this account and all other accounts where you reused the same password",
            "priority": "immediate",
            "category": "containment",
            "order": 2
        })
        recs.append({
            "action": "Verify and update your recovery email address, backup phone numbers, and security questions",
            "priority": "high",
            "category": "remediation",
            "order": 3
        })
        recs.append({
            "action": "Inspect email mailbox forwarding rules and delete filters that attackers set up to intercept password reset emails",
            "priority": "high",
            "category": "investigation",
            "order": 4
        })
        recs.append({
            "action": "Audit connected third-party applications and revoke permissions for any unrecognized services",
            "priority": "medium",
            "category": "prevention",
            "order": 5
        })

    elif category == "data_exposure":
        recs.append({
            "action": "Immediately change file or folder sharing permissions to 'Restricted' and disable public web link sharing",
            "priority": "immediate",
            "category": "containment",
            "order": 1
        })
        recs.append({
            "action": "If passwords, API secret keys, or database credentials were exposed, immediately revoke and rotate them",
            "priority": "immediate",
            "category": "containment",
            "order": 2
        })
        recs.append({
            "action": "Export and preserve cloud access and audit download logs to identify which IP addresses accessed or downloaded the files",
            "priority": "high",
            "category": "investigation",
            "order": 3
        })
        recs.append({
            "action": "Notify the institutional Data Protection / Privacy Officer regarding potential breach disclosure requirements",
            "priority": "high",
            "category": "remediation",
            "order": 4
        })
        recs.append({
            "action": "Enable institutional Data Loss Prevention (DLP) alerts to detect future accidental external sharing of confidential records",
            "priority": "medium",
            "category": "prevention",
            "order": 5
        })

    elif category == "suspicious_link":
        recs.append({
            "action": "Do NOT click the link, scan QR codes, or download any attachments sent in the suspicious message",
            "priority": "immediate",
            "category": "containment",
            "order": 1
        })
        recs.append({
            "action": "If you already opened the link, close the browser tab immediately and clear recent browsing cookies/cache",
            "priority": "immediate",
            "category": "containment",
            "order": 2
        })
        recs.append({
            "action": "If any credentials or personal info were typed on the page, immediately change your password from the official website directly",
            "priority": "immediate",
            "category": "containment",
            "order": 3
        })
        recs.append({
            "action": "Use our safe link inspection tool to evaluate the URL structure without establishing an outbound connection",
            "priority": "high",
            "category": "investigation",
            "order": 4
        })
        recs.append({
            "action": "Block the sender and report the message as spam/phishing in your messaging client",
            "priority": "medium",
            "category": "prevention",
            "order": 5
        })

    else:  # other / benign
        recs.append({
            "action": "Contact the standard university IT Service Desk for general hardware or software troubleshooting",
            "priority": "medium",
            "category": "remediation",
            "order": 1
        })
        recs.append({
            "action": "Verify that your operating system and web browser are updated to the latest supported version",
            "priority": "low",
            "category": "prevention",
            "order": 2
        })
        recs.append({
            "action": "If this issue involves sensitive data or suspect messages, escalate to SOC analyst for security review",
            "priority": "low",
            "category": "investigation",
            "order": 3
        })

    return recs
