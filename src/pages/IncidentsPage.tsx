import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, FileText, RefreshCw, Plus, X } from 'lucide-react';
import {
  Card,
  Button,
  LoadingScreen,
  EmptyState,
  SeverityBadge,
  StatusBadge,
  CategoryBadge,
  Pagination,
} from '@/components/ui';
import { incidentApi } from '@/services/apiClient';
import { useAuthStore } from '@/store/authStore';
import { timeAgo } from '@/lib/utils';
import type { Incident, IncidentFilters, IncidentCategory, IncidentSeverity, IncidentStatus } from '@/types';

export default function IncidentsPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState<IncidentFilters>({
    search: '',
    category: '',
    severity: '',
    status: '',
    page: 1,
    pageSize: 10,
    sortBy: 'reportedAt',
    sortOrder: 'desc',
  });

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    const result = await incidentApi.list(filters, user?.id, user?.role);
    if (result.ok && result.data) {
      setIncidents(result.data.data);
      setTotalPages(result.data.meta.totalPages);
      setTotal(result.data.meta.total);
    }
    setLoading(false);
  }, [filters, user]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  function updateFilter(key: keyof IncidentFilters, value: string | number) {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  }

  function resetFilters() {
    setFilters({
      search: '',
      category: '',
      severity: '',
      status: '',
      page: 1,
      pageSize: 10,
      sortBy: 'reportedAt',
      sortOrder: 'desc',
    });
  }

  const hasActiveFilters = Boolean(filters.search || filters.category || filters.severity || filters.status);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Incident Repository
          </h1>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.125rem' }}>
            {total > 0 ? `${total} security case${total !== 1 ? 's' : ''} logged in vault` : 'Track and review submitted security incidents'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={fetchIncidents}
            title="Refresh incident list"
            id="refresh-incidents-btn"
          >
            <RefreshCw size={13} /> Refresh
          </button>
          <Button size="sm" onClick={() => navigate('/incidents/report')} id="new-incident-btn">
            <Plus size={14} /> Report Incident
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="card" style={{ padding: '0.875rem', display: 'flex', flexWrap: 'wrap', gap: '0.625rem', alignItems: 'center' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="search"
            className="form-input"
            style={{ paddingLeft: '2.25rem', fontSize: '0.8125rem' }}
            placeholder="Search report number, title, or keywords…"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            id="incidents-search"
          />
        </div>

        {/* Category */}
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: '130px', fontSize: '0.8125rem' }}
          value={filters.category}
          onChange={(e) => updateFilter('category', e.target.value as IncidentCategory | '')}
          id="filter-category"
        >
          <option value="">All Categories</option>
          {['phishing', 'financial_fraud', 'malware', 'unauthorized_access', 'ransomware', 'data_breach', 'other'].map((c) => (
            <option key={c} value={c}>{c.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</option>
          ))}
        </select>

        {/* Severity */}
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: '120px', fontSize: '0.8125rem' }}
          value={filters.severity}
          onChange={(e) => updateFilter('severity', e.target.value as IncidentSeverity | '')}
          id="filter-severity"
        >
          <option value="">All Severities</option>
          {['critical', 'high', 'medium', 'low'].map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>

        {/* Status */}
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: '120px', fontSize: '0.8125rem' }}
          value={filters.status}
          onChange={(e) => updateFilter('status', e.target.value as IncidentStatus | '')}
          id="filter-status"
        >
          <option value="">All Statuses</option>
          {['new', 'submitted', 'under_review', 'analyzed', 'analyst_reviewed', 'resolved', 'closed'].map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</option>
          ))}
        </select>

        {/* Sort */}
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: '140px', fontSize: '0.8125rem' }}
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(':') as [keyof Incident, 'asc' | 'desc'];
            setFilters((prev) => ({ ...prev, sortBy, sortOrder, page: 1 }));
          }}
          id="filter-sort"
        >
          <option value="reportedAt:desc">Newest Reported</option>
          <option value="reportedAt:asc">Oldest Reported</option>
          <option value="severity:desc">Severity (High → Low)</option>
          <option value="title:asc">Title (A → Z)</option>
        </select>

        {hasActiveFilters && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={resetFilters}
            style={{ fontSize: '0.75rem', gap: '0.25rem' }}
          >
            <X size={12} /> Clear Filters
          </button>
        )}
      </div>

      {/* Table Container */}
      <div className="table-container">
        {loading ? (
          <LoadingScreen text="Querying incident repository…" />
        ) : incidents.length === 0 ? (
          <EmptyState
            icon={<FileText size={24} />}
            title="No matching incidents found"
            description={hasActiveFilters ? 'No reports match your selected query and filter constraints.' : 'You have not reported any security incidents yet.'}
            action={
              hasActiveFilters ? (
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Clear All Filters
                </Button>
              ) : (
                <Button size="sm" onClick={() => navigate('/incidents/report')}>
                  Report New Incident
                </Button>
              )
            }
          />
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '130px' }}>Case Reference</th>
                  <th>Incident Description</th>
                  <th style={{ width: '150px' }}>Category</th>
                  <th style={{ width: '110px' }}>Severity</th>
                  <th style={{ width: '120px' }}>Status</th>
                  <th style={{ width: '130px' }}>Reported</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => navigate(`/incidents/${inc.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-accent)' }}>
                      {inc.reportNumber}
                    </td>
                    <td style={{ maxWidth: '380px' }}>
                      <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {inc.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '0.1rem' }}>
                        {inc.description}
                      </div>
                    </td>
                    <td>
                      <CategoryBadge category={inc.category} />
                    </td>
                    <td>
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td>
                      <StatusBadge status={inc.status} />
                    </td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {timeAgo(inc.reportedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            <div style={{ padding: '0.75rem 1rem', borderTop: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Showing Page {filters.page} of {totalPages} ({total} total)
              </span>
              <Pagination
                page={filters.page ?? 1}
                totalPages={totalPages}
                onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
