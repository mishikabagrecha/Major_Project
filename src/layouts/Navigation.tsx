import { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Home,
  ShieldCheck,
  AlertCircle,
  FileText,
  Bot,
  Lightbulb,
  Settings,
  Shield,
  LogOut,
  Bell,
  Menu,
  X,
  Activity,
  FileWarning,
  ChevronDown,
  LayoutDashboard,
  Users,
  UserCheck,
  ScrollText,
  Sliders,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authApi, dashboardApi } from '@/services/apiClient';
import { Avatar, ThemeToggle } from '@/components/ui';
import { cn, timeAgo } from '@/lib/utils';

interface NavItemDef {
  to: string;
  icon: LucideIcon;
  label: string;
  exact?: boolean;
}

const userNavItems: NavItemDef[] = [
  { to: '/dashboard', icon: Home, label: 'Home', exact: true },
  { to: '/check', icon: ShieldCheck, label: 'Check a Suspicious Link or Message' },
  { to: '/incidents/report', icon: AlertCircle, label: 'Report a Problem' },
  { to: '/incidents', icon: FileText, label: 'My Reports' },
  { to: '/copilot', icon: Bot, label: 'AI Security Assistant' },
  { to: '/tips', icon: Lightbulb, label: 'Security Tips' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const analystNavItems: NavItemDef[] = [
  { to: '/analyst', icon: Activity, label: 'Analyst Console', exact: true },
  { to: '/analyst/incidents', icon: FileWarning, label: 'Triage Queue' },
  { to: '/dashboard', icon: Home, label: 'Home', exact: true },
  { to: '/copilot', icon: Bot, label: 'AI Security Assistant' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const adminNavItems: NavItemDef[] = [
  { to: '/admin', icon: LayoutDashboard, label: 'Admin Overview', exact: true },
  { to: '/admin/users', icon: Users, label: 'User Management' },
  { to: '/admin/analysts', icon: UserCheck, label: 'Analyst Management' },
  { to: '/admin/incidents', icon: FileWarning, label: 'Incident Management' },
  { to: '/admin/audit-logs', icon: ScrollText, label: 'Audit Logs' },
  { to: '/admin/settings', icon: Sliders, label: 'System Settings' },
  { to: '/analyst', icon: Activity, label: 'Analyst Console', exact: true },
  { to: '/copilot', icon: Bot, label: 'AI Security Assistant' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({ open, onClose, collapsed = false, onToggleCollapse }: SidebarProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const isAnalyst = user?.role === 'analyst' || user?.role === 'admin';
  const navItems = user?.role === 'admin' ? adminNavItems : user?.role === 'analyst' ? analystNavItems : userNavItems;

  async function handleLogout() {
    await authApi.logout();
    navigate('/login');
  }

  return (
    <>
      <div
        className={cn('sidebar-overlay', open && 'visible')}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={cn('sidebar', open && 'open', collapsed && 'collapsed')} role="navigation" aria-label="Main navigation">
        {/* Logo / Brand */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Shield size={16} strokeWidth={2.2} />
          </div>
          <div className="sidebar-logo-text" style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="sidebar-logo-text">CyberShield</span>
            <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', lineHeight: 1 }}>SOC Copilot</span>
          </div>
          {onToggleCollapse && (
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              style={{ marginLeft: 'auto' }}
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            </button>
          )}
          <button
            className="btn btn-ghost btn-icon"
            style={{ marginLeft: 'auto', display: 'none' }}
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        {/* Role badge */}
        <div className="sidebar-role-badge" style={{ padding: '0.75rem 1.25rem 0.25rem' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.375rem',
            padding: '0.2rem 0.5rem',
            background: 'var(--bg-hover)',
            borderRadius: 'var(--radius-xs)',
            border: '1px solid var(--border-default)',
            fontSize: '0.6875rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '0.04em'
          }}>
            <span style={{
              width: 5,
              height: 5,
              borderRadius: '50%',
              backgroundColor: isAnalyst ? 'var(--color-critical)' : 'var(--color-accent)'
            }} />
            {user?.role ?? 'User'} Workspace
          </div>
        </div>

        {/* Navigation items */}
        <nav className="sidebar-nav">
          <div className="sidebar-section">
            <div className="sidebar-section-label">Navigation</div>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                className={({ isActive }) => cn('nav-item', isActive && 'active')}
                onClick={onClose}
                title={collapsed ? item.label : undefined}
              >
                <item.icon size={16} className="nav-item-icon" />
                <span className="nav-item-label">{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Footer Identity */}
        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', padding: '0.25rem' }}>
            <Avatar name={user?.name ?? 'User'} size="sm" />
            <div className="sidebar-user-meta" style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name}
              </div>
              <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.email}
              </div>
            </div>
            <button
              className="btn btn-ghost btn-icon"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

// ─── Top Bar ──────────────────────────────────────────────────────────────────
interface TopBarProps {
  onMenuClick: () => void;
}

const breadcrumbMap: Record<string, string> = {
  dashboard: 'Home',
  check: 'Check a Link or Message',
  incidents: 'My Reports',
  report: 'Report a Problem',
  copilot: 'AI Security Assistant',
  tips: 'Security Tips',
  settings: 'Settings',
  analyst: 'Analyst Console',
  admin: 'Admin Portal',
  users: 'User Management',
  analysts: 'Analyst Management',
  'audit-logs': 'Audit Logs',
};

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    dashboardApi.getSummary(user?.id, user?.role).then((res) => {
      if (res.ok && res.data?.recentActivity) {
        setNotifications(res.data.recentActivity.slice(0, 6));
      }
    });
  }, [user?.id, user?.role]);

  const segments = location.pathname.split('/').filter(Boolean);
  const crumbs = segments.map((s) => breadcrumbMap[s] ?? decodeURIComponent(s));

  async function handleLogout() {
    await authApi.logout();
    navigate('/login');
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="btn btn-ghost btn-icon"
          onClick={onMenuClick}
          aria-label="Toggle menu"
          id="mobile-menu-toggle"
        >
          <Menu size={18} />
        </button>

        {/* Breadcrumb path */}
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <span>Console</span>
          {crumbs.map((c, i) => (
            <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="breadcrumb-sep">/</span>
              <span className={i === crumbs.length - 1 ? 'breadcrumb-current' : ''}>{c}</span>
            </span>
          ))}
        </nav>
      </div>

      <div className="topbar-right">
        {/* Theme toggle */}
        <ThemeToggle />

        {/* Notification indicator */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label="Notifications"
            title="Recent Activity & Notifications"
            id="notifications-btn"
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowUserMenu(false);
            }}
            style={{ position: 'relative' }}
          >
            <Bell size={16} />
            {notifications.length > 0 && (
              <span style={{
                position: 'absolute',
                top: 6,
                right: 6,
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: 'var(--color-accent)',
              }} />
            )}
          </button>

          {showNotifications && (
            <div style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 0.375rem)',
              width: 320,
              background: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-lg)',
              zIndex: 120,
              overflow: 'hidden',
            }}>
              <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>Notifications</span>
                <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>{notifications.length} recent</span>
              </div>
              <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '1.25rem', fontSize: '0.8125rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                    No recent notifications.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <Link
                      key={n.id}
                      to={n.incidentId ? `/incidents/${n.incidentId}` : '/incidents'}
                      onClick={() => setShowNotifications(false)}
                      style={{
                        display: 'block',
                        padding: '0.625rem 1rem',
                        borderBottom: '1px solid var(--border-subtle)',
                        textDecoration: 'none',
                      }}
                    >
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-accent)', fontFamily: 'var(--font-mono)' }}>
                        {n.reportNumber}
                      </div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', marginTop: 2 }}>
                        {n.description}
                      </div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {timeAgo(n.performedAt)}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User menu */}
        <div style={{ position: 'relative' }}>
          <button
            className="btn btn-ghost"
            style={{ gap: '0.5rem', padding: '0.25rem 0.5rem' }}
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-label="User menu"
            aria-expanded={showUserMenu}
            id="user-menu-btn"
          >
            <Avatar name={user?.name ?? 'U'} size="sm" />
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name}
            </span>
            <ChevronDown size={13} style={{ color: 'var(--text-muted)' }} />
          </button>

          {showUserMenu && (
            <div style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 6px)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              padding: '0.375rem',
              minWidth: 190,
              boxShadow: 'var(--shadow-md)',
              zIndex: 50,
            }}>
              <div style={{ padding: '0.5rem 0.625rem', borderBottom: '1px solid var(--border-subtle)', marginBottom: '0.25rem' }}>
                <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user?.name}</div>
                <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>{user?.email}</div>
              </div>
              <button
                className="btn btn-ghost w-full"
                style={{ justifyContent: 'flex-start', fontSize: '0.8125rem', width: '100%' }}
                onClick={() => { setShowUserMenu(false); navigate('/settings'); }}
              >
                <Settings size={14} /> Settings & Theme
              </button>
              <button
                className="btn btn-ghost w-full"
                style={{ justifyContent: 'flex-start', fontSize: '0.8125rem', color: 'var(--color-critical-text)', width: '100%' }}
                onClick={handleLogout}
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
