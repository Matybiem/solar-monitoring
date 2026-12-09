import { describe, expect, it } from 'vitest';
import type { Telemetry } from '@solar/firebase-types';
import { analyzeDay } from './dailyAnalytics';

const DAY_START = 1_700_000_000;

function sample(offsetSec: number, patch: Partial<Telemetry> = {}): Telemetry {
  return {
    schema_version: 1,
    deviceId: 'dev',
    timestamp: DAY_START + offsetSec,
    solar_voltage: 18,
    solar_current: 0,
    solar_power: 0,
    battery_voltage: 12.8,
    battery_current: 0,
    battery_soc_est: 80,
    rssi: -60,
    fw_version: '1.0.0',
    ...patch,
  };
}

/** Una muestra por segundo en [fromSec, toSec) */
function series(fromSec: number, toSec: number, patch: Partial<Telemetry> = {}): Telemetry[] {
  const out: Telemetry[] = [];
  for (let t = fromSec; t < toSec; t++) out.push(sample(t, patch));
  return out;
}

describe('analyzeDay', () => {
  it('integra la energía solar (potencia negativa = generación) y detecta el pico', () => {
    // 1 h a 10 W (-10 en el dato crudo) = 10 Wh, con un pico de 25 W
    const data = [...series(3600, 7200, { solar_power: -10 }), sample(5000, { solar_power: -25 })];
    const r = analyzeDay(data, DAY_START, DAY_START + 7200);

    expect(r.solar.peak).toEqual({ value: 25, at: DAY_START + 5000 });
    expect(r.hours[1]?.solarWh).toBeCloseTo(10, 0);
    expect(r.solar.intervals).toHaveLength(1);
    expect(r.solar.intervals[0]?.startSec).toBe(DAY_START + 3600);
  });

  it('separa generación en intervalos si la pausa supera los 5 min', () => {
    const data = [
      ...series(1000, 1600, { solar_power: -5 }),
      ...series(3000, 3600, { solar_power: -5 }),
    ];
    const r = analyzeDay(data, DAY_START, DAY_START + 3600);
    expect(r.solar.intervals).toHaveLength(2);
  });

  it('invierte la corriente de batería: positivo = carga, negativo = descarga', () => {
    const data = [
      ...series(0, 1800, { battery_current: -1 }), // cargando (INA219 negativo)
      ...series(1800, 3600, { battery_current: 2 }), // descargando
    ];
    const r = analyzeDay(data, DAY_START, DAY_START + 3600);
    expect(r.battery.chargeAh).toBeCloseTo(0.5, 1);
    expect(r.battery.dischargeAh).toBeCloseTo(1, 1);
    expect(r.battery.peakChargeA?.value).toBe(1);
    expect(r.battery.peakDischargeA?.value).toBe(2);
  });

  it('calcula uptime y tramos offline desde los huecos de telemetría', () => {
    // online 0-600, hueco hasta 1200 (offline desde 660), online 1200-1800
    const data = [...series(0, 600), ...series(1200, 1800)];
    const r = analyzeDay(data, DAY_START, DAY_START + 1800);

    expect(r.connectivity.offlineIntervals).toEqual([
      { startSec: DAY_START + 599 + 60, endSec: DAY_START + 1200 },
    ]);
    expect(r.connectivity.offlineSec).toBe(541);
    expect(r.connectivity.uptimePct).toBeCloseTo(((1800 - 541) / 1800) * 100, 5);
  });

  it('ignora lecturas fuera del día y devuelve valores vacíos sin datos', () => {
    const r = analyzeDay([sample(-10), sample(86400 + 5)], DAY_START, DAY_START + 86400);
    expect(r.sampleCount).toBe(0);
    expect(r.connectivity.uptimePct).toBeNull();
    expect(r.solar.peak).toBeNull();
  });
});
