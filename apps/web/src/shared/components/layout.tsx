import { Children, ReactNode } from 'react';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="page-stack">
      {Children.map(children, (child) => (
        <div key={child && (child as any).key} className="content-panel">
          {child}
        </div>
      ))}
    </div>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <>
      <h1 className="page-title">{title}</h1>
      {subtitle && <p className="page-subtitle">{subtitle}</p>}
    </>
  );
}

export function StatCard({ title, value, unit, trend, status, onClick, selected, tarjetaTren }: { title: string; value: string | number; unit?: string; trend?: string; status?: 'good' | 'warning' | 'danger' | 'neutral'; onClick?: () => void; selected?: boolean; tarjetaTren?: boolean }) {
  const statusColors = {
    good: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-rose-100 text-rose-700',
    neutral: 'bg-neutral-100 text-neutral-700'
  };

  const className = `stat-card${selected ? ' stat-card-selected' : ''}${onClick ? ' stat-card-clickable' : ''}`;

  const content = (
    <>
      <div className="stat-card-header">
        <div>
          <p className="stat-card-title">{title}</p>
        </div>
        <span className={`stat-card-badge ${statusColors[status || 'neutral']}`}>
          {status}
        </span>
      </div>
      <div className="stat-card-value">
        <span className="stat-card-main-value">{value}</span>
        {unit && <span className="stat-card-unit">{unit}</span>}
      </div>
      {trend && (
        <p className={`stat-card-trend ${trend.startsWith('-') ? 'text-emerald-600' : 'text-rose-600'}`}>
          {trend}
        </p>
      )}
    </>
  );

  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} aria-pressed={selected} data-tarjeta-tren={tarjetaTren || undefined}>
        {content}
      </button>
    );
  }

  return <div className={className} data-tarjeta-tren={tarjetaTren || undefined}>{content}</div>;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <span className="text-2xl">📭</span>
      </div>
      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-description">{description}</p>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
