/**
 * Mock Incident Service
 * In-memory CRUD for incidents. Persists for the active browser session.
 */
import type {
  Incident,
  IncidentAnalysis,
  CreateIncidentPayload,
  IncidentFilters,
  PaginatedResponse,
  ApiResult,
  DashboardSummary,
  IncidentStatus,
  IncidentSeverity,
  IncidentPriority,
} from '@/types';
import {
  DEMO_INCIDENTS,
  DEMO_ANALYSES,
  buildDashboardSummary,
} from './mockData';
import { generateId, generateReportNumber } from '@/lib/utils';

// In-memory store (session-scoped)
let incidentStore: Incident[] = [...DEMO_INCIDENTS];
let analysisStore: IncidentAnalysis[] = [...DEMO_ANALYSES];

function delay(ms = 500): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ─── Severity inference from category ────────────────────────────────────────
function inferSeverity(category: string): IncidentSeverity {
  const map: Record<string, IncidentSeverity> = {
    ransomware: 'critical',
    data_breach: 'high',
    malware: 'high',
    unauthorized_access: 'high',
    phishing: 'high',
    ddos: 'medium',
    insider_threat: 'medium',
    social_engineering: 'low',
    other: 'medium',
  };
  return map[category] ?? 'medium';
}

function inferPriority(severity: IncidentSeverity): IncidentPriority {
  return severity as IncidentPriority;
}

// ─── Deterministic mock analysis generator ───────────────────────────────────
function generateAnalysis(incident: Incident): IncidentAnalysis {
  const existing = analysisStore.find(a => a.incidentId === incident.id);
  if (existing) return existing;

  const severity = inferSeverity(incident.category);

  const explanations: Record<string, string> = {
    phishing:
      'The details you provided indicate a phishing attack — an attempt to trick you into revealing credentials or personal information. Phishing emails often impersonate trusted entities and create urgency.',
    malware:
      'The behavior described is consistent with malware execution. Macros in Office documents are a common delivery mechanism for malicious payloads. Your immediate action in closing the document was correct.',
    data_breach:
      'Your details suggest your credentials were exposed in a third-party data breach. Attackers may attempt credential stuffing across multiple services using the leaked data.',
    ransomware:
      'The symptoms described — encrypted files with unfamiliar extensions and a ransom demand — are characteristic of ransomware. This is a severe threat requiring immediate containment.',
    social_engineering:
      'This appears to be a social engineering attempt — manipulating you into performing an action or revealing information. The caller was likely a scammer impersonating a legitimate service.',
    unauthorized_access:
      'The login activity you described suggests possible unauthorized account access. The absence of an MFA prompt despite MFA being enabled warrants urgent investigation.',
    ddos:
      'The symptoms suggest a Distributed Denial of Service (DDoS) attack — an attempt to overwhelm a service with traffic. This requires infrastructure-level response.',
    insider_threat:
      'The behaviour described may indicate an insider threat — malicious or negligent actions by someone with legitimate access. This requires careful, confidential investigation.',
    other:
      'Based on the information provided, the incident does not clearly match a single known attack pattern. More evidence would be needed for a precise classification.',
  };

  const newAnalysis: IncidentAnalysis = {
    id: `ana-${generateId()}`,
    incidentId: incident.id,
    status: incident.evidence.length === 0 && !incident.suspiciousUrl && !incident.suspiciousSender
      ? 'insufficient_evidence'
      : 'complete',
    predictedCategory: incident.category,
    predictedSeverity: severity,
    confidenceScore: incident.evidence.length > 0 ? 0.72 + Math.random() * 0.18 : undefined,
    plainLanguageExplanation: explanations[incident.category] ?? explanations['other'],
    recommendedActions: [
      {
        id: `ra-${generateId()}-1`,
        order: 1,
        action: 'Preserve all evidence',
        detail: 'Do not delete or modify any files, emails, or logs related to this incident. Take screenshots if possible.',
        urgency: 'immediate',
        completed: false,
      },
      {
        id: `ra-${generateId()}-2`,
        order: 2,
        action: 'Notify your IT or security team',
        detail: 'Inform your organization\'s IT helpdesk or security operations centre about this incident so they can take appropriate action.',
        urgency: 'immediate',
        completed: false,
      },
      {
        id: `ra-${generateId()}-3`,
        order: 3,
        action: 'Change account passwords',
        detail: 'As a precaution, change passwords on any accounts that may have been exposed or compromised.',
        urgency: 'soon',
        completed: false,
      },
      {
        id: `ra-${generateId()}-4`,
        order: 4,
        action: 'Enable multi-factor authentication',
        detail: 'If not already enabled, activate MFA on all critical accounts to prevent unauthorized access.',
        urgency: 'when_possible',
        completed: false,
      },
    ],
    suspiciousIndicators: [
      ...(incident.suspiciousUrl ? [{
        type: 'url' as const,
        value: incident.suspiciousUrl,
        note: 'URL provided by reporter. Not verified or visited. Treat as potentially malicious.',
      }] : []),
      ...(incident.suspiciousSender ? [{
        type: 'email' as const,
        value: incident.suspiciousSender,
        note: 'Sender address provided by reporter. Not independently verified.',
      }] : []),
    ],
    limitations: [
      'This analysis is generated from reporter-provided information only. No live scanning of URLs, files, or networks was performed.',
      'Confidence scores reflect pattern matching — not real-time threat intelligence.',
      'A qualified security analyst should review this assessment before organizational action is taken.',
      'This is an academic prototype. Do not rely on this for critical security decisions.',
    ],
    analystReviewStatus: 'pending',
    generatedAt: new Date().toISOString(),
    isDemoData: true,
  };

  analysisStore.push(newAnalysis);
  return newAnalysis;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function mockGetIncidents(
  filters: IncidentFilters = {},
  userId?: string,
  role?: string,
): Promise<ApiResult<PaginatedResponse<Incident>>> {
  await delay(600);

  let results = role === 'analyst' || role === 'admin'
    ? [...incidentStore]
    : incidentStore.filter(i => !userId || i.reportedBy === userId);

  // Search
  if (filters.search) {
    const q = filters.search.toLowerCase();
    results = results.filter(i =>
      i.reportNumber.toLowerCase().includes(q) ||
      i.title.toLowerCase().includes(q) ||
      i.description.toLowerCase().includes(q)
    );
  }

  // Filters
  if (filters.category) results = results.filter(i => i.category === filters.category);
  if (filters.severity) results = results.filter(i => i.severity === filters.severity);
  if (filters.status) results = results.filter(i => i.status === filters.status);

  // Sort
  const sortBy = filters.sortBy ?? 'reportedAt';
  const sortOrder = filters.sortOrder ?? 'desc';
  results.sort((a, b) => {
    const av = String(a[sortBy as keyof Incident] ?? '');
    const bv = String(b[sortBy as keyof Incident] ?? '');
    return sortOrder === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
  });

  // Paginate
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 10;
  const total = results.length;
  const totalPages = Math.ceil(total / pageSize);
  const data = results.slice((page - 1) * pageSize, page * pageSize);

  return {
    ok: true,
    data: { data, meta: { page, pageSize, total, totalPages } },
  };
}

export async function mockGetIncident(id: string): Promise<ApiResult<Incident>> {
  await delay(400);
  const incident = incidentStore.find(i => i.id === id);
  if (!incident) return { ok: false, error: { message: 'Incident not found.', code: 'NOT_FOUND' } };
  return { ok: true, data: incident };
}

export async function mockCreateIncident(
  payload: CreateIncidentPayload,
  userId: string,
): Promise<ApiResult<Incident>> {
  await delay(900);

  const severity = inferSeverity(payload.category);
  const now = new Date().toISOString();

  const incident: Incident = {
    id: `inc-${generateId()}`,
    reportNumber: generateReportNumber(),
    title: payload.title,
    description: payload.description,
    category: payload.category,
    severity,
    priority: inferPriority(severity),
    status: 'submitted',
    reportedBy: userId,
    reportedAt: now,
    updatedAt: now,
    incidentDate: payload.incidentDate,
    suspiciousUrl: payload.suspiciousUrl,
    suspiciousSender: payload.suspiciousSender,
    evidence: (payload.evidenceFiles ?? []).map(f => ({
      id: `ev-${generateId()}`,
      name: f.name,
      type: f.type,
      size: f.size,
      uploadedAt: now,
      demoOnly: true,
    })),
    tags: [payload.category],
  };

  incidentStore.unshift(incident);
  return { ok: true, data: incident };
}

export async function mockGetAnalysis(incidentId: string): Promise<ApiResult<IncidentAnalysis>> {
  await delay(700);
  const incident = incidentStore.find(i => i.id === incidentId);
  if (!incident) return { ok: false, error: { message: 'Incident not found.', code: 'NOT_FOUND' } };

  const analysis = generateAnalysis(incident);
  return { ok: true, data: analysis };
}

export async function mockRunAnalysis(incidentId: string): Promise<ApiResult<IncidentAnalysis>> {
  await delay(2000); // Simulate AI processing time

  const incident = incidentStore.find(i => i.id === incidentId);
  if (!incident) return { ok: false, error: { message: 'Incident not found.', code: 'NOT_FOUND' } };

  // Update incident status
  incident.status = 'analysing';
  await delay(1500);
  incident.status = 'analyst_reviewed';
  incident.updatedAt = new Date().toISOString();

  // Remove any existing analysis to force regeneration
  analysisStore = analysisStore.filter(a => a.incidentId !== incidentId);

  const analysis = generateAnalysis(incident);
  return { ok: true, data: analysis };
}

export async function mockUpdateIncidentStatus(
  incidentId: string,
  status: IncidentStatus,
  notes?: string,
): Promise<ApiResult<Incident>> {
  await delay(400);
  const incident = incidentStore.find(i => i.id === incidentId);
  if (!incident) return { ok: false, error: { message: 'Incident not found.', code: 'NOT_FOUND' } };

  incident.status = status;
  incident.updatedAt = new Date().toISOString();
  if (notes) incident.analystNotes = notes;
  if (status === 'resolved') incident.resolutionNotes = notes;

  return { ok: true, data: incident };
}

export async function mockAddAnalystNote(
  incidentId: string,
  note: string,
  analystId: string,
): Promise<ApiResult<Incident>> {
  await delay(400);
  const incident = incidentStore.find(i => i.id === incidentId);
  if (!incident) return { ok: false, error: { message: 'Incident not found.', code: 'NOT_FOUND' } };

  incident.analystId = analystId;
  incident.analystNotes = note;
  incident.updatedAt = new Date().toISOString();

  return { ok: true, data: incident };
}

export async function mockGetDashboard(userId?: string, role?: string): Promise<ApiResult<DashboardSummary>> {
  await delay(500);
  return { ok: true, data: buildDashboardSummary(userId, role) };
}
