import { useQuery } from '@tanstack/react-query';
import { fetchHistoricalTelemetry } from '@/features/dashboard/api/telemetry';

const SECONDS_PER_DAY = 86400;
const MINUTE_MS = 60 * 1000;

export function startOfDaySec(day: Date): number {
  return Math.floor(new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime() / 1000);
}

export function dayKey(day: Date): string {
  const mm = String(day.getMonth() + 1).padStart(2, '0');
  const dd = String(day.getDate()).padStart(2, '0');
  return `${day.getFullYear()}-${mm}-${dd}`;
}

/**
 * Telemetría de un día completo (00:00–23:59:59 local). Los días pasados son inmutables
 * (staleTime infinito, quedan en caché de React Query); el día actual se refresca cada minuto.
 * Consulta directa a Firebase: no pasa por la caché deslizante de 24 h del dashboard.
 */
export function useDailyTelemetry(deviceId: string | undefined, day: Date) {
  const dayStartSec = startOfDaySec(day);
  const isToday = dayStartSec === startOfDaySec(new Date());

  return useQuery({
    queryKey: ['telemetry-day', deviceId, dayKey(day)],
    queryFn: () =>
      fetchHistoricalTelemetry(
        deviceId as string,
        dayStartSec * 1000,
        (dayStartSec + SECONDS_PER_DAY - 1) * 1000,
        SECONDS_PER_DAY
      ),
    enabled: Boolean(deviceId),
    staleTime: isToday ? MINUTE_MS : Infinity,
    refetchInterval: isToday ? MINUTE_MS : false,
    gcTime: 30 * MINUTE_MS,
  });
}
