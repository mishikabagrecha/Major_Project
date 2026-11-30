/**
 * Centralized API client.
 * Seamlessly switches between simulated mock adapter and live FastAPI backend.
 * Reads VITE_API_MODE ('mock' | 'api') and VITE_API_BASE_URL.
 */
import type {
  LoginCredentials,
  RegisterData,
  AuthResponse,
  Incident,
  IncidentAnalysis,
  CreateIncidentPayload,
  IncidentFilters,
  PaginatedResponse,
  DashboardSummary,
  User,
  ApiResult,
  IncidentStatus,
  IncidentCategory,
  IncidentSeverity,
  RecommendedAction,
  SuspiciousIndicator,
  ActivityEvent,
} from '@/types';

import { useAuthStore, isTokenExpired } from '@/store/authStore';
import { mockLogin, mockRegister, mockGetMe } from './mocks/mockAuthService';
import {
  mockGetIncidents,
  mockGetIncident,
  mockCreateIncident,
  mockGetAnalysis,
  mockRunAnalysis,
  mockUpdateIncidentStatus,
  mockAddAnalystNote,
  mockGetDashboard,
} from './mocks/mockIncidentService';

const API_MODE = import.meta.env.VITE_API_MODE ?? 'api';
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

// ─── Status Mapping Utilities ────────────────────────────────────────────────

function mapBackendStatusToFrontend(status: string): IncidentStatus {
  switch (status) {
    case 'new':
      return 'submitted';
    case 'in_review':
      return 'under_review';
    case 'analyzed':
      return 'analysing';
    case 'action_required':
      return 'analyst_reviewed';
    case 'resolved':
      return 'resolved';
    default:
      return 'submitted';
  }
}

function mapFrontendStatusToBackend(status: IncidentStatus): string {
  switch (status) {
    case 'submitted':
      return 'new';
    case 'under_review':
      return 'in_review';
    case 'analysing':
      return 'analyzed';
    case 'analyst_reviewed':
      return 'action_required';
    case 'resolved':
    case 'closed':
      return 'resolved';
    default:
      return 'new';
  }
}

function mapBackendUserToFrontend(u: any): User {
  return {
    id: u.id,
    email: u.email,
    name: u.full_name,
    role: u.role === 'analyst' || u.role === 'admin' ? u.role : 'user',
    avatar: u.avatar_url,
    createdAt: u.created_at,
  };
}

function mapBackendIncidentToFrontend(inc: any): Incident {
  return {
    id: inc.id,
    reportNumber: inc.incident_number,
    title: inc.title,
    description: inc.description,
    category: inc.category as IncidentCategory,
    severity: inc.severity as IncidentSeverity,
    status: mapBackendStatusToFrontend(inc.status),
    priority: inc.severity as IncidentSeverity,
    reportedBy: inc.reporter_id,
    reporterName: inc.reporter_name || inc.reporter?.full_name || undefined,
    reportedAt: inc.reported_at,
    updatedAt: inc.updated_at,
    incidentDate: inc.reported_at,
    affectedSystems: inc.affected_systems || undefined,
    evidence: (inc.evidence_files || []).map((ev: any) => ({
      id: ev.id,
      name: ev.file_name,
      type: ev.file_type,
      size: ev.file_size,
      uploadedAt: ev.uploaded_at,
      demoOnly: false,
    })),
    analystNotes: inc.notes?.length ? inc.notes.map((n: any) => n.content).join('\n---\n') : undefined,
    tags: [inc.category, inc.severity],
  };
}

function mapBackendAnalysisToFrontend(data: any, incidentId: string): IncidentAnalysis {
  const actions: RecommendedAction[] = (data.recommendations || []).map((r: any, idx: number) => ({
    id: r.id,
    order: r.order ?? idx + 1,
    action: r.action,
    detail: `Priority: ${r.priority} | Category: ${r.category}`,
    urgency: r.priority === 'immediate' ? 'immediate' : r.priority === 'high' ? 'soon' : 'when_possible',
    completed: r.is_completed ?? false,
  }));

  const indicators: SuspiciousIndicator[] = (data.indicators || []).map((ind: any) => ({
    type: ind.type || 'pattern',
    value: ind.description || 'Observed anomaly',
    note: `Severity: ${ind.severity || 'medium'}`,
  }));

  return {
    id: data.id,
    incidentId: incidentId,
    status: 'complete',
    predictedCategory: (data.threat_category || 'other').toLowerCase() as IncidentCategory,
    predictedSeverity: (data.threat_level || 'medium').toLowerCase() as IncidentSeverity,
    confidenceScore: data.confidence_score,
    plainLanguageExplanation: data.summary + '\n\n' + data.explanation,
    recommendedActions: actions,
    suspiciousIndicators: indicators,
    limitations: [
      'Heuristic prototype model: Analysis based on rule telemetry and submitted indicators.',
      'Analyst confirmation is recommended before critical containment actions.',
      'False positives may occur on novel or encrypted attack vectors.',
    ],
    analystReviewStatus: data.analyst_notes ? 'reviewed' : 'pending',
    analystComment: data.analyst_notes,
    generatedAt: data.analyzed_at,
    threatCategoryTitle: data.threat_category,
    followUpQuestions: data.follow_up_questions || [],
    isRuleBasedFallback: data.is_rule_based_fallback || false,
    safeGuidanceNotice: data.safe_guidance_notice,
    modelVersion: data.model_version,
    isDemoData: false,
  };
}

// ─── HTTP Core Request ────────────────────────────────────────────────────────

async function httpRequest<T>(
  method: string,
  path: string,
  body?: unknown,
  token?: string,
): Promise<ApiResult<T>> {
  try {
    const store = useAuthStore.getState();
    const activeToken = token || store.token || undefined;

    // Proactively detect expired tokens before transmitting broken requests
    if (activeToken && isTokenExpired(activeToken)) {
      store.logout();
      try {
        await fetch(`${BASE_URL}/api/v1/auth/logout`, { method: 'POST', credentials: 'include' });
      } catch (_) {}
      return {
        ok: false,
        error: { message: 'Your session has expired. Please sign in again.', code: '401' },
      };
    }

    const headers: Record<string, string> = {};
    if (activeToken) {
      headers['Authorization'] = `Bearer ${activeToken}`;
    }

    let requestBody: any;
    if (body instanceof FormData) {
      requestBody = body;
    } else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      requestBody = JSON.stringify(body);
    }

    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: requestBody,
      credentials: 'include',
    });

    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const json = isJson ? await res.json() : null;

    if (!res.ok) {
      // If 401 on an authenticated call, invalidate invalid session to unblock UI
      if (res.status === 401 && path !== '/api/v1/auth/login') {
        store.logout();
        try {
          await fetch(`${BASE_URL}/api/v1/auth/logout`, { method: 'POST', credentials: 'include' });
        } catch (_) {}
        const errMsg = json?.detail || 'Your session has expired or is invalid. Please sign in again.';
        return { ok: false, error: { message: errMsg, code: '401' } };
      }

      const errMsg = json?.detail || json?.message || `Request failed with status ${res.status}`;
      return { ok: false, error: { message: errMsg, code: String(res.status) } };
    }

    return { ok: true, data: json as T };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return { ok: false, error: { message, code: 'NETWORK_ERROR' } };
  }
}

// ─── Auth API ─────────────────────────────────────────────────────────────────

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<ApiResult<AuthResponse>> => {
    if (API_MODE === 'mock') return mockLogin(credentials);

    const res = await httpRequest<any>('POST', '/api/v1/auth/login', credentials);
    if (!res.ok) return res;

    return {
      ok: true,
      data: {
        token: res.data.access_token,
        user: mapBackendUserToFrontend(res.data.user),
      },
    };
  },

  register: async (data: RegisterData): Promise<ApiResult<AuthResponse>> => {
    if (API_MODE === 'mock') return mockRegister(data);

    const payload = {
      email: data.email,
      password: data.password,
      full_name: data.name,
      role: 'student',
    };

    const res = await httpRequest<any>('POST', '/api/v1/auth/register', payload);
    if (!res.ok) return res;

    return {
      ok: true,
      data: {
        token: res.data.access_token,
        user: mapBackendUserToFrontend(res.data.user),
      },
    };
  },

  getMe: async (token?: string): Promise<ApiResult<User>> => {
    if (API_MODE === 'mock') return mockGetMe(token ?? '');

    const res = await httpRequest<any>('GET', '/api/v1/auth/me', undefined, token);
    if (!res.ok) return res;

    return {
      ok: true,
      data: mapBackendUserToFrontend(res.data),
    };
  },

  refreshToken: async (): Promise<ApiResult<AuthResponse>> => {
    const res = await httpRequest<any>('POST', '/api/v1/auth/refresh');
    if (!res.ok) return res;

    const refreshedData = {
      token: res.data.access_token,
      user: mapBackendUserToFrontend(res.data.user),
    };
    useAuthStore.getState().setAuth(refreshedData.user, refreshedData.token);
    return { ok: true, data: refreshedData };
  },

  logout: async (): Promise<void> => {
    try {
      await fetch(`${BASE_URL}/api/v1/auth/logout`, { method: 'POST', credentials: 'include' });
    } catch (_) {}
    useAuthStore.getState().logout();
  },
};

// ─── Incident API ─────────────────────────────────────────────────────────────

export const incidentApi = {
  list: async (
    filters: IncidentFilters,
    userId?: string,
    role?: string,
    token?: string
  ): Promise<ApiResult<PaginatedResponse<Incident>>> => {
    if (API_MODE === 'mock') return mockGetIncidents(filters, userId, role);

    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.category) params.set('category', filters.category);
    if (filters.severity) params.set('severity', filters.severity);
    if (filters.status) {
      params.set('status', mapFrontendStatusToBackend(filters.status as IncidentStatus));
    }
    if (filters.page) params.set('page', String(filters.page));
    if (filters.pageSize) params.set('page_size', String(filters.pageSize));

    const res = await httpRequest<any>('GET', `/api/v1/incidents?${params.toString()}`, undefined, token);
    if (!res.ok) return res;

    const items = (res.data.items || []).map(mapBackendIncidentToFrontend);
    return {
      ok: true,
      data: {
        data: items,
        meta: {
          total: res.data.total,
          page: res.data.page,
          pageSize: res.data.page_size,
          totalPages: res.data.total_pages,
        },
      },
    };
  },

  get: async (id: string, token?: string): Promise<ApiResult<Incident>> => {
    if (API_MODE === 'mock') return mockGetIncident(id);

    const res = await httpRequest<any>('GET', `/api/v1/incidents/${id}`, undefined, token);
    if (!res.ok) return res;

    return {
      ok: true,
      data: mapBackendIncidentToFrontend(res.data),
    };
  },

  create: async (payload: CreateIncidentPayload, userId: string, token?: string): Promise<ApiResult<Incident>> => {
    if (API_MODE === 'mock') return mockCreateIncident(payload, userId);

    const backendPayload = {
      title: payload.title,
      category: payload.category,
      severity: 'medium',
      description: payload.description,
      affected_systems: payload.suspiciousUrl || payload.suspiciousSender || undefined,
    };

    const res = await httpRequest<any>('POST', '/api/v1/incidents', backendPayload, token);
    if (!res.ok) return res;

    const createdIncident = mapBackendIncidentToFrontend(res.data);

    // If there are evidence files, upload them
    if (payload.evidenceFiles && payload.evidenceFiles.length > 0) {
      for (const file of payload.evidenceFiles) {
        const formData = new FormData();
        formData.append('file', file);
        await httpRequest('POST', `/api/v1/incidents/${createdIncident.id}/evidence`, formData, token);
      }
    }

    return {
      ok: true,
      data: createdIncident,
    };
  },

  getAnalysis: async (incidentId: string, token?: string): Promise<ApiResult<IncidentAnalysis>> => {
    if (API_MODE === 'mock') return mockGetAnalysis(incidentId);

    const res = await httpRequest<any>('GET', `/api/v1/incidents/${incidentId}/analysis`, undefined, token);
    if (!res.ok) return res;

    return {
      ok: true,
      data: mapBackendAnalysisToFrontend(res.data, incidentId),
    };
  },

  runAnalysis: async (incidentId: string, token?: string): Promise<ApiResult<IncidentAnalysis>> => {
    if (API_MODE === 'mock') return mockRunAnalysis(incidentId);

    const res = await httpRequest<any>('POST', `/api/v1/incidents/${incidentId}/analyze`, undefined, token);
    if (!res.ok) return res;

    return {
      ok: true,
      data: mapBackendAnalysisToFrontend(res.data, incidentId),
    };
  },

  runTriage: async (
    payload: { title?: string; description: string; category?: string; affected_systems?: string },
    token?: string
  ): Promise<ApiResult<IncidentAnalysis>> => {
    const res = await httpRequest<any>('POST', '/api/v1/incidents/triage', payload, token);
    if (!res.ok) return res;

    return {
      ok: true,
      data: mapBackendAnalysisToFrontend(res.data, res.data.incident_id),
    };
  },

  analyzeUrl: async (url: string, token?: string): Promise<ApiResult<any>> => {
    return httpRequest<any>('POST', '/api/v1/incidents/analyze-url', { url }, token);
  },

  analyzeMessage: async (
    payload: {
      content: string;
      message_type?: string;
      sender_info?: string;
      subject?: string;
    },
    token?: string
  ): Promise<ApiResult<any>> => {
    return httpRequest<any>('POST', '/api/v1/incidents/analyze-message', payload, token);
  },

  updateStatus: async (
    incidentId: string,
    status: IncidentStatus,
    notes?: string,
    token?: string
  ): Promise<ApiResult<Incident>> => {
    if (API_MODE === 'mock') return mockUpdateIncidentStatus(incidentId, status, notes);

    const backendStatus = mapFrontendStatusToBackend(status);
    const res = await httpRequest<any>(
      'PATCH',
      `/api/v1/incidents/${incidentId}/status`,
      { status: backendStatus, comment: notes },
      token
    );
    if (!res.ok) return res;

    return {
      ok: true,
      data: mapBackendIncidentToFrontend(res.data),
    };
  },

  addAnalystNote: async (
    incidentId: string,
    note: string,
    analystId: string,
    token?: string
  ): Promise<ApiResult<Incident>> => {
    if (API_MODE === 'mock') return mockAddAnalystNote(incidentId, note, analystId);

    const res = await httpRequest<any>(
      'POST',
      `/api/v1/incidents/${incidentId}/notes`,
      { content: note, is_internal: true },
      token
    );
    if (!res.ok) return res;

    // Fetch refreshed incident
    return incidentApi.get(incidentId, token);
  },

  toggleRecommendation: async (
    incidentId: string,
    recId: string,
    isCompleted: boolean,
    token?: string
  ): Promise<ApiResult<any>> => {
    return httpRequest<any>(
      'PATCH',
      `/api/v1/incidents/${incidentId}/recommendations/${recId}`,
      { is_completed: isCompleted },
      token
    );
  },

  escalate: async (
    incidentId: string,
    comment?: string,
    token?: string
  ): Promise<ApiResult<Incident>> => {
    const res = await httpRequest<any>(
      'POST',
      `/api/v1/incidents/${incidentId}/escalate`,
      { comment: comment || 'Urgent security escalation requested via AI Copilot' },
      token
    );
    if (!res.ok) return res;
    return {
      ok: true,
      data: mapBackendIncidentToFrontend(res.data),
    };
  },

  createFromTriage: async (
    payload: {
      title?: string;
      description: string;
      category?: string;
      severity?: string;
      affected_systems?: string;
      user_context?: string;
      escalate_now?: boolean;
    },
    token?: string
  ): Promise<ApiResult<{ incident: Incident; analysis?: IncidentAnalysis }>> => {
    const res = await httpRequest<any>(
      'POST',
      '/api/v1/incidents/triage-to-incident',
      payload,
      token
    );
    if (!res.ok) return res;

    const inc = mapBackendIncidentToFrontend(res.data);
    const analysis = res.data.analysis ? mapBackendAnalysisToFrontend(res.data.analysis, inc.id) : undefined;
    return {
      ok: true,
      data: {
        incident: inc,
        analysis,
      },
    };
  },

  addNote: async (
    incidentId: string,
    content: string,
    isInternal: boolean = false,
    token?: string
  ): Promise<ApiResult<any>> => {
    return httpRequest<any>(
      'POST',
      `/api/v1/incidents/${incidentId}/notes`,
      { content, is_internal: isInternal },
      token
    );
  },
};

// ─── Dashboard API ────────────────────────────────────────────────────────────

export const dashboardApi = {
  getSummary: async (userId?: string, role?: string, token?: string): Promise<ApiResult<DashboardSummary>> => {
    if (API_MODE === 'mock') return mockGetDashboard(userId, role);

    const res = await httpRequest<any>('GET', '/api/v1/dashboard/summary', undefined, token);
    if (!res.ok) return res;

    const data = res.data;
    const catDist = (data.category_distribution || []).map((c: any) => ({
      category: c.category as IncidentCategory,
      count: c.count,
    }));

    const statBreak = (data.status_breakdown || []).map((s: any) => ({
      status: mapBackendStatusToFrontend(s.status),
      count: s.count,
    }));

    const sevDist = (data.severity_distribution || []).map((s: any) => ({
      severity: s.severity,
      count: s.count,
    }));

    const recent = (data.recent_incidents || []).map(mapBackendIncidentToFrontend);

    const activities: ActivityEvent[] = (data.activity_timeline || []).map((act: any) => ({
      id: act.id,
      type: 'status_changed',
      incidentId: act.incident_id || '',
      reportNumber: act.incident_number || 'INC',
      title: act.description,
      description: act.description,
      performedBy: 'System / Analyst',
      performedAt: act.timestamp,
    }));

    return {
      ok: true,
      data: {
        totalReports: data.metrics?.total_incidents ?? 0,
        openIncidents: data.metrics?.open_incidents ?? data.metrics?.in_review ?? 0,
        resolvedReports: data.metrics?.resolved ?? 0,
        highPriorityReports: data.metrics?.critical ?? 0,
        unassignedReports: data.metrics?.unassigned ?? 0,
        criticalHighCount: data.metrics?.high_critical ?? data.metrics?.critical ?? 0,
        severityDistribution: sevDist,
        categoryDistribution: catDist,
        statusBreakdown: statBreak,
        recentIncidents: recent,
        recentActivity: activities,
      },
    };
  },
};
