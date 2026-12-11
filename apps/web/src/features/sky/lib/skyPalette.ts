import { hexToRgb, mixRgb, relativeLuminance, rgbToHex } from './color';

export interface SkyColors {
  top: string;
  mid: string;
  bottom: string;
  /** Color de texto legible sobre el cielo (títulos que van directo sobre el panel) */
  ink: string;
  inkMuted: string;
}

interface Palette {
  top: string;
  mid: string;
  bottom: string;
}

const NIGHT: Palette = { top: '#070b1f', mid: '#121a45', bottom: '#1f2a63' };
const NIGHT_INVERTED: Palette = { top: '#1f2a63', mid: '#121a45', bottom: '#070b1f' };
const PREDAWN_INVERTED: Palette = { top: '#8b6f9e', mid: '#4a4a8a', bottom: '#1b2150' };
const DAWN: Palette = { top: '#ffb877', mid: '#d9778f', bottom: '#3d4a8f' };
const MORNING: Palette = { top: '#f6e7c6', mid: '#9ccbf0', bottom: '#5aa0e0' };
const DAY: Palette = { top: '#3f8fdc', mid: '#7fc0f0', bottom: '#cfe9fa' };
const AFTERNOON: Palette = { top: '#4c98de', mid: '#93c8ef', bottom: '#f3e2b8' };
const GOLDEN: Palette = { top: '#4f7fc4', mid: '#e6b88a', bottom: '#ffd08a' };
const SUNSET: Palette = { top: '#3e4a99', mid: '#d9606f', bottom: '#ff9a5c' };
const DUSK: Palette = { top: '#1c2352', mid: '#5a4a8c', bottom: '#c06a78' };

const DAY_MINUTES = 1440;
const INVERSION_MINUTE = 3 * 60;
const INK_DARK = '#171717';
const INK_DARK_MUTED = '#404040';
const INK_LIGHT = '#f8fafc';
const INK_LIGHT_MUTED = '#cbd5e1';
/** Bajo esta luminancia del cielo, el texto pasa a ser claro (punto de cruce de contraste WCAG) */
const DARK_SKY_LUMINANCE = 0.2;

interface Keyframe {
  minute: number;
  palette: Palette;
}

/** Paradas del cielo a lo largo del día, ancladas al amanecer y al atardecer reales. */
function buildKeyframes(sunriseMin: number, sunsetMin: number): Keyframe[] {
  const noon = (sunriseMin + sunsetMin) / 2;
  const frames: Keyframe[] = [
    { minute: 0, palette: NIGHT },
    { minute: INVERSION_MINUTE, palette: NIGHT_INVERTED },
    { minute: sunriseMin - 90, palette: NIGHT_INVERTED },
    { minute: sunriseMin - 30, palette: PREDAWN_INVERTED },
    { minute: sunriseMin, palette: DAWN },
    { minute: sunriseMin + 60, palette: MORNING },
    { minute: noon, palette: DAY },
    { minute: sunsetMin - 120, palette: AFTERNOON },
    { minute: sunsetMin - 60, palette: GOLDEN },
    { minute: sunsetMin, palette: SUNSET },
    { minute: sunsetMin + 45, palette: DUSK },
    { minute: sunsetMin + 100, palette: NIGHT },
    { minute: DAY_MINUTES, palette: NIGHT },
  ];
  return frames
    .map((f) => ({ ...f, minute: Math.min(DAY_MINUTES, Math.max(0, f.minute)) }))
    .sort((a, b) => a.minute - b.minute);
}

function mixPalettes(a: Palette, b: Palette, t: number): Palette {
  const mix = (x: string, y: string) => rgbToHex(mixRgb(hexToRgb(x), hexToRgb(y), t));
  return { top: mix(a.top, b.top), mid: mix(a.mid, b.mid), bottom: mix(a.bottom, b.bottom) };
}

/**
 * Colores del cielo para un minuto del día (0–1439), interpolando entre las paradas
 * (noche → alba → amanecer → mañana → día → tarde → atardecer → ocaso → noche).
 */
export function computeSky(minuteOfDay: number, sunriseMin: number, sunsetMin: number): SkyColors {
  const frames = buildKeyframes(sunriseMin, sunsetMin);
  const minute = Math.min(DAY_MINUTES, Math.max(0, minuteOfDay));
  const next = frames.findIndex((f) => f.minute >= minute);
  const b = frames[next === -1 ? frames.length - 1 : next] as Keyframe;
  const a = frames[Math.max(0, next - 1)] as Keyframe;
  const span = b.minute - a.minute;
  const palette = span <= 0 ? b.palette : mixPalettes(a.palette, b.palette, (minute - a.minute) / span);

  // Los títulos están cerca de la parte alta del panel: pesa más el color superior
  const perceived = mixRgb(hexToRgb(palette.top), hexToRgb(palette.mid), 0.4);
  const isDarkSky = relativeLuminance(perceived) < DARK_SKY_LUMINANCE;

  return {
    ...palette,
    ink: isDarkSky ? INK_LIGHT : INK_DARK,
    inkMuted: isDarkSky ? INK_LIGHT_MUTED : INK_DARK_MUTED,
  };
}
