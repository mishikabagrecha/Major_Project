import { useEffect, useState, useCallback } from 'react';
import { ScrollText, Search, AlertTriangle, Lock } from 'lucide-react';
import { LoadingScreen, Alert, EmptyState, Button } from '@/components/ui';
import { adminApi } from '@/services/apiClient';
import { formatDateTime } from '@/lib/utils';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await adminApi.listAuditLogs({
      search,
      entity_type: entityFilter || undefined,
      page,
      page_size: 25,
    });
    if (res.ok && res.data) {
      setLogs(res.data.items || []);
      setTotalPages(res.data.total_pages || 1);
    } else {
      setError(res.error?.message || 'Failed to load audit logs');
    }
    setLoading(false);
  }, [search, entityFilter, page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Audit Logs</h1>
          <p className="page-subtitle">Immutable security and administrative event trail across logins, role changes, assignments, and incident workflows.</p>
        </div>
        <span className="badge badge-neutral" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
          <Lock size={12} /> Read-Only Ledger
        </span>
      </div>

      {error && <Alert variant="danger" icon={<AlertTriangle size={15} />}>{error}</Alert>}

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="search"
            className="form-input"
            style={{ paddingLeft: '2.25rem' }}
            placeholder="Filter by action, entity type, or record ID..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="form-select" style={{ width: 'auto' }} value={entityFilter} onChange={(e) => { setEntityFilter(e.target.value); setPage(1); }}>
          <option value="">All Entities</option>
          <option value="user">User</option>
          <option value="incident">Incident</option>
          <option value="system_setting">System Setting</option>
          <option value="auth">Authentication</option>
        </select>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <LoadingScreen text="Loading audit logs..." />
        ) : logs.length === 0 ? (
          <EmptyState icon={<ScrollText size={28} />} title="No audit logs found" description="No audit events match your filter." />
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Record ID</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {formatDateTime(log.created_at)}
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '0.8125rem' }}>{log.actor_name}</div>
                      {log.actor_email && <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>{log.actor_email}</div>}
                    </td>
                    <td>
                      <span className="badge badge-info" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem' }}>
                        {log.action}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{log.entity_type}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{log.entity_id || '—'}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', color: 'var(--text-secondary)', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.details ? JSON.stringify(log.details) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem', alignItems: 'center' }}>
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
          <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
