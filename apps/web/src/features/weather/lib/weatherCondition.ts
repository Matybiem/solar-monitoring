import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudMoonRain,
  CloudRain,
  CloudSnow,
  CloudSun,
  CloudSunRain,
  Moon,
  Sun,
  type LucideIcon,
} from 'lucide-react';

export interface WeatherCondition {
  Icon: LucideIcon;
  label: string;
  /** Clase de color del ícono (Tailwind) */
  tone: string;
}

const SUN_TONE = 'text-amber-500';
const MOON_TONE = 'text-indigo-400';
const CLOUD_TONE = 'text-slate-400';
const RAIN_TONE = 'text-sky-500';

/** Código WMO (Open-Meteo `weather_code`) -> ícono, etiqueta y color; cambia entre día y noche. */
export function describeWeather(code: number, isDay: boolean): WeatherCondition {
  const sky = isDay ? SUN_TONE : MOON_TONE;

  if (code === 0) return { Icon: isDay ? Sun : Moon, label: 'Despejado', tone: sky };
  if (code === 1) return { Icon: isDay ? Sun : Moon, label: 'Mayormente despejado', tone: sky };
  if (code === 2) return { Icon: isDay ? CloudSun : CloudMoon, label: 'Parcialmente nublado', tone: sky };
  if (code === 3) return { Icon: Cloud, label: 'Nublado', tone: CLOUD_TONE };
  if (code === 45 || code === 48) return { Icon: CloudFog, label: 'Niebla', tone: CLOUD_TONE };
  if (code >= 51 && code <= 57) return { Icon: CloudDrizzle, label: 'Llovizna', tone: RAIN_TONE };
  if (code >= 61 && code <= 67) return { Icon: CloudRain, label: 'Lluvia', tone: RAIN_TONE };
  if (code >= 71 && code <= 77) return { Icon: CloudSnow, label: 'Nieve', tone: 'text-cyan-400' };
  if (code >= 80 && code <= 82) {
    return { Icon: isDay ? CloudSunRain : CloudMoonRain, label: 'Chubascos', tone: RAIN_TONE };
  }
  if (code === 85 || code === 86) return { Icon: CloudSnow, label: 'Chubascos de nieve', tone: 'text-cyan-400' };
  if (code >= 95) return { Icon: CloudLightning, label: 'Tormenta', tone: 'text-violet-500' };

  return { Icon: Cloud, label: 'Sin información', tone: CLOUD_TONE };
}
