import { PageHeader } from '@/shared/components/layout';
import { Skeleton } from '@/shared/ui/skeleton';
import { Cloud, Droplets, Sun, Thermometer, type LucideIcon } from 'lucide-react';
import { WEATHER_LOCATION } from './api/forecast';
import { HourlyForecastChart } from './components/HourlyForecastChart';
import { HourlyForecastSkeleton } from './components/HourlyForecastSkeleton';
import { useWeatherDay } from './hooks/useWeatherDay';
import { formatWallClock, type DaySummary } from './lib/hourlyTimeline';

function SummaryCard({
  title,
  value,
  Icon,
  loading,
}: {
  title: string;
  value: string;
  Icon: LucideIcon;
  loading: boolean;
}) {
  return (
    <div className="metric-card weather-summary-card">
      <div>
        <h3 className="weather-title">{title}</h3>
        {loading ? <Skeleton className="h-9 w-24" /> : <div className="weather-value">{value}</div>}
      </div>
      <Icon className="weather-icon" aria-hidden="true" />
    </div>
  );
}

function describeDay({ max, min }: DaySummary): string {
  return `Máxima de ${Math.round(max.temp)}° a las ${formatWallClock(max.wallMs)} y mínima de ${Math.round(min.temp)}° a las ${formatWallClock(min.wallMs)}.`;
}

export function WeatherPage() {
  const { data, timeline, isLoading, isError, refetch, isFetching } = useWeatherDay();
  const current = data?.current;

  return (
    <div className="flex flex-[1_0_auto] flex-col">
      <PageHeader title="Información Meteorológica Comuna de Pedro Aguirre Cerda en vivo" />

      <div className="weather-grid">
        <SummaryCard
          title="Temperatura"
          value={current ? `${current.temp.toFixed(1)}°C` : '--°C'}
          Icon={Thermometer}
          loading={isLoading}
        />
        <SummaryCard
          title="Humedad"
          value={current ? `${Math.round(current.humidity)}%` : '--%'}
          Icon={Droplets}
          loading={isLoading}
        />
        <SummaryCard
          title="Nubosidad"
          value={current ? `${Math.round(current.cloudCover)}%` : '--%'}
          Icon={Cloud}
          loading={isLoading}
        />
        <SummaryCard
          title="Índice UV"
          value={current ? current.uvIndex.toFixed(1) : '--'}
          Icon={Sun}
          loading={isLoading}
        />
      </div>

      <section className="metric-card mt-6 flex min-h-0 flex-1 flex-col">
        <div className="mb-4">
          <h2 className="card-title-inline text-lg">Previsión de hoy</h2>
          <p className="mt-1 text-sm text-neutral-600">
            {timeline?.summary
              ? describeDay(timeline.summary)
              : `${WEATHER_LOCATION.name} · temperaturas en °C, de 00:00 a 23:59`}
          </p>
        </div>

        {isLoading ? (
          <HourlyForecastSkeleton />
        ) : isError || !timeline || timeline.columns.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center" role="alert">
            <p className="text-sm text-neutral-600">No se pudo cargar la previsión del tiempo.</p>
            <button type="button" className="btn-ghost" onClick={() => void refetch()} disabled={isFetching}>
              Reintentar
            </button>
          </div>
        ) : (
          <HourlyForecastChart timeline={timeline} />
        )}

        <p className="mt-3 text-xs text-neutral-500">
          Las horas pasadas se muestran atenuadas y la lluvia aparece bajo la curva cuando supera el 30 %. Datos
          meteorológicos de{' '}
          <a
            className="underline hover:text-neutral-700"
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open-Meteo.com
          </a>{' '}
          (
          <a
            className="underline hover:text-neutral-700"
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noopener noreferrer"
          >
            CC BY 4.0
          </a>
          ).
        </p>
      </section>
    </div>
  );
}
