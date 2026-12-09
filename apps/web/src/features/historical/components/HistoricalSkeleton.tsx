import { ChartSkeleton, MetricCardSkeleton, Skeleton, SkeletonRegion } from '@/shared/ui/skeleton';

function KpiSkeleton() {
  return (
    <div className="metric-card" aria-hidden="true">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-2 h-7 w-20" />
      <Skeleton className="mt-2 h-3 w-28" />
    </div>
  );
}

function ChartCardSkeleton({ height }: { height: number }) {
  return (
    <div className="analysis-card" aria-hidden="true">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="mb-4 mt-2 h-3 w-64 max-w-full" />
      <ChartSkeleton height={height} />
    </div>
  );
}

/** Imita la página: KPIs + masonry con tarjetas de alto distinto (igual que el contenido real). */
export function HistoricalSkeleton() {
  return (
    <SkeletonRegion label="Cargando análisis del día...">
      <div className="kpi-grid">
        {Array.from({ length: 5 }, (_, i) => (
          <KpiSkeleton key={i} />
        ))}
      </div>
      <div className="analysis-masonry">
        <ChartCardSkeleton height={240} />
        <div className="analysis-card" aria-hidden="true">
          <Skeleton className="h-5 w-52" />
          <div className="mt-4 flex items-center gap-4">
            <Skeleton className="h-36 w-36 shrink-0 rounded-full" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-3/5" />
            </div>
          </div>
        </div>
        <ChartCardSkeleton height={240} />
        <MetricCardSkeleton rows={6} />
        <ChartCardSkeleton height={200} />
        <MetricCardSkeleton rows={9} />
      </div>
    </SkeletonRegion>
  );
}
