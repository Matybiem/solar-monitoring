import type { WeatherDay, WeatherLocation } from '../lib/types';

/**
 * Única pieza que conoce al proveedor del clima (Open-Meteo, ADR-017). Cambiar de proveedor
 * implica reescribir solo este archivo: el resto de la feature consume `WeatherDay`.
 */
export const WEATHER_LOCATION: WeatherLocation = {
  name: 'Pedro Aguirre Cerda, Santiago',
  latitude: -33.49,
  longitude: -70.67,
};

const BASE_URL = 'https://api.open-meteo.com/v1/forecast';

interface OpenMeteoResponse {
  utc_offset_seconds: number;
  hourly: {
    time: string[];
    temperature_2m: Array<number | null>;
    precipitation_probability: Array<number | null>;
    weather_code: Array<number | null>;
    is_day: Array<number | null>;
  };
  daily: { sunrise?: string[]; sunset?: string[] };
  current: {
    temperature_2m: number | null;
    relative_humidity_2m: number | null;
    cloud_cover: number | null;
    uv_index: number | null;
  };
}

/** "2026-12-09T20:44" (hora local del lugar, sin zona) -> ms de hora de pared. */
function wallMsFromLocalIso(iso: string): number {
  return Date.parse(`${iso}Z`);
}

export function parseOpenMeteo(raw: OpenMeteoResponse): WeatherDay {
  const { hourly, daily, current } = raw;

  const hours = hourly.time.flatMap((iso, i) => {
    const temp = hourly.temperature_2m[i];
    // Una hora sin temperatura no se puede graficar
    if (temp === null || temp === undefined) return [];
    return [
      {
        wallMs: wallMsFromLocalIso(iso),
        temp,
        rainProb: hourly.precipitation_probability[i] ?? 0,
        code: hourly.weather_code[i] ?? 0,
        isDay: hourly.is_day[i] !== 0,
      },
    ];
  });

  const sunrise = daily.sunrise?.[0];
  const sunset = daily.sunset?.[0];

  return {
    utcOffsetSec: raw.utc_offset_seconds,
    hours,
    sunriseWallMs: sunrise ? wallMsFromLocalIso(sunrise) : null,
    sunsetWallMs: sunset ? wallMsFromLocalIso(sunset) : null,
    current: {
      temp: current.temperature_2m ?? 0,
      humidity: current.relative_humidity_2m ?? 0,
      cloudCover: current.cloud_cover ?? 0,
      uvIndex: current.uv_index ?? 0,
    },
  };
}

/** Pronóstico por hora del día de hoy (00:00–23:00, °C) más condiciones actuales. */
export async function fetchWeatherDay(
  location: WeatherLocation = WEATHER_LOCATION,
  signal?: AbortSignal
): Promise<WeatherDay> {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
    daily: 'sunrise,sunset',
    current: 'temperature_2m,relative_humidity_2m,cloud_cover,uv_index',
    temperature_unit: 'celsius',
    timezone: 'auto',
    forecast_days: '1',
  });

  const res = await fetch(`${BASE_URL}?${params}`, { signal });
  if (!res.ok) throw new Error(`Open-Meteo respondió ${res.status}`);
  return parseOpenMeteo((await res.json()) as OpenMeteoResponse);
}
