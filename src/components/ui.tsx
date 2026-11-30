import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useThemeStore } from '@/store/themeStore';

// ─── Button ───────────────────────────────────────────────────────────────────
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
  as?: 'button' | 'a';
  href?: string;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  children,
  className,
  disabled,
  ...props
}: ButtonProps) {
  const cls = cn(
    'btn',
    `btn-${variant}`,
    size === 'sm' && 'btn-sm',
    size === 'lg' && 'btn-lg',
    size === 'icon' && 'btn-icon',
    className
  );

  return (
    <button className={cls} disabled={disabled || loading} {...props}>
      {loading && <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />}
      {children}
    </button>
  );
}

// ─── Badge ────────────────────────────────────────────────────────────────────
interface BadgeProps {
  variant?: 'critical' | 'high' | 'medium' | 'low' | 'info' | 'neutral' | 'success' | 'warning' | 'danger';
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}

export function Badge({ variant = 'neutral', children, className, dot }: BadgeProps) {
  const normalizedVariant = variant === 'warning' ? 'medium' : variant === 'danger' ? 'critical' : variant;
  return (
    <span className={cn('badge', `badge-${normalizedVariant}`, className)}>
      {dot && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            backgroundColor: 'currentColor',
            display: 'inline-block',
          }}
        />
      )}
      {children}
    </span>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────
interface CardProps {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export function Card({ children, className, onClick, style }: CardProps) {
  return (
    <div
      className={cn('card', onClick && 'cursor-pointer', className)}
      onClick={onClick}
      style={style}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {children}
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return <div className={cn('spinner', size === 'lg' && 'spinner-lg')} />;
}

// ─── Alert ────────────────────────────────────────────────────────────────────
interface AlertProps {
  variant?: 'info' | 'warning' | 'danger' | 'success';
  children: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
  style?: React.CSSProperties;
}

export function Alert({ variant = 'info', children, className, icon, style }: AlertProps) {
  return (
    <div className={cn('alert', `alert-${variant}`, className)} style={style}>
      {icon && <span style={{ flexShrink: 0, marginTop: 1 }}>{icon}</span>}
      <div style={{ flex: 1 }}>{children}</div>
    </div>
  );
}

// ─── Demo Banner ──────────────────────────────────────────────────────────────
export function DemoBanner({ text = 'Academic Prototype — Operating in demonstration simulation mode' }: { text?: string }) {
  return (
    <div className="demo-banner">
      <span style={{ fontSize: '0.875rem' }}>ℹ</span>
      <span>{text}</span>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────
interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-state-icon">{icon}</div>}
      <div className="empty-state-title">{title}</div>
      {description && <p style={{ marginTop: '0.375rem', fontSize: '0.8125rem' }}>{description}</p>}
      {action && <div style={{ marginTop: '1rem' }}>{action}</div>}
    </div>
  );
}

// ─── Loading Screen ────────────────────────────────────────────────────────────
export function LoadingScreen({ text = 'Loading…' }: { text?: string }) {
  return (
    <div className="loading-screen">
      <Spinner size="lg" />
      <span>{text}</span>
    </div>
  );
}

// ─── Avatar ────────────────────────────────────────────────────────────────────
export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = (name || 'User')
    .split(' ')
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={cn('avatar', `avatar-${size}`)}>
      {initials}
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  iconBg?: string;
  accentColor?: string;
  delta?: string;
  deltaPositive?: boolean;
}

export function StatCard({ label, value, icon, delta, deltaPositive }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-icon">
        {icon}
      </div>
      <div className="stat-body">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {delta && (
          <div className="stat-delta" style={{ color: deltaPositive ? 'var(--color-success)' : 'var(--color-critical)' }}>
            {deltaPositive ? '↑' : '↓'} {delta}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Section Header ────────────────────────────────────────────────────────────
interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
  return (
    <div className="card-header">
      <div>
        <div className="card-title">{title}</div>
        {subtitle && <div className="card-subtitle">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

// ─── Pagination ────────────────────────────────────────────────────────────────
interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="pagination">
      <button className="page-btn" disabled={page === 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">‹</button>
      {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
        const p = i + 1;
        return (
          <button
            key={p}
            className={cn('page-btn', page === p && 'active')}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        );
      })}
      <button className="page-btn" disabled={page === totalPages} onClick={() => onPageChange(page + 1)} aria-label="Next page">›</button>
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}

export function Modal({ open, onClose, title, children, footer, maxWidth = '500px' }: ModalProps) {
  if (!open) return null;

  return (
    <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" style={{ maxWidth }}>
        <div className="modal-header">
          <h3 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>{title}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// ─── Severity Badge ────────────────────────────────────────────────────────────
export function SeverityBadge({ severity }: { severity: string }) {
  const sev = (severity || 'low').toLowerCase();
  const variant =
    sev === 'critical' ? 'critical' :
    sev === 'high' ? 'high' :
    sev === 'medium' ? 'medium' :
    sev === 'low' ? 'low' : 'neutral';

  return (
    <Badge variant={variant as never} dot>
      {sev.charAt(0).toUpperCase() + sev.slice(1)}
    </Badge>
  );
}

// ─── Status Badge ──────────────────────────────────────────────────────────────
export function StatusBadge({ status }: { status: string }) {
  const st = (status || 'submitted').toLowerCase();
  const variant =
    st === 'resolved' || st === 'closed' ? 'success' :
    st === 'analyst_reviewed' ? 'info' :
    st === 'analysing' || st === 'analyzed' ? 'medium' :
    st === 'under_review' ? 'medium' :
    'neutral';

  const labels: Record<string, string> = {
    submitted: 'Submitted',
    new: 'New',
    under_review: 'Under Review',
    analysing: 'Analyzing',
    analyzed: 'Analyzed',
    analyst_reviewed: 'Reviewed',
    resolved: 'Resolved',
    closed: 'Closed',
  };

  return (
    <Badge variant={variant as never} dot>
      {labels[st] ?? st.charAt(0).toUpperCase() + st.slice(1)}
    </Badge>
  );
}

// ─── Category Badge ────────────────────────────────────────────────────────────
export function CategoryBadge({ category }: { category: string }) {
  const cat = (category || 'other').toLowerCase();
  const labels: Record<string, string> = {
    phishing: 'Phishing',
    malware: 'Malware',
    data_breach: 'Data Breach',
    ransomware: 'Ransomware',
    financial_fraud: 'Financial Fraud',
    social_engineering: 'Social Engineering',
    unauthorized_access: 'Unauthorized Access',
    ddos: 'DDoS',
    insider_threat: 'Insider Threat',
    other: 'Other',
  };
  return <Badge variant="neutral">{labels[cat] ?? cat}</Badge>;
}

// ─── Theme Toggle Button ──────────────────────────────────────────────────────
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useThemeStore();
  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      className={cn('btn btn-ghost btn-icon', className)}
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      id="theme-toggle-btn"
      type="button"
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
