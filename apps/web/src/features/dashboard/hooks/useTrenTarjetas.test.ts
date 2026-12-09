import { describe, expect, it } from 'vitest';
import {
  calcularTiemposTren,
  type PlanVueloTarjeta,
  type TarjetaMedida,
} from './useTrenTarjetas';

function sampleRectAtTime(
  f: TarjetaMedida,
  l: TarjetaMedida,
  plan: PlanVueloTarjeta,
  apilado: boolean,
  tMs: number
): TarjetaMedida {
  const { dx, dy, corte, delayMs, durationMs } = plan;
  if (tMs <= delayMs) {
    return { ...f };
  }
  if (tMs >= delayMs + durationMs) {
    return { ...l };
  }

  const p = (tMs - delayMs) / durationMs;
  const width = f.width + (l.width - f.width) * p;
  const height = f.height + (l.height - f.height) * p;

  let tx: number;
  let ty: number;
  if (apilado) {
    if (p <= corte) {
      const seg = corte > 0 ? p / corte : 1;
      tx = dx * (1 - seg);
      ty = dy;
    } else {
      const seg = (p - corte) / (1 - corte);
      tx = 0;
      ty = dy * (1 - seg);
    }
  } else {
    if (p <= corte) {
      const seg = corte > 0 ? p / corte : 1;
      tx = dx;
      ty = dy * (1 - seg);
    } else {
      const seg = (p - corte) / (1 - corte);
      tx = dx * (1 - seg);
      ty = 0;
    }
  }

  return {
    left: l.left + tx,
    top: l.top + ty,
    width,
    height,
  };
}

function rectsOverlap(a: TarjetaMedida, b: TarjetaMedida): boolean {
  return (
    a.left < b.left + b.width - 0.5 &&
    a.left + a.width > b.left + 0.5 &&
    a.top < b.top + b.height - 0.5 &&
    a.top + a.height > b.top + 0.5
  );
}

const ROW_CARDS: TarjetaMedida[] = [
  { left: 20, top: 80, width: 340, height: 110 },
  { left: 376, top: 80, width: 340, height: 110 },
  { left: 732, top: 80, width: 340, height: 110 },
  { left: 1088, top: 80, width: 340, height: 110 },
];

const STACK_CARDS: TarjetaMedida[] = [
  { left: 1200, top: 140, width: 228, height: 130 },
  { left: 1200, top: 286, width: 228, height: 130 },
  { left: 1200, top: 432, width: 228, height: 130 },
  { left: 1200, top: 578, width: 228, height: 130 },
];

function assertNoOverlapDuringFlight(
  origen: TarjetaMedida[],
  destino: TarjetaMedida[],
  apilado: boolean
) {
  const planes = calcularTiemposTren(origen, destino, apilado);
  const maxEnd = Math.max(
    ...planes.map((p) => (p ? p.delayMs + p.durationMs : 0))
  );

  for (let t = 0; t <= maxEnd; t += 10) {
    const rects = origen.map((f, i) => {
      const l = destino[i]!;
      const plan = planes[i];
      return plan ? sampleRectAtTime(f, l, plan, apilado, t) : l;
    });

    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        expect(
          rectsOverlap(rects[i]!, rects[j]!),
          `Overlap at t=${t}ms between card ${i} and ${j}`
        ).toBe(false);
      }
    }
  }
}

describe('calcularTiemposTren', () => {
  it('avoids any overlap on return trip (stack -> row)', () => {
    assertNoOverlapDuringFlight(STACK_CARDS, ROW_CARDS, false);
  });

  it('avoids any overlap on forward trip (row -> stack)', () => {
    assertNoOverlapDuringFlight(ROW_CARDS, STACK_CARDS, true);
  });
});
