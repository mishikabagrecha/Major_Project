import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Search,
  UserPlus,
  KeyRound,
  Edit2,
  CheckCircle,
  AlertTriangle,
  ShieldOff,
  ShieldCheck,
} from 'lucide-react';
import { Button, LoadingScreen, Alert, EmptyState, Modal, FormField } from '@/components/ui';
import { adminApi } from '@/services/apiClient';
import { useToastStore } from '@/store/toastStore';
import { formatDateTime } from '@/lib/utils';

export default function AdminUsersPage() {
  const { addToast } = useToastStore();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Modals
  const [showCreate, setShowCreate] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [resetUser, setResetUser] = useState<any | null>(null);

  // Form fields
  const [formEmail, setFormEmail] = useState('');
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState('student');
  const [formDept, setFormDept] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const res = await adminApi.listUsers({
      search,
      role: roleFilter || undefined,
      is_active: statusFilter || undefined,
      page: 1,
      page_size: 50,
    });
    if (res.ok && res.data) {
      setUsers(res.data.items || []);
    } else {
      setError(res.error?.message || 'Failed to load users');
    }
    setLoading(false);
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    const res = await adminApi.createUser({
      email: formEmail.trim(),
      full_name: formName.trim(),
      role: formRole,
      department: formDept.trim() || undefined,
      password: formPassword,
    });
    setSubmitting(false);
    if (res.ok) {
      setShowCreate(false);
      setFormEmail('');
      setFormName('');
      setFormDept('');
      setFormPassword('');
      setMessage('User account created successfully.');
      addToast({ title: 'User Created', description: `${formEmail.trim()} added.`, variant: 'success' });
      fetchUsers();
    } else {
      setError(res.error?.message || 'Failed to create user');
    }
  }

  async function handleUpdateUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setSubmitting(true);
    setError('');
    setMessage('');
    const res = await adminApi.updateUser(editingUser.id, {
      full_name: formName.trim(),
      role: formRole,
      department: formDept.trim(),
    });
    setSubmitting(false);
    if (res.ok) {
      setEditingUser(null);
      setMessage('User account updated.');
      addToast({ title: 'User Updated', description: `${editingUser.email} updated.`, variant: 'success' });
      fetchUsers();
    } else {
      setError(res.error?.message || 'Failed to update user');
    }
  }

  async function handleToggleActive(u: any) {
    setError('');
    setMessage('');
    const res = await adminApi.updateUser(u.id, { is_active: !u.is_active });
    if (res.ok) {
      setMessage(`Account ${!u.is_active ? 'activated' : 'deactivated'} for ${u.email}.`);
      fetchUsers();
    } else {
      setError(res.error?.message || 'Failed to toggle account status');
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetUser) return;
    setSubmitting(true);
    setError('');
    setMessage('');
    const res = await adminApi.resetPassword(resetUser.id, newPassword);
    setSubmitting(false);
    if (res.ok) {
      setResetUser(null);
      setNewPassword('');
      setMessage(`Password reset completed for ${resetUser.email}.`);
      addToast({ title: 'Password Reset', description: `Credentials updated for ${resetUser.email}.`, variant: 'success' });
    } else {
      setError(res.error?.message || 'Failed to reset password');
    }
  }

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">Manage registered accounts, role assignments, account status, and password resets.</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setFormEmail('');
            setFormName('');
            setFormRole('student');
            setFormDept('');
            setFormPassword('');
            setShowCreate(true);
          }}
        >
          <UserPlus size={14} /> Create User
        </Button>
      </div>

      {message && <Alert variant="success" icon={<CheckCircle size={15} />}>{message}</Alert>}
      {error && <Alert variant="danger" icon={<AlertTriangle size={15} />}>{error}</Alert>}

      {/* Filter Bar */}
      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="search"
            className="form-input"
            style={{ paddingLeft: '2.25rem' }}
            placeholder="Search by name, email, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="form-select" style={{ width: 'auto' }} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="analyst">Analyst</option>
          <option value="student">Student</option>
          <option value="staff">Staff</option>
          <option value="user">User</option>
        </select>
        <select className="form-select" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <LoadingScreen text="Loading users..." />
        ) : users.length === 0 ? (
          <EmptyState icon={<Users size={28} />} title="No users found" description="Try adjusting your search or filter criteria." />
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u.full_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{u.email}</div>
                    </td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-danger' : u.role === 'analyst' ? 'badge-info' : 'badge-neutral'}`} style={{ textTransform: 'uppercase' }}>
                        {u.role}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{u.department || '—'}</td>
                    <td>
                      <span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDateTime(u.created_at)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.375rem' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setEditingUser(u);
                            setFormName(u.full_name);
                            setFormRole(u.role);
                            setFormDept(u.department || '');
                          }}
                          title="Edit User"
                        >
                          <Edit2 size={12} /> Edit
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setResetUser(u);
                            setNewPassword('');
                          }}
                          title="Reset Password"
                        >
                          <KeyRound size={12} /> Reset PW
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleToggleActive(u)}
                          title={u.is_active ? 'Deactivate Account' : 'Activate Account'}
                        >
                          {u.is_active ? <ShieldOff size={12} /> : <ShieldCheck size={12} />}
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create New User"
        maxWidth={460}
      >
        <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          <FormField label="Full Name" required>
            <input className="form-input" required value={formName} onChange={(e) => setFormName(e.target.value)} />
          </FormField>
          <FormField label="Email" required>
            <input type="email" className="form-input" required value={formEmail} onChange={(e) => setFormEmail(e.target.value)} />
          </FormField>
          <FormField label="Role" required>
            <select className="form-select" value={formRole} onChange={(e) => setFormRole(e.target.value)}>
              <option value="student">Student</option>
              <option value="staff">Staff</option>
              <option value="user">User</option>
              <option value="analyst">Analyst</option>
              <option value="admin">Admin</option>
            </select>
          </FormField>
          <FormField label="Department">
            <input className="form-input" value={formDept} onChange={(e) => setFormDept(e.target.value)} />
          </FormField>
          <FormField label="Initial Password" required helper="Minimum 8 characters">
            <input type="password" className="form-input" required minLength={8} value={formPassword} onChange={(e) => setFormPassword(e.target.value)} />
          </FormField>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm" loading={submitting}>Create User</Button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        open={!!editingUser}
        onClose={() => setEditingUser(null)}
        title={`Edit User — ${editingUser?.email || ''}`}
        maxWidth={440}
      >
        <form onSubmit={handleUpdateUser} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          <FormField label="Full Name" required>
            <input className="form-input" required value={formName} onChange={(e) => setFormName(e.target.value)} />
          </FormField>
          <FormField label="Role" required>
            <select className="form-select" value={formRole} onChange={(e) => setFormRole(e.target.value)}>
              <option value="student">Student</option>
              <option value="staff">Staff</option>
              <option value="user">User</option>
              <option value="analyst">Analyst</option>
              <option value="admin">Admin</option>
            </select>
          </FormField>
          <FormField label="Department">
            <input className="form-input" value={formDept} onChange={(e) => setFormDept(e.target.value)} />
          </FormField>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <Button type="button" variant="secondary" size="sm" onClick={() => setEditingUser(null)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm" loading={submitting}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={!!resetUser}
        onClose={() => setResetUser(null)}
        title={`Reset Password — ${resetUser?.email || ''}`}
        maxWidth={420}
      >
        <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          <FormField label="New Password" required helper="Minimum 8 characters">
            <input type="password" className="form-input" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </FormField>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <Button type="button" variant="secondary" size="sm" onClick={() => setResetUser(null)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm" loading={submitting}>Confirm Reset</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
