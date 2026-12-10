import type { ForecastHour, WeatherDay } from './types';

const HOUR_MS = 3_600_000;

export type TimelineColumn =
  | (ForecastHour & { kind: 'hour'; isPast: boolean; isNow: boolean })
  | { kind: 'sunrise' | 'sunset'; wallMs: number; temp: number; isPast: boolean; isNow: false };

export interface DaySummary {
  max: { temp: number; wallMs: number };
  min: { temp: number; wallMs: number };
}

export interface Timeline {
  columns: TimelineColumn[];
  /** Índice de la columna "Ahora" o -1 si los datos no corresponden a la hora actual */
  nowIndex: number;
  summary: DaySummary | null;
}

function interpolateTemp(hours: readonly ForecastHour[], wallMs: number): number {
  const next = hours.findIndex((h) => h.wallMs >= wallMs);
  if (next <= 0) return (hours[Math.max(next, 0)] ?? hours[0])?.temp ?? 0;
  const a = hours[next - 1] as ForecastHour;
  const b = hours[next] as ForecastHour;
  const t = (wallMs - a.wallMs) / (b.wallMs - a.wallMs);
  return a.temp + (b.temp - a.temp) * t;
}

/**
 * Arma las columnas del gráfico: 24 horas (00:00–23:00) más las columnas de amanecer y
 * atardecer intercaladas en su minuto exacto, con la temperatura interpolada para que la
 * curva pase por ellas.
 *
 * @param nowWallMs Hora actual en "hora de pared" del lugar (`Date.now() + utcOffsetSec * 1000`).
 */
export function buildTimeline(day: WeatherDay, nowWallMs: number): Timeline {
  const currentHourMs = Math.floor(nowWallMs / HOUR_MS) * HOUR_MS;

  const columns: TimelineColumn[] = day.hours.map((h) => ({
    ...h,
    kind: 'hour',
    isPast: h.wallMs < currentHourMs,
    isNow: h.wallMs === currentHourMs,
  }));

  const sunEvents: Array<['sunrise' | 'sunset', number | null]> = [
    ['sunrise', day.sunriseWallMs],
    ['sunset', day.sunsetWallMs],
  ];
  for (const [kind, wallMs] of sunEvents) {
    if (wallMs === null) continue;
    const column: TimelineColumn = {
      kind,
      wallMs,
      temp: interpolateTemp(day.hours, wallMs),
      isPast: wallMs < nowWallMs,
      isNow: false,
    };
    // Si coincide con una hora en punto, va justo después de esa columna
    const at = columns.findIndex((c) => c.wallMs > wallMs);
    columns.splice(at === -1 ? columns.length : at, 0, column);
  }

  let summary: DaySummary | null = null;
  for (const h of day.hours) {
    if (!summary) {
      summary = { max: { temp: h.temp, wallMs: h.wallMs }, min: { temp: h.temp, wallMs: h.wallMs } };
      continue;
    }
    if (h.temp > summary.max.temp) summary.max = { temp: h.temp, wallMs: h.wallMs };
    if (h.temp < summary.min.temp) summary.min = { temp: h.temp, wallMs: h.wallMs };
  }

  return { columns, nowIndex: columns.findIndex((c) => c.isNow), summary };
}

/** "HH:mm" de un instante en hora de pared */
export function formatWallClock(wallMs: number): string {
  const d = new Date(wallMs);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}
