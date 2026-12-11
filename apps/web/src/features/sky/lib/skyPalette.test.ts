import { describe, expect, it } from 'vitest';
import { computeSky } from './skyPalette';
import { approximateSolarTimes } from './solarTimes';

const SUNRISE = 6 * 60 + 25;
const SUNSET = 20 * 60 + 44;

describe('computeSky', () => {
  it('es noche cerrada de madrugada y pasado el ocaso, con texto claro', () => {
    for (const minute of [0, SUNSET + 120, 1439]) {
      const sky = computeSky(minute, SUNRISE, SUNSET);
      expect(sky.top).toBe('#070b1f');
      expect(sky.ink).toBe('#f8fafc');
    }
    // Desde las 03:00 la noche va invertida (top/bottom intercambiados), en sintonía con el amanecer invertido
    const inverted = computeSky(3 * 60, SUNRISE, SUNSET);
    expect(inverted.top).toBe('#1f2a63');
    expect(inverted.bottom).toBe('#070b1f');
    expect(inverted.ink).toBe('#f8fafc');
  });

  it('muestra el cielo de mediodía, con texto oscuro, a mitad del día solar', () => {
    const sky = computeSky((SUNRISE + SUNSET) / 2, SUNRISE, SUNSET);
    expect(sky.top).toBe('#3f8fdc');
    expect(sky.ink).toBe('#171717');
  });

  it('usa los colores del amanecer y del atardecer en su minuto exacto', () => {
    expect(computeSky(SUNRISE, SUNRISE, SUNSET).top).toBe('#ffb877');
    expect(computeSky(SUNRISE, SUNRISE, SUNSET).bottom).toBe('#3d4a8f');
    // La mañana también va invertida, para que el degradado no se dé vuelta entre el amanecer y el mediodía
    expect(computeSky(SUNRISE + 60, SUNRISE, SUNSET).top).toBe('#f6e7c6');
    expect(computeSky(SUNRISE + 60, SUNRISE, SUNSET).bottom).toBe('#5aa0e0');
    expect(computeSky(SUNSET, SUNRISE, SUNSET).bottom).toBe('#ff9a5c');
  });

  it('cambia de forma gradual: minutos contiguos dan colores casi iguales', () => {
    const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    for (let minute = 0; minute < 1439; minute++) {
      const a = computeSky(minute, SUNRISE, SUNSET);
      const b = computeSky(minute + 1, SUNRISE, SUNSET);
      for (const i of [0, 1, 2]) {
        expect(Math.abs(channel(a.mid, i) - channel(b.mid, i))).toBeLessThanOrEqual(6);
      }
    }
  });
});

describe('approximateSolarTimes', () => {
  it('aproxima el amanecer y atardecer de Santiago (9-dic-2026: 06:25 y 20:44)', () => {
    const t = approximateSolarTimes({ year: 2026, month: 12, day: 9 }, -33.49, -70.67, -180);
    expect(t).not.toBeNull();
    expect(Math.abs((t?.sunriseMin ?? 0) - SUNRISE)).toBeLessThanOrEqual(8);
    expect(Math.abs((t?.sunsetMin ?? 0) - SUNSET)).toBeLessThanOrEqual(8);
  });

  it('devuelve null en noche polar', () => {
    expect(approximateSolarTimes({ year: 2026, month: 12, day: 21 }, 80, 0, 0)).toBeNull();
  });
});
