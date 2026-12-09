export const OFFLINE_GAP_SEC = 60;

export interface DeviceStatusPoint {
  timestamp: number;
  /** 1 = online, 0 = offline */
  online: 0 | 1;
}

/**
 * Deriva el estado online/offline a partir de la frescura de la telemetría, con el mismo
 * criterio del dashboard (`useTelemetry`): sin muestras durante más de `OFFLINE_GAP_SEC`
 * el dispositivo pasa a offline. Devuelve solo los puntos de transición (+ extremos de cada
 * tramo online), listos para una línea escalonada (`stepAfter`).
 */
export function buildDeviceStatusSeries(
  timestampsSec: readonly number[],
  endSec: number,
  gapSec: number = OFFLINE_GAP_SEC
): DeviceStatusPoint[] {
  const out: DeviceStatusPoint[] = [];
  const last = timestampsSec.length - 1;

  for (let i = 0; i <= last; i++) {
    const ts = timestampsSec[i] as number;
    const prev = timestampsSec[i - 1];
    const next = timestampsSec[i + 1];

    const startsRun = prev === undefined || ts - prev > gapSec;
    const endsRun = next === undefined || next - ts > gapSec;

    if (startsRun || endsRun) out.push({ timestamp: ts, online: 1 });

    if (endsRun) {
      const offlineFrom = ts + gapSec;
      const offlineUntil = next ?? endSec;
      if (offlineUntil > offlineFrom) {
        out.push({ timestamp: offlineFrom, online: 0 });
        // Mantiene el nivel offline justo antes del siguiente tramo online
        if (next !== undefined) out.push({ timestamp: next, online: 0 });
      }
    }
  }

  // Tramo online vigente: extender hasta "ahora"
  const lastTs = timestampsSec[last];
  if (lastTs !== undefined && endSec > lastTs && endSec - lastTs <= gapSec) {
    out.push({ timestamp: endSec, online: 1 });
  } else if (lastTs !== undefined && endSec > lastTs + gapSec) {
    out.push({ timestamp: endSec, online: 0 });
  }

  return out;
}
