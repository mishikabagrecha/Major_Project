import { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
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
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/services/apiClient';
import { Avatar, ThemeToggle } from '@/components/ui';
import { cn } from '@/lib/utils';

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

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const isAnalyst = user?.role === 'analyst' || user?.role === 'admin';
  const navItems = isAnalyst ? analystNavItems : userNavItems;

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

      <aside className={cn('sidebar', open && 'open')} role="navigation" aria-label="Main navigation">
        {/* Logo / Brand */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Shield size={16} strokeWidth={2.2} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="sidebar-logo-text">CyberShield</span>
            <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', lineHeight: 1 }}>SOC Copilot</span>
          </div>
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
        <div style={{ padding: '0.75rem 1.25rem 0.25rem' }}>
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
              >
                <item.icon size={16} className="nav-item-icon" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Footer Identity */}
        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', padding: '0.25rem' }}>
            <Avatar name={user?.name ?? 'User'} size="sm" />
            <div style={{ flex: 1, minWidth: 0 }}>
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
};

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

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
        <button className="btn btn-ghost btn-icon" aria-label="Notifications" title="Notifications" id="notifications-btn">
          <Bell size={16} />
        </button>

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
