import type { Telemetry } from '@solar/firebase-types';
import { OFFLINE_GAP_SEC } from '../../dashboard/components/deviceStatusSeries';

/** Potencia mínima (W) para considerar que el panel está generando. */
export const GENERATION_THRESHOLD_W = 0.5;
/** Caídas de generación menores a esto (nubes) se fusionan en un mismo intervalo. */
const GENERATION_MERGE_GAP_SEC = 5 * 60;
const MIN_GENERATION_INTERVAL_SEC = 60;
const SECONDS_PER_DAY = 86400;
/** Umbrales de calidad de señal, iguales a los de las stat-cards del dashboard. */
export const RSSI_GOOD_DBM = -70;
export const RSSI_FAIR_DBM = -85;

export interface TimedValue {
  value: number;
  /** Epoch en segundos */
  at: number;
}

export interface Interval {
  startSec: number;
  endSec: number;
}

export interface GenerationInterval extends Interval {
  energyWh: number;
  peakW: number;
  peakAt: number;
}

export interface HourBin {
  hour: number;
  samples: number;
  solarWh: number;
  solarAvgW: number | null;
  solarPeakW: number | null;
  socAvg: number | null;
  socMin: number | null;
  socMax: number | null;
  voltageAvg: number | null;
  chargeAh: number;
  dischargeAh: number;
  rssiAvg: number | null;
  rssiMin: number | null;
}

export interface DayAnalysis {
  sampleCount: number;
  hours: HourBin[];
  solar: {
    energyWh: number;
    peak: TimedValue | null;
    /** Promedio (W) mientras el panel genera */
    avgWhileGeneratingW: number;
    generatingSec: number;
    intervals: GenerationInterval[];
  };
  battery: {
    socAvg: number | null;
    socMin: TimedValue | null;
    socMax: TimedValue | null;
    voltageAvg: number | null;
    voltageMin: TimedValue | null;
    voltageMax: TimedValue | null;
    chargeAh: number;
    dischargeAh: number;
    peakChargeA: TimedValue | null;
    peakDischargeA: TimedValue | null;
  };
  wifi: {
    avg: number | null;
    best: TimedValue | null;
    worst: TimedValue | null;
    goodSec: number;
    fairSec: number;
    poorSec: number;
  };
  connectivity: {
    /** Desde el primer registro del día hasta el fin de la ventana observada */
    observedSec: number;
    onlineSec: number;
    offlineSec: number;
    uptimePct: number | null;
    offlineIntervals: Interval[];
  };
}

interface HourAcc {
  samples: number;
  dt: number;
  solarWs: number;
  solarPeak: number | null;
  battDt: number;
  socWs: number;
  socMin: number | null;
  socMax: number | null;
  voltWs: number;
  chargeAs: number;
  dischargeAs: number;
  rssiDt: number;
  rssiWs: number;
  rssiMin: number | null;
}

const emptyAcc = (): HourAcc => ({
  samples: 0,
  dt: 0,
  solarWs: 0,
  solarPeak: null,
  battDt: 0,
  socWs: 0,
  socMin: null,
  socMax: null,
  voltWs: 0,
  chargeAs: 0,
  dischargeAs: 0,
  rssiDt: 0,
  rssiWs: 0,
  rssiMin: null,
});

function higher(best: TimedValue | null, value: number, at: number): TimedValue {
  return best && best.value >= value ? best : { value, at };
}

function lower(best: TimedValue | null, value: number, at: number): TimedValue {
  return best && best.value <= value ? best : { value, at };
}

interface OpenRun {
  startSec: number;
  endSec: number;
  energyWs: number;
  peakW: number;
  peakAt: number;
}

/**
 * Analiza la telemetría de un día (00:00–23:59 local). Los promedios están ponderados por
 * tiempo y las muestras separadas por más de `OFFLINE_GAP_SEC` no aportan energía ni promedios.
 *
 * Convenciones (las mismas que los gráficos del dashboard):
 * - `solar_power` llega negativo al generar → generación = -solar_power (W).
 * - `battery_current` se invierte: positivo = carga, negativo = descarga.
 *
 * @param windowEndSec Fin de la ventana observada: `min(fin del día, ahora)` si es hoy.
 */
export function analyzeDay(
  points: readonly Telemetry[],
  dayStartSec: number,
  windowEndSec: number
): DayAnalysis {
  const dayEndSec = dayStartSec + SECONDS_PER_DAY;
  const samples = points
    .filter((p) => typeof p.timestamp === 'number' && p.timestamp >= dayStartSec && p.timestamp < dayEndSec)
    .sort((a, b) => a.timestamp - b.timestamp);

  const accs = Array.from({ length: 24 }, emptyAcc);

  let solarPeak: TimedValue | null = null;
  let socMin: TimedValue | null = null;
  let socMax: TimedValue | null = null;
  let vMin: TimedValue | null = null;
  let vMax: TimedValue | null = null;
  let peakCharge: TimedValue | null = null;
  let peakDischarge: TimedValue | null = null;
  let rssiBest: TimedValue | null = null;
  let rssiWorst: TimedValue | null = null;

  let solarWs = 0;
  let socWs = 0;
  let voltWs = 0;
  let battDt = 0;
  let rssiWs = 0;
  let rssiDt = 0;
  let chargeAs = 0;
  let dischargeAs = 0;
  let goodSec = 0;
  let fairSec = 0;
  let poorSec = 0;

  const intervals: GenerationInterval[] = [];
  let run: OpenRun | null = null;
  const closeRun = () => {
    if (run && run.endSec - run.startSec >= MIN_GENERATION_INTERVAL_SEC) {
      intervals.push({
        startSec: run.startSec,
        endSec: run.endSec,
        energyWh: run.energyWs / 3600,
        peakW: run.peakW,
        peakAt: run.peakAt,
      });
    }
    run = null;
  };

  const lastIndex = samples.length - 1;
  const prevSample = samples[lastIndex - 1];
  const lastSample = samples[lastIndex];
  const lastDt =
    prevSample && lastSample ? Math.min(lastSample.timestamp - prevSample.timestamp, OFFLINE_GAP_SEC) : 1;

  for (let i = 0; i <= lastIndex; i++) {
    const s = samples[i];
    if (!s) continue;
    const next = samples[i + 1];
    const dt = next ? Math.min(next.timestamp - s.timestamp, OFFLINE_GAP_SEC) : lastDt;
    const acc = accs[Math.min(23, Math.floor((s.timestamp - dayStartSec) / 3600))];
    if (!acc) continue;

    acc.samples += 1;
    acc.dt += dt;

    // Solar
    const gen = Math.max(0, -(s.solar_power ?? 0));
    solarWs += gen * dt;
    acc.solarWs += gen * dt;
    acc.solarPeak = acc.solarPeak === null ? gen : Math.max(acc.solarPeak, gen);
    solarPeak = higher(solarPeak, gen, s.timestamp);

    if (gen > GENERATION_THRESHOLD_W) {
      const open: OpenRun | null = run;
      if (open && s.timestamp - open.endSec > GENERATION_MERGE_GAP_SEC) closeRun();
      if (!run) {
        run = { startSec: s.timestamp, endSec: s.timestamp, energyWs: 0, peakW: 0, peakAt: s.timestamp };
      }
      const current: OpenRun = run;
      current.endSec = s.timestamp + dt;
      current.energyWs += gen * dt;
      if (gen > current.peakW) {
        current.peakW = gen;
        current.peakAt = s.timestamp;
      }
    }

    // Batería (se ignoran lecturas con el sensor caído: voltaje 0)
    if ((s.battery_voltage ?? 0) > 0) {
      const soc = s.battery_soc_est ?? 0;
      const charge = -(s.battery_current ?? 0);
      battDt += dt;
      acc.battDt += dt;
      socWs += soc * dt;
      acc.socWs += soc * dt;
      voltWs += s.battery_voltage * dt;
      acc.voltWs += s.battery_voltage * dt;
      acc.socMin = acc.socMin === null ? soc : Math.min(acc.socMin, soc);
      acc.socMax = acc.socMax === null ? soc : Math.max(acc.socMax, soc);
      socMin = lower(socMin, soc, s.timestamp);
      socMax = higher(socMax, soc, s.timestamp);
      vMin = lower(vMin, s.battery_voltage, s.timestamp);
      vMax = higher(vMax, s.battery_voltage, s.timestamp);
      if (charge > 0) {
        chargeAs += charge * dt;
        acc.chargeAs += charge * dt;
        peakCharge = higher(peakCharge, charge, s.timestamp);
      } else if (charge < 0) {
        dischargeAs += -charge * dt;
        acc.dischargeAs += -charge * dt;
        peakDischarge = higher(peakDischarge, -charge, s.timestamp);
      }
    }

    // Wi-Fi
    if (Number.isFinite(s.rssi) && s.rssi < 0) {
      rssiWs += s.rssi * dt;
      rssiDt += dt;
      acc.rssiWs += s.rssi * dt;
      acc.rssiDt += dt;
      acc.rssiMin = acc.rssiMin === null ? s.rssi : Math.min(acc.rssiMin, s.rssi);
      rssiBest = higher(rssiBest, s.rssi, s.timestamp);
      rssiWorst = lower(rssiWorst, s.rssi, s.timestamp);
      if (s.rssi >= RSSI_GOOD_DBM) goodSec += dt;
      else if (s.rssi >= RSSI_FAIR_DBM) fairSec += dt;
      else poorSec += dt;
    }
  }
  closeRun();

  // Conectividad: tramos sin muestras por más de OFFLINE_GAP_SEC
  const offlineIntervals: Interval[] = [];
  for (let i = 0; i < lastIndex; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    if (a && b && b.timestamp - a.timestamp > OFFLINE_GAP_SEC) {
      offlineIntervals.push({ startSec: a.timestamp + OFFLINE_GAP_SEC, endSec: b.timestamp });
    }
  }
  const first = samples[0];
  if (lastSample && windowEndSec - lastSample.timestamp > OFFLINE_GAP_SEC) {
    offlineIntervals.push({ startSec: lastSample.timestamp + OFFLINE_GAP_SEC, endSec: windowEndSec });
  }
  const observedSec = first ? Math.max(0, windowEndSec - first.timestamp) : 0;
  const offlineSec = offlineIntervals.reduce((sum, iv) => sum + (iv.endSec - iv.startSec), 0);
  const onlineSec = Math.max(0, observedSec - offlineSec);

  const generatingSec = intervals.reduce((sum, iv) => sum + (iv.endSec - iv.startSec), 0);
  const generatingWh = intervals.reduce((sum, iv) => sum + iv.energyWh, 0);

  const hours: HourBin[] = accs.map((a, hour) => ({
    hour,
    samples: a.samples,
    solarWh: a.solarWs / 3600,
    solarAvgW: a.dt > 0 ? a.solarWs / a.dt : null,
    solarPeakW: a.solarPeak,
    socAvg: a.battDt > 0 ? a.socWs / a.battDt : null,
    socMin: a.socMin,
    socMax: a.socMax,
    voltageAvg: a.battDt > 0 ? a.voltWs / a.battDt : null,
    chargeAh: a.chargeAs / 3600,
    dischargeAh: a.dischargeAs / 3600,
    rssiAvg: a.rssiDt > 0 ? a.rssiWs / a.rssiDt : null,
    rssiMin: a.rssiMin,
  }));

  return {
    sampleCount: samples.length,
    hours,
    solar: {
      energyWh: solarWs / 3600,
      peak: solarPeak && solarPeak.value > 0 ? solarPeak : null,
      avgWhileGeneratingW: generatingSec > 0 ? (generatingWh * 3600) / generatingSec : 0,
      generatingSec,
      intervals,
    },
    battery: {
      socAvg: battDt > 0 ? socWs / battDt : null,
      socMin,
      socMax,
      voltageAvg: battDt > 0 ? voltWs / battDt : null,
      voltageMin: vMin,
      voltageMax: vMax,
      chargeAh: chargeAs / 3600,
      dischargeAh: dischargeAs / 3600,
      peakChargeA: peakCharge,
      peakDischargeA: peakDischarge,
    },
    wifi: {
      avg: rssiDt > 0 ? rssiWs / rssiDt : null,
      best: rssiBest,
      worst: rssiWorst,
      goodSec,
      fairSec,
      poorSec,
    },
    connectivity: {
      observedSec,
      onlineSec,
      offlineSec,
      uptimePct: observedSec > 0 ? (onlineSec / observedSec) * 100 : null,
      offlineIntervals,
    },
  };
}
