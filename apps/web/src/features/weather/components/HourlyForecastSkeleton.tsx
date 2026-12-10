import { Skeleton, SkeletonRegion } from '@/shared/ui/skeleton';

const SKELETON_COLUMNS = 14;

/** Imita la franja: hora, ícono y una curva de puntos. */
export function HourlyForecastSkeleton() {
  return (
    <SkeletonRegion label="Cargando previsión por hora...">
      <div className="forecast-wrap" aria-hidden="true">
        <div className="forecast-scroller">
          <div className="flex">
            {Array.from({ length: SKELETON_COLUMNS }, (_, i) => (
              <div key={i} className="forecast-column" style={{ width: 68 }}>
                <Skeleton className="h-3 w-9" />
                <Skeleton className="h-7 w-7 rounded-full" />
                <span className="forecast-sun-label" />
                <Skeleton className="h-4 w-8" style={{ marginTop: 20 + (i % 5) * 8 }} />
                <Skeleton className="mb-8 mt-1 h-2.5 w-2.5 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonRegion>
  );
}
