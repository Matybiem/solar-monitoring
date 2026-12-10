const DEG = Math.PI / 180;
/** Ángulo solar respecto del cenit para amanecer/atardecer (incluye refracción y radio del disco solar) */
const SUNRISE_ZENITH_DEG = 90.833;

export interface SolarDate {
  year: number;
  /** 1–12 */
  month: number;
  day: number;
}

export interface SolarTimes {
  /** Minutos desde las 00:00 locales */
  sunriseMin: number;
  sunsetMin: number;
}

function dayOfYear({ year, month, day }: SolarDate): number {
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 0)) / 86_400_000);
}

/**
 * Amanecer y atardecer aproximados (ecuación solar simplificada de NOAA, error de pocos minutos).
 * Sirve de respaldo cuando no hay datos del pronóstico. Devuelve `null` en sol de medianoche
 * o noche polar.
 *
 * @param utcOffsetMin Desfase horario local respecto de UTC, en minutos (Chile verano: -180).
 */
export function approximateSolarTimes(
  date: SolarDate,
  latitude: number,
  longitude: number,
  utcOffsetMin: number
): SolarTimes | null {
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear(date) - 1);
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const declination =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const lat = latitude * DEG;
  const cosHourAngle =
    Math.cos(SUNRISE_ZENITH_DEG * DEG) / (Math.cos(lat) * Math.cos(declination)) -
    Math.tan(lat) * Math.tan(declination);
  if (cosHourAngle < -1 || cosHourAngle > 1) return null;

  const hourAngleDeg = Math.acos(cosHourAngle) / DEG;
  return {
    sunriseMin: 720 - 4 * (longitude + hourAngleDeg) - eqTime + utcOffsetMin,
    sunsetMin: 720 - 4 * (longitude - hourAngleDeg) - eqTime + utcOffsetMin,
  };
}
