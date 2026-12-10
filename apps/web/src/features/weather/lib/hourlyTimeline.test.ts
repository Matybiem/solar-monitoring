import { describe, expect, it } from 'vitest';
import { parseOpenMeteo } from '../api/forecast';
import { buildTimeline, formatWallClock } from './hourlyTimeline';
import { temperatureColor } from './temperatureColor';
import type { WeatherDay } from './types';

const DAY_START = Date.UTC(2026, 11, 9); // 2026-12-09 00:00 de pared
const HOUR_MS = 3_600_000;
const at = (hour: number, minute = 0) => DAY_START + hour * HOUR_MS + minute * 60_000;

function makeDay(overrides: Partial<WeatherDay> = {}): WeatherDay {
  return {
    utcOffsetSec: -10800,
    hours: Array.from({ length: 24 }, (_, h) => ({
      wallMs: at(h),
      temp: 10 + h, // sube 1 °C por hora
      rainProb: 0,
      code: 3,
      isDay: h >= 7 && h < 21,
    })),
    sunriseWallMs: at(6, 25),
    sunsetWallMs: at(20, 44),
    current: { temp: 20, humidity: 50, cloudCover: 10, uvIndex: 0 },
    ...overrides,
  };
}

describe('buildTimeline', () => {
  it('intercala amanecer y atardecer en su minuto con temperatura interpolada', () => {
    const { columns } = buildTimeline(makeDay(), at(12));

    expect(columns).toHaveLength(26);
    const sunset = columns.find((c) => c.kind === 'sunset');
    expect(columns.indexOf(sunset!)).toBe(columns.findIndex((c) => c.wallMs === at(20)) + 1);
    expect(formatWallClock(sunset!.wallMs)).toBe('20:44');
    expect(sunset!.temp).toBeCloseTo(30 + 44 / 60, 5);
  });

  it('marca la hora actual como "Ahora" y las anteriores como pasadas', () => {
    const { columns, nowIndex } = buildTimeline(makeDay(), at(15, 30));
    const hours = columns.filter((c) => c.kind === 'hour');

    expect(columns[nowIndex]?.wallMs).toBe(at(15));
    expect(hours.filter((c) => c.isPast)).toHaveLength(15); // 00:00..14:00
    expect(columns.filter((c) => c.isNow)).toHaveLength(1);
  });

  it('calcula máxima y mínima del día con su hora', () => {
    const { summary } = buildTimeline(makeDay(), at(12));
    expect(summary).toEqual({ max: { temp: 33, wallMs: at(23) }, min: { temp: 10, wallMs: at(0) } });
  });

  it('sin amanecer/atardecer (sol polar) solo entrega las 24 horas', () => {
    const { columns } = buildTimeline(makeDay({ sunriseWallMs: null, sunsetWallMs: null }), at(12));
    expect(columns).toHaveLength(24);
  });
});

describe('parseOpenMeteo', () => {
  it('convierte horas locales a hora de pared y descarta horas sin temperatura', () => {
    const day = parseOpenMeteo({
      utc_offset_seconds: -10800,
      hourly: {
        time: ['2026-12-09T00:00', '2026-12-09T01:00'],
        temperature_2m: [17.3, null],
        precipitation_probability: [null, 40],
        weather_code: [3, 61],
        is_day: [0, 0],
      },
      daily: { sunrise: ['2026-12-09T06:25'], sunset: ['2026-12-09T20:44'] },
      current: { temperature_2m: 20.6, relative_humidity_2m: 59, cloud_cover: 93, uv_index: 0 },
    });

    expect(day.hours).toEqual([{ wallMs: at(0), temp: 17.3, rainProb: 0, code: 3, isDay: false }]);
    expect(day.sunsetWallMs).toBe(at(20, 44));
    expect(day.current.humidity).toBe(59);
  });
});

describe('temperatureColor', () => {
  it('usa las paradas de la escala y satura en los extremos', () => {
    expect(temperatureColor(-10)).toBe('#3b82f6');
    expect(temperatureColor(22)).toBe('#eab308');
    expect(temperatureColor(60)).toBe('#ef4444');
  });
});
