import type { CSSProperties, ReactNode } from 'react';

interface SkeletonProps {
  className?: string;
  style?: CSSProperties;
}

/** Bloque base con efecto shimmer (ver `.skeleton` en index.css). */
export function Skeleton({ className = '', style }: SkeletonProps) {
  return <div className={`skeleton ${className}`} style={style} aria-hidden="true" />;
}

/** Región de carga accesible: anuncia el estado a lectores de pantalla y oculta el detalle visual. */
export function SkeletonRegion({
  label = 'Cargando...',
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Imita una stat-card: título, valor grande y tendencia. */
export function StatCardSkeleton() {
  return (
    <div className="stat-card" aria-hidden="true">
      <div className="stat-card-header">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-6 w-14 rounded-full" />
      </div>
      <Skeleton className="mt-1 h-9 w-28" />
      <Skeleton className="mt-3 h-3 w-32" />
    </div>
  );
}

const Y_TICKS = 5;

/** Imita una gráfica de líneas: eje Y, área de trazado y eje X. Alto por defecto = CHART_HEIGHT (300). */
export function ChartSkeleton({ height = 300 }: { height?: number }) {
  return (
    <div style={{ display: 'flex', width: '100%', height }} aria-hidden="true">
      <div className="flex flex-col justify-between py-5 pr-3" style={{ width: 64 }}>
        {Array.from({ length: Y_TICKS }, (_, i) => (
          <Skeleton key={i} className="h-3 w-10" />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 pt-5">
        <Skeleton className="flex-1" />
        <div className="flex justify-between">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-3 w-10" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Tarjeta con título y N filas etiqueta/valor (p. ej. las cards de Estado del Dispositivo). */
export function MetricCardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="metric-card" aria-hidden="true">
      <Skeleton className="mb-4 h-5 w-32" />
      <div className="space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center justify-between">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
