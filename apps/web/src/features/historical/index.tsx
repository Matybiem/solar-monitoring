import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { format, isAfter, isValid, parse, startOfDay } from 'date-fns';
import { EmptyState, PageHeader } from '@/shared/components/layout';
import { useTelemetry } from '@/shared/lib';
import { DayPicker } from './components/DayPicker';
import { KpiCard } from './components/AnalysisCard';
import { GenerationWindowCard, SolarHourlyCard } from './components/SolarCards';
import { ChargeBalanceCard, SocBandCard } from './components/BatteryCards';
import { UptimeCard, WifiCard } from './components/ConnectivityCards';
import { RecordsCard } from './components/RecordsCard';
import { HistoricalSkeleton } from './components/HistoricalSkeleton';
import { analyzeDay } from './lib/dailyAnalytics';
import { formatClock, formatEnergy } from './lib/format';
import { dayKey, startOfDaySec, useDailyTelemetry } from './hooks/useDailyTelemetry';

const DATE_PARAM = 'fecha';
const DATE_FORMAT = 'yyyy-MM-dd';

function parseDay(raw: string | null): Date {
  const today = startOfDay(new Date());
  if (!raw) return today;
  const parsed = parse(raw, DATE_FORMAT, new Date());
  return isValid(parsed) && !isAfter(parsed, today) ? startOfDay(parsed) : today;
}

export function HistoricalPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const day = useMemo(() => parseDay(searchParams.get(DATE_PARAM)), [searchParams]);
  const { telemetry, loading: loadingDevice } = useTelemetry();
  const { data, isLoading, isError, error } = useDailyTelemetry(telemetry?.deviceId, day);

  const dayStartSec = startOfDaySec(day);
  const analysis = useMemo(() => {
    if (!data) return null;
    // Hoy: la ventana observada llega hasta "ahora"; los días pasados, hasta 24:00
    const windowEndSec = Math.min(dayStartSec + 86400, Math.floor(Date.now() / 1000));
    return analyzeDay(data, dayStartSec, windowEndSec);
    // `data` cambia con cada refetch, lo que mantiene "ahora" actualizado
  }, [data, dayStartSec]);

  const handleDayChange = (next: Date) => {
    const params = new URLSearchParams(searchParams);
    if (dayKey(next) === dayKey(new Date())) params.delete(DATE_PARAM);
    else params.set(DATE_PARAM, format(next, DATE_FORMAT));
    setSearchParams(params, { replace: true });
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <PageHeader
            title="Datos Históricos"
            subtitle="Análisis del día de 00:00 a 23:59: promedios, picos e intervalos"
          />
        </div>
        <DayPicker value={day} onChange={handleDayChange} />
      </div>

      {loadingDevice || isLoading ? (
        <HistoricalSkeleton />
      ) : isError ? (
        <div className="py-20 text-center text-rose-600">
          Error al cargar los datos: {error instanceof Error ? error.message : 'desconocido'}
        </div>
      ) : !telemetry ? (
        <EmptyState
          title="Sin dispositivo disponible"
          description="Los datos históricos aparecerán aquí una vez el dispositivo comience a enviar telemetría."
        />
      ) : !analysis || analysis.sampleCount === 0 ? (
        <EmptyState
          title="Sin datos para este día"
          description="No hay telemetría registrada entre las 00:00 y las 23:59 del día seleccionado."
        />
      ) : (
        <>
          <div className="kpi-grid">
            <KpiCard
              label="Energía generada"
              value={formatEnergy(analysis.solar.energyWh)}
              hint={`Prom. ${analysis.solar.avgWhileGeneratingW.toFixed(1)} W generando`}
            />
            <KpiCard
              label="Potencia pico"
              value={analysis.solar.peak ? `${analysis.solar.peak.value.toFixed(1)} W` : '—'}
              hint={analysis.solar.peak ? `a las ${formatClock(analysis.solar.peak.at)}` : 'Sin generación'}
            />
            <KpiCard
              label="Batería (SoC prom.)"
              value={analysis.battery.socAvg === null ? '—' : `${analysis.battery.socAvg.toFixed(0)}%`}
              hint={
                analysis.battery.socMin && analysis.battery.socMax
                  ? `${analysis.battery.socMin.value.toFixed(0)}% – ${analysis.battery.socMax.value.toFixed(0)}%`
                  : undefined
              }
            />
            <KpiCard
              label="Disponibilidad"
              value={
                analysis.connectivity.uptimePct === null ? '—' : `${analysis.connectivity.uptimePct.toFixed(1)}%`
              }
              hint={`${analysis.connectivity.offlineIntervals.length} cortes`}
            />
            <KpiCard
              label="Señal Wi-Fi prom."
              value={analysis.wifi.avg === null ? '—' : `${analysis.wifi.avg.toFixed(0)} dBm`}
              hint={
                analysis.wifi.worst && analysis.wifi.best
                  ? `${analysis.wifi.worst.value.toFixed(0)} a ${analysis.wifi.best.value.toFixed(0)} dBm`
                  : undefined
              }
            />
          </div>

          {/* Masonry: columnas con tarjetas de alto independiente */}
          <div className="analysis-masonry">
            <SolarHourlyCard analysis={analysis} />
            <UptimeCard analysis={analysis} />
            <SocBandCard analysis={analysis} />
            <GenerationWindowCard analysis={analysis} dayStartSec={dayStartSec} />
            <ChargeBalanceCard analysis={analysis} />
            <WifiCard analysis={analysis} />
            <RecordsCard analysis={analysis} />
          </div>
        </>
      )}
    </div>
  );
}
