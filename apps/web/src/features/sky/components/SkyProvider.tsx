import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { WEATHER_LOCATION } from '@/features/weather/api/forecast';
import { useWeatherDay } from '@/features/weather/hooks/useWeatherDay';
import { SkyContext, type SkyCondition, type SkyContextValue, type SkyOverride } from '../hooks/useSky';
import { computeSky } from '../lib/skyPalette';
import { approximateSolarTimes } from '../lib/solarTimes';
import { SkyBubble } from './SkyBubble';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Duraciones de la transición del fondo (variable CSS `--sky-transition`) */
const FIRST_PAINT_TRANSITION = '0s';
const TICK_TRANSITION = '8s';
const OVERRIDE_TRANSITION = '1.2s';

// Respaldo si el amanecer/atardecer del pronóstico no está disponible ni es calculable
const FALLBACK_SUNRISE_MIN = 6 * 60 + 30;
const FALLBACK_SUNSET_MIN = 19 * 60 + 30;

const isMinuteOfDay = (m: number | null): m is number => m !== null && m >= 0 && m < 1440;

/**
 * Estado del cielo ambiental: calcula la hora (real o simulada), el amanecer/atardecer y la
 * condición del clima, y escribe los colores en variables CSS de `:root` que consume
 * `.content-panel`. Vive a nivel de app para que el cielo y la burbuja no se reinicien al
 * cambiar de página. Sin datos del clima el cielo sigue la hora del reloj y la burbuja se oculta.
 */
export function SkyProvider({ children }: { children: ReactNode }) {
  const { data } = useWeatherDay();
  const [clockMs, setClockMs] = useState(() => Date.now());
  const [override, setOverride] = useState<SkyOverride | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setClockMs(Date.now()), MINUTE_MS);
    return () => clearInterval(interval);
  }, []);

  // "Hora de pared" del lugar: con datos del clima usa su zona; si no, la del navegador
  const offsetSec = data?.utcOffsetSec ?? -new Date(clockMs).getTimezoneOffset() * 60;
  const nowWallMs = clockMs + offsetSec * 1000;
  const dayWallMs = Math.floor(nowWallMs / DAY_MS) * DAY_MS;
  const realMinute = Math.floor((nowWallMs - dayWallMs) / MINUTE_MS);
  const minuteOfDay = override?.minuteOfDay ?? realMinute;

  const { sunriseMin, sunsetMin } = useMemo(() => {
    const fromForecast = (wallMs: number | null | undefined) =>
      wallMs == null ? null : (wallMs - dayWallMs) / MINUTE_MS;
    const apiSunrise = fromForecast(data?.sunriseWallMs);
    const apiSunset = fromForecast(data?.sunsetWallMs);
    if (isMinuteOfDay(apiSunrise) && isMinuteOfDay(apiSunset)) {
      return { sunriseMin: apiSunrise, sunsetMin: apiSunset };
    }

    const date = new Date(dayWallMs);
    const approx = approximateSolarTimes(
      { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() },
      WEATHER_LOCATION.latitude,
      WEATHER_LOCATION.longitude,
      offsetSec / 60
    );
    return approx ?? { sunriseMin: FALLBACK_SUNRISE_MIN, sunsetMin: FALLBACK_SUNSET_MIN };
  }, [data, dayWallMs, offsetSec]);

  const condition = useMemo<SkyCondition | null>(() => {
    const hourWallMs = dayWallMs + Math.floor(minuteOfDay / 60) * HOUR_MS;
    const forecastCode = data?.hours.find((h) => h.wallMs === hourWallMs)?.code;
    const code = override?.weatherCode ?? forecastCode;
    if (code === undefined) return null;
    return { code, isDay: minuteOfDay >= sunriseMin && minuteOfDay < sunsetMin };
  }, [data, dayWallMs, minuteOfDay, sunriseMin, sunsetMin, override]);

  const sky = useMemo(() => computeSky(minuteOfDay, sunriseMin, sunsetMin), [minuteOfDay, sunriseMin, sunsetMin]);

  const isFirstPaint = useRef(true);
  const lastOverride = useRef(override);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const overrideChanged = lastOverride.current !== override;
    lastOverride.current = override;

    // Primer pintado sin transición; saltos del simulador rápidos; avance del reloj muy lento
    const transition = isFirstPaint.current
      ? FIRST_PAINT_TRANSITION
      : overrideChanged
        ? OVERRIDE_TRANSITION
        : TICK_TRANSITION;
    isFirstPaint.current = false;

    root.style.setProperty('--sky-transition', transition);
    root.style.setProperty('--sky-top', sky.top);
    root.style.setProperty('--sky-mid', sky.mid);
    root.style.setProperty('--sky-bottom', sky.bottom);
    root.style.setProperty('--sky-ink', sky.ink);
    root.style.setProperty('--sky-ink-muted', sky.inkMuted);
  }, [sky, override]);

  const value = useMemo<SkyContextValue>(
    () => ({ minuteOfDay, sunriseMin, sunsetMin, condition, override, setOverride }),
    [minuteOfDay, sunriseMin, sunsetMin, condition, override]
  );

  return (
    <SkyContext.Provider value={value}>
      {children}
      <SkyBubble />
    </SkyContext.Provider>
  );
}
