/**
 * Modelo de pronóstico independiente del proveedor. Los tiempos están en "hora de pared"
 * del lugar: milisegundos de la hora local expresados como si fueran UTC (`wallMs`), de modo
 * que `getUTCHours()` devuelve la hora local del lugar sin depender de la zona del navegador.
 */
export interface ForecastHour {
  wallMs: number;
  /** °C */
  temp: number;
  /** Probabilidad de precipitación, 0–100 */
  rainProb: number;
  /** Código WMO de condición del tiempo */
  code: number;
  isDay: boolean;
}

export interface CurrentConditions {
  temp: number;
  humidity: number;
  cloudCover: number;
  uvIndex: number;
}

export interface WeatherDay {
  /** Desfase del lugar respecto de UTC, en segundos (para convertir "ahora" a hora de pared) */
  utcOffsetSec: number;
  /** 00:00 a 23:00 del día de hoy en el lugar */
  hours: ForecastHour[];
  sunriseWallMs: number | null;
  sunsetWallMs: number | null;
  current: CurrentConditions;
}

export interface WeatherLocation {
  name: string;
  latitude: number;
  longitude: number;
}
