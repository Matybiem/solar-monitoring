import type { ReactNode } from 'react';

export function AnalysisCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="analysis-card">
      <h3 className="analysis-card-title">{title}</h3>
      {subtitle ? <p className="analysis-card-subtitle">{subtitle}</p> : <div className="mb-3" />}
      {children}
    </section>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-neutral-500">{children}</p>;
}

export function KpiCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="metric-card">
      <p className="kpi-label">{label}</p>
      <p className="kpi-value">{value}</p>
      {hint && <p className="kpi-hint">{hint}</p>}
    </div>
  );
}

/** Tooltip común de las gráficas por hora: título + filas etiqueta/valor. */
export function TooltipBox({ title, rows }: { title: string; rows: Array<[string, string]> }) {
  return (
    <div className="rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs shadow-2">
      <p className="mb-1 font-semibold text-neutral-900">{title}</p>
      {rows.map(([label, value]) => (
        <p key={label} className="flex justify-between gap-4 text-neutral-600">
          <span>{label}</span>
          <span className="font-medium text-neutral-900">{value}</span>
        </p>
      ))}
    </div>
  );
}

export const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;
