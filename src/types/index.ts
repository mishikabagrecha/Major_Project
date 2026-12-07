// ─── User & Auth Types ───────────────────────────────────────────────────────

export type UserRole = 'user' | 'analyst' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// ─── Incident Types ──────────────────────────────────────────────────────────

export type IncidentCategory =
  | 'phishing'
  | 'financial_fraud'
  | 'malware'
  | 'data_breach'
  | 'ransomware'
  | 'social_engineering'
  | 'unauthorized_access'
  | 'ddos'
  | 'insider_threat'
  | 'other';

export type IncidentSeverity = 'critical' | 'high' | 'medium' | 'low';

export type IncidentStatus =
  | 'submitted'
  | 'under_review'
  | 'analysing'
  | 'analyst_reviewed'
  | 'resolved'
  | 'closed'
  | 'false_positive';

export type IncidentPriority = 'critical' | 'high' | 'medium' | 'low';

export interface EvidenceMetadata {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedAt: string;
  /** In demo mode this is never transmitted anywhere */
  demoOnly: boolean;
}

export interface Incident {
  id: string;
  reportNumber: string;
  title: string;
  description: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  status: IncidentStatus;
  priority: IncidentPriority;
  reportedBy: string; // user id
  reporterName?: string;
  reportedAt: string;
  updatedAt: string;
  incidentDate?: string;
  suspiciousUrl?: string;
  suspiciousSender?: string;
  affectedSystems?: string;
  evidence: EvidenceMetadata[];
  analystId?: string;
  assignedToId?: string;
  assignedToName?: string;
  assignedToEmail?: string;
  analystNotes?: string;
  resolutionNotes?: string;
  resolutionCategory?: string;
  resolutionSummary?: string;
  actionsTaken?: string;
  resolvedAt?: string;
  resolvedByName?: string;
  falsePositiveReason?: string;
  tags: string[];
}

export interface CreateIncidentPayload {
  title: string;
  description: string;
  category: IncidentCategory;
  incidentDate?: string;
  suspiciousUrl?: string;
  suspiciousSender?: string;
  evidenceFiles?: File[];
  consentGiven: boolean;
}

// ─── Analysis Types ──────────────────────────────────────────────────────────

export type AnalysisStatus =
  | 'pending'
  | 'processing'
  | 'complete'
  | 'insufficient_evidence'
  | 'error';

export interface RecommendedAction {
  id: string;
  order: number;
  action: string;
  detail: string;
  urgency: 'immediate' | 'soon' | 'when_possible';
  completed?: boolean;
}

export interface SuspiciousIndicator {
  type: 'url' | 'email' | 'ip' | 'hash' | 'keyword' | 'pattern';
  value: string;
  note: string;
}

export interface IncidentAnalysis {
  id: string;
  incidentId: string;
  status: AnalysisStatus;
  predictedCategory: IncidentCategory;
  predictedSeverity: IncidentSeverity;
  /** Only present when status=complete and evidence is sufficient */
  confidenceScore?: number;
  plainLanguageExplanation: string;
  recommendedActions: RecommendedAction[];
  suspiciousIndicators: SuspiciousIndicator[];
  limitations: string[];
  analystReviewStatus: 'pending' | 'in_progress' | 'reviewed';
  analystComment?: string;
  generatedAt: string;
  threatCategoryTitle?: string;
  followUpQuestions?: string[];
  isRuleBasedFallback?: boolean;
  safeGuidanceNotice?: string;
  modelVersion?: string;
  /** Clearly marks demo-generated results */
  isDemoData: boolean;
}

// ─── Activity & Dashboard Types ──────────────────────────────────────────────

export type ActivityEventType =
  | 'incident_created'
  | 'incident_updated'
  | 'analysis_complete'
  | 'analyst_assigned'
  | 'status_changed'
  | 'note_added'
  | 'evidence_attached';

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  incidentId: string;
  reportNumber: string;
  title: string;
  description: string;
  performedBy: string;
  performedAt: string;
  metadata?: Record<string, string>;
}

export interface DashboardSummary {
  totalReports: number;
  openIncidents: number;
  resolvedReports: number;
  highPriorityReports: number;
  unassignedReports?: number;
  criticalHighCount?: number;
  assignedToMe?: number;
  pendingInvestigations?: number;
  severityDistribution?: Array<{ severity: string; count: number }>;
  categoryDistribution: Array<{ category: IncidentCategory; count: number }>;
  statusBreakdown: Array<{ status: IncidentStatus; count: number }>;
  recentIncidents: Incident[];
  recentActivity: ActivityEvent[];
}

// ─── Pagination & Filters ────────────────────────────────────────────────────

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface IncidentFilters {
  search?: string;
  category?: IncidentCategory | '';
  severity?: IncidentSeverity | '';
  status?: IncidentStatus | '';
  reportedBy?: string;
  assignedToMe?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: keyof Incident;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

// ─── API Layer Types ─────────────────────────────────────────────────────────

export interface ApiError {
  message: string;
  code?: string;
  field?: string;
}

export interface ApiResult<T> {
  data?: T;
  error?: ApiError;
  ok: boolean;
}
