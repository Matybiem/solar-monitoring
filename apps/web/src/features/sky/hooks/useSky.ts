import { createContext, useContext } from 'react';

/** Valores forzados desde Configuración (solo desarrollo). `null` = usar el valor real. */
export interface SkyOverride {
  /** Minuto del día (0–1439) */
  minuteOfDay: number | null;
  /** Código WMO de la condición del clima */
  weatherCode: number | null;
}

export interface SkyCondition {
  /** Código WMO (Open-Meteo `weather_code`) */
  code: number;
  isDay: boolean;
}

export interface SkyContextValue {
  /** Minuto del día mostrado (real o simulado) */
  minuteOfDay: number;
  sunriseMin: number;
  sunsetMin: number;
  /** Condición del clima de la hora mostrada; `null` si no hay datos del pronóstico */
  condition: SkyCondition | null;
  override: SkyOverride | null;
  setOverride: (override: SkyOverride | null) => void;
}

export const SkyContext = createContext<SkyContextValue | null>(null);

export function useSky(): SkyContextValue {
  const ctx = useContext(SkyContext);
  if (!ctx) throw new Error('useSky debe usarse dentro de <SkyProvider>');
  return ctx;
}
