interface Stop {
  temp: number;
  rgb: [number, number, number];
}

/** Escala frío → calor: azul, turquesa, verde, ámbar, naranja, rojo. */
const STOPS: readonly Stop[] = [
  { temp: 0, rgb: [59, 130, 246] },
  { temp: 8, rgb: [20, 184, 166] },
  { temp: 15, rgb: [132, 204, 22] },
  { temp: 22, rgb: [234, 179, 8] },
  { temp: 30, rgb: [249, 115, 22] },
  { temp: 38, rgb: [239, 68, 68] },
];

const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0');

/** Color del degradado de la curva para una temperatura en °C (interpola entre paradas). */
export function temperatureColor(temp: number): string {
  const first = STOPS[0] as Stop;
  const last = STOPS[STOPS.length - 1] as Stop;
  let rgb: [number, number, number];

  if (temp <= first.temp) rgb = first.rgb;
  else if (temp >= last.temp) rgb = last.rgb;
  else {
    const i = STOPS.findIndex((s) => s.temp > temp);
    const a = STOPS[i - 1] as Stop;
    const b = STOPS[i] as Stop;
    const t = (temp - a.temp) / (b.temp - a.temp);
    rgb = [0, 1, 2].map((k) => (a.rgb[k] as number) + ((b.rgb[k] as number) - (a.rgb[k] as number)) * t) as [
      number,
      number,
      number,
    ];
  }

  return `#${hex(rgb[0])}${hex(rgb[1])}${hex(rgb[2])}`;
}
