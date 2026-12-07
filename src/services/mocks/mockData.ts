import type {
  User,
  Incident,
  IncidentAnalysis,
  ActivityEvent,
  DashboardSummary,
} from '@/types';

// ─── Demo Users ───────────────────────────────────────────────────────────────

export const DEMO_USERS: User[] = [
  {
    id: 'user-001',
    email: 'alice@demo.cybershield',
    name: 'Ananya Sharma',
    role: 'user',
    createdAt: '2024-09-01T10:00:00Z',
  },
  {
    id: 'user-002',
    email: 'analyst@demo.cybershield',
    name: 'Vikram Nair',
    role: 'analyst',
    createdAt: '2024-08-15T09:00:00Z',
  },
  {
    id: 'user-003',
    email: 'admin@demo.cybershield',
    name: 'Sarah Okonkwo',
    role: 'admin',
    createdAt: '2024-07-01T08:00:00Z',
  },
  {
    id: 'user-004',
    email: 'bob@demo.cybershield',
    name: 'Rohan Verma',
    role: 'user',
    createdAt: '2024-10-01T12:00:00Z',
  },
];

// ─── Demo Incidents ───────────────────────────────────────────────────────────

export const DEMO_INCIDENTS: Incident[] = [
  {
    id: 'inc-001',
    reportNumber: 'CS-2024-18432',
    title: 'Suspicious phishing email from IT department impersonator',
    description:
      'I received an email claiming to be from our IT department asking me to verify my login credentials via a link. The sender address looked slightly off and the link pointed to a non-company domain. I did not click the link.',
    category: 'phishing',
    severity: 'high',
    status: 'analyst_reviewed',
    priority: 'high',
    reportedBy: 'user-001',
    reportedAt: '2024-10-10T09:15:00Z',
    updatedAt: '2024-10-11T14:30:00Z',
    incidentDate: '2024-10-10T08:45:00Z',
    suspiciousUrl: 'http://it-support-verify.example-fake.net/login',
    suspiciousSender: 'it.support@company-helpdesk.net',
    evidence: [
      {
        id: 'ev-001',
        name: 'phishing_email_screenshot.png',
        type: 'image/png',
        size: 248320,
        uploadedAt: '2024-10-10T09:16:00Z',
        demoOnly: true,
      },
    ],
    analystId: 'user-002',
    analystNotes:
      'Confirmed phishing attempt. Domain registered 3 days before incident. Link resolves to credential harvesting page. Users warned via broadcast.',
    tags: ['phishing', 'credential-harvesting', 'impersonation'],
  },
  {
    id: 'inc-002',
    reportNumber: 'CS-2024-19871',
    title: 'Ransomware notification appeared on work laptop',
    description:
      'My laptop displayed a message demanding payment in cryptocurrency to unlock files. I immediately disconnected from the network and contacted IT. Several files on the desktop appear to have been renamed with a .locked extension.',
    category: 'ransomware',
    severity: 'critical',
    status: 'under_review',
    priority: 'critical',
    reportedBy: 'user-001',
    reportedAt: '2024-10-12T14:05:00Z',
    updatedAt: '2024-10-12T15:00:00Z',
    incidentDate: '2024-10-12T13:50:00Z',
    evidence: [
      {
        id: 'ev-002',
        name: 'ransom_note_photo.jpg',
        type: 'image/jpeg',
        size: 512000,
        uploadedAt: '2024-10-12T14:07:00Z',
        demoOnly: true,
      },
    ],
    tags: ['ransomware', 'encryption', 'critical'],
  },
  {
    id: 'inc-003',
    reportNumber: 'CS-2024-20145',
    title: 'Possible data breach — received alert about account on breach site',
    description:
      'I received an alert from HaveIBeenPwned that my work email appeared in a recent data breach. I am concerned my password may be compromised. I use the same password on some other services.',
    category: 'data_breach',
    severity: 'medium',
    status: 'resolved',
    priority: 'medium',
    reportedBy: 'user-001',
    reportedAt: '2024-10-08T16:30:00Z',
    updatedAt: '2024-10-09T10:00:00Z',
    incidentDate: '2024-10-08T16:00:00Z',
    evidence: [],
    analystId: 'user-002',
    analystNotes: 'Breach confirmed. User prompted to change password. MFA enforced.',
    resolutionNotes: 'Password reset completed. MFA enabled. Account secured.',
    tags: ['data-breach', 'credentials', 'password'],
  },
  {
    id: 'inc-004',
    reportNumber: 'CS-2024-21003',
    title: 'Strange login from unfamiliar location on personal device',
    description:
      'I noticed a login to my work account from an IP address in a country I have never visited. The timestamp was 3AM local time. I have MFA enabled and did not receive any authentication prompt.',
    category: 'unauthorized_access',
    severity: 'high',
    status: 'analysing',
    priority: 'high',
    reportedBy: 'user-004',
    reportedAt: '2024-10-13T08:00:00Z',
    updatedAt: '2024-10-13T09:30:00Z',
    incidentDate: '2024-10-13T03:12:00Z',
    suspiciousSender: 'unknown',
    evidence: [],
    tags: ['unauthorized-access', 'account-takeover'],
  },
  {
    id: 'inc-005',
    reportNumber: 'CS-2024-21456',
    title: 'Malicious attachment in email from known contact',
    description:
      'A colleague forwarded me an email with a Word document attachment. When I opened it, macros started running and Windows Defender flagged a threat. I closed the document immediately.',
    category: 'malware',
    severity: 'high',
    status: 'submitted',
    priority: 'high',
    reportedBy: 'user-004',
    reportedAt: '2024-10-14T11:20:00Z',
    updatedAt: '2024-10-14T11:20:00Z',
    incidentDate: '2024-10-14T11:00:00Z',
    evidence: [],
    tags: ['malware', 'macro', 'document'],
  },
  {
    id: 'inc-006',
    reportNumber: 'CS-2024-21789',
    title: 'Fake tech support call asking for remote access',
    description:
      'I received a call from someone claiming to be Microsoft support. They said my computer had a virus and asked me to install remote access software. I hung up without complying.',
    category: 'social_engineering',
    severity: 'low',
    status: 'resolved',
    priority: 'low',
    reportedBy: 'user-001',
    reportedAt: '2024-10-05T15:45:00Z',
    updatedAt: '2024-10-06T09:00:00Z',
    incidentDate: '2024-10-05T15:30:00Z',
    evidence: [],
    resolutionNotes: 'No compromise detected. User educated on tech support scams.',
    tags: ['social-engineering', 'vishing', 'tech-support-scam'],
  },
];

// ─── Demo Analyses ────────────────────────────────────────────────────────────

export const DEMO_ANALYSES: IncidentAnalysis[] = [
  {
    id: 'ana-001',
    incidentId: 'inc-001',
    status: 'complete',
    predictedCategory: 'phishing',
    predictedSeverity: 'high',
    confidenceScore: 0.91,
    plainLanguageExplanation:
      'Based on the details you provided, this appears to be a credential-harvesting phishing attack. The attacker created a domain mimicking your IT department to trick you into entering your login credentials. Key indicators include: the domain was registered recently, the sender address does not match your company\'s official domain, and the link points to a non-company website. You were right not to click the link.',
    recommendedActions: [
      {
        id: 'ra-001-1',
        order: 1,
        action: 'Do not click the suspicious link',
        detail: 'You have already taken this step. The link likely leads to a fake login page designed to steal your credentials.',
        urgency: 'immediate',
        completed: true,
      },
      {
        id: 'ra-001-2',
        order: 2,
        action: 'Report the email to your IT/security team',
        detail: 'Forward the original email as an attachment (not inline) to your security team or IT helpdesk so they can investigate and warn others.',
        urgency: 'immediate',
        completed: true,
      },
      {
        id: 'ra-001-3',
        order: 3,
        action: 'Change your password as a precaution',
        detail: 'Even though you did not click the link, change your account password and enable multi-factor authentication if not already active.',
        urgency: 'soon',
        completed: false,
      },
      {
        id: 'ra-001-4',
        order: 4,
        action: 'Warn your colleagues',
        detail: 'Alert team members that a phishing campaign targeting your organization may be underway.',
        urgency: 'soon',
        completed: false,
      },
    ],
    suspiciousIndicators: [
      {
        type: 'url',
        value: 'it-support-verify.example-fake.net',
        note: 'Domain does not belong to your organization. Registered recently. Contains misleading keywords.',
      },
      {
        type: 'email',
        value: 'it.support@company-helpdesk.net',
        note: 'Sender domain mimics a legitimate IT helpdesk but is not your company\'s official domain.',
      },
    ],
    limitations: [
      'This analysis is based solely on the information you provided and is not a live scan of any URL or email server.',
      'Confidence score is derived from pattern matching against known phishing indicators in training data — not real-time threat intelligence.',
      'An analyst should review before any organizational action is taken.',
    ],
    analystReviewStatus: 'reviewed',
    analystComment: 'Confirmed. Domain blocked at perimeter. Incident escalated to awareness campaign.',
    generatedAt: '2024-10-10T09:20:00Z',
    isDemoData: true,
  },
  {
    id: 'ana-002',
    incidentId: 'inc-002',
    status: 'complete',
    predictedCategory: 'ransomware',
    predictedSeverity: 'critical',
    plainLanguageExplanation:
      'The symptoms you described — files renamed with a .locked extension and a ransom demand message — are consistent with a ransomware infection. Ransomware is malicious software that encrypts your files and demands payment for the decryption key. Paying the ransom is not recommended as it does not guarantee file recovery and funds criminal activity. You took the right steps by disconnecting from the network immediately.',
    recommendedActions: [
      {
        id: 'ra-002-1',
        order: 1,
        action: 'Keep the device isolated from the network',
        detail: 'Do not reconnect to Wi-Fi or Ethernet. This prevents the ransomware from spreading to shared drives or other devices.',
        urgency: 'immediate',
        completed: true,
      },
      {
        id: 'ra-002-2',
        order: 2,
        action: 'Do not pay the ransom',
        detail: 'Payment does not guarantee decryption and funds criminal operations. There are better recovery options.',
        urgency: 'immediate',
        completed: false,
      },
      {
        id: 'ra-002-3',
        order: 3,
        action: 'Preserve evidence before any recovery attempt',
        detail: 'Create a disk image if possible. Security analysts may need this to identify the ransomware variant and assess recovery options.',
        urgency: 'soon',
        completed: false,
      },
      {
        id: 'ra-002-4',
        order: 4,
        action: 'Check for backup availability',
        detail: 'Identify whether unaffected backups exist. This is the most reliable recovery path.',
        urgency: 'soon',
        completed: false,
      },
      {
        id: 'ra-002-5',
        order: 5,
        action: 'Report to national cybercrime authority',
        detail: 'Ransomware attacks should be reported to authorities such as Action Fraud (UK) or IC3 (US). This aids law enforcement investigations.',
        urgency: 'when_possible',
        completed: false,
      },
    ],
    suspiciousIndicators: [
      {
        type: 'pattern',
        value: '.locked file extension',
        note: 'Files renamed with this extension indicate encryption by ransomware. Common in LockBit and related variants.',
      },
    ],
    limitations: [
      'Ransomware variant cannot be identified from the description alone. Evidence disk image is required for exact identification.',
      'Recovery options depend on the specific variant and whether decryption tools are publicly available.',
      'This analysis does not constitute incident response. Engage a qualified security professional.',
    ],
    analystReviewStatus: 'in_progress',
    generatedAt: '2024-10-12T14:10:00Z',
    isDemoData: true,
  },
  {
    id: 'ana-003',
    incidentId: 'inc-003',
    status: 'complete',
    predictedCategory: 'data_breach',
    predictedSeverity: 'medium',
    confidenceScore: 0.78,
    plainLanguageExplanation:
      'Your email address appearing in a breach notification service indicates your credentials were included in a database leaked from a third-party service. If you reuse passwords across services, attackers may attempt to use these credentials on other accounts — this is called credential stuffing.',
    recommendedActions: [
      {
        id: 'ra-003-1',
        order: 1,
        action: 'Change your password immediately',
        detail: 'Change your password on the affected account and on any other service where you use the same password.',
        urgency: 'immediate',
        completed: true,
      },
      {
        id: 'ra-003-2',
        order: 2,
        action: 'Enable multi-factor authentication',
        detail: 'Enable MFA on your account. This significantly reduces the risk of unauthorized access even if credentials are known.',
        urgency: 'immediate',
        completed: true,
      },
      {
        id: 'ra-003-3',
        order: 3,
        action: 'Review account activity',
        detail: 'Check login history for any unfamiliar sessions and terminate them.',
        urgency: 'soon',
        completed: false,
      },
    ],
    suspiciousIndicators: [],
    limitations: [
      'The breach source and the specific data exposed are not confirmed from the information provided.',
      'Breach notification services index publicly leaked data; some breaches may be older or re-listed.',
    ],
    analystReviewStatus: 'reviewed',
    analystComment: 'Breach verified. Enforced password reset and MFA enrollment.',
    generatedAt: '2024-10-08T16:35:00Z',
    isDemoData: true,
  },
];

// ─── Demo Activity ────────────────────────────────────────────────────────────

export const DEMO_ACTIVITY: ActivityEvent[] = [
  {
    id: 'act-001',
    type: 'incident_created',
    incidentId: 'inc-005',
    reportNumber: 'CS-2024-21456',
    title: 'New incident submitted',
    description: 'Malicious attachment in email from known contact',
    performedBy: 'user-004',
    performedAt: '2024-10-14T11:20:00Z',
  },
  {
    id: 'act-002',
    type: 'incident_created',
    incidentId: 'inc-004',
    reportNumber: 'CS-2024-21003',
    title: 'New incident submitted',
    description: 'Strange login from unfamiliar location',
    performedBy: 'user-004',
    performedAt: '2024-10-13T08:00:00Z',
  },
  {
    id: 'act-003',
    type: 'analysis_complete',
    incidentId: 'inc-002',
    reportNumber: 'CS-2024-19871',
    title: 'AI analysis generated',
    description: 'Analysis complete: Ransomware — Critical severity',
    performedBy: 'system',
    performedAt: '2024-10-12T14:10:00Z',
  },
  {
    id: 'act-004',
    type: 'analyst_assigned',
    incidentId: 'inc-002',
    reportNumber: 'CS-2024-19871',
    title: 'Analyst assigned',
    description: 'Vikram Nair assigned to review incident',
    performedBy: 'user-002',
    performedAt: '2024-10-12T15:00:00Z',
  },
  {
    id: 'act-005',
    type: 'status_changed',
    incidentId: 'inc-001',
    reportNumber: 'CS-2024-18432',
    title: 'Status updated',
    description: 'Status changed to Analyst Reviewed',
    performedBy: 'user-002',
    performedAt: '2024-10-11T14:30:00Z',
  },
  {
    id: 'act-006',
    type: 'incident_created',
    incidentId: 'inc-001',
    reportNumber: 'CS-2024-18432',
    title: 'New incident submitted',
    description: 'Suspicious phishing email from IT department impersonator',
    performedBy: 'user-001',
    performedAt: '2024-10-10T09:15:00Z',
  },
];

// ─── Dashboard Summary ────────────────────────────────────────────────────────

export function buildDashboardSummary(userId?: string, role?: string): DashboardSummary {
  const incidents = role === 'analyst' || role === 'admin'
    ? DEMO_INCIDENTS
    : DEMO_INCIDENTS.filter(i => !userId || i.reportedBy === userId);

  const open = incidents.filter(i =>
    ['submitted', 'under_review', 'analysing'].includes(i.status)
  ).length;
  const resolved = incidents.filter(i =>
    ['resolved', 'closed'].includes(i.status)
  ).length;
  const highPriority = incidents.filter(i =>
    ['critical', 'high'].includes(i.priority)
  ).length;

  const categoryMap = new Map<string, number>();
  const statusMap = new Map<string, number>();

  incidents.forEach(i => {
    categoryMap.set(i.category, (categoryMap.get(i.category) ?? 0) + 1);
    statusMap.set(i.status, (statusMap.get(i.status) ?? 0) + 1);
  });

  return {
    totalReports: incidents.length,
    openIncidents: open,
    resolvedReports: resolved,
    highPriorityReports: highPriority,
    categoryDistribution: Array.from(categoryMap.entries()).map(([category, count]) => ({
      category: category as never,
      count,
    })),
    statusBreakdown: Array.from(statusMap.entries()).map(([status, count]) => ({
      status: status as never,
      count,
    })),
    recentIncidents: incidents.slice(0, 5),
    recentActivity: DEMO_ACTIVITY.slice(0, 8),
  };
}
