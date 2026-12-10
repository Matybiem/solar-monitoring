import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { fetchWeatherDay, WEATHER_LOCATION } from '../api/forecast';
import { buildTimeline } from '../lib/hourlyTimeline';

const MINUTE_MS = 60 * 1000;
const FORECAST_STALE_MS = 15 * MINUTE_MS;
const FORECAST_REFETCH_MS = 30 * MINUTE_MS;

/**
 * Pronóstico por hora del día de hoy. Se descarga una vez y se refresca cada 30 min; el
 * reloj interno avanza cada minuto para mover el marcador "Ahora" sin pedir datos nuevos.
 * El día va en la `queryKey` para que al pasar la medianoche se pida el día nuevo.
 */
export function useWeatherDay() {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), MINUTE_MS);
    return () => clearInterval(interval);
  }, []);

  const dayKey = format(new Date(nowMs), 'yyyy-MM-dd');

  const query = useQuery({
    queryKey: ['weather-day', WEATHER_LOCATION.latitude, WEATHER_LOCATION.longitude, dayKey],
    queryFn: ({ signal }) => fetchWeatherDay(WEATHER_LOCATION, signal),
    staleTime: FORECAST_STALE_MS,
    refetchInterval: FORECAST_REFETCH_MS,
  });

  const timeline = useMemo(
    () => (query.data ? buildTimeline(query.data, nowMs + query.data.utcOffsetSec * 1000) : null),
    [query.data, nowMs]
  );

  return { ...query, timeline };
}
