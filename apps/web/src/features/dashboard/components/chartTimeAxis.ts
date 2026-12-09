import type { Telemetry } from '@solar/firebase-types';

export const MAX_CHART_POINTS = 2500;
const TICK_INTERVAL_SEC = 5 * 60;

export interface ChartTimeAxis {
  xDomain: [number, number];
  xTicks: number[];
  xTickFormat: string;
}

/**
 * Computes X-axis domain, 5-minute aligned ticks, and tick format for a 24h window.
 */
export function buildChartTimeAxis(
  chartData: readonly Telemetry[],
  startMs: number,
  endMs: number
): ChartTimeAxis {
  const firstMs = (chartData[0]?.timestamp ?? 0) * 1000;
  const lastMs = (chartData[chartData.length - 1]?.timestamp ?? 0) * 1000;
  const spansMultipleDays =
    firstMs > 0 && new Date(firstMs).getDate() !== new Date(lastMs).getDate();
  const xTickFormat = spansMultipleDays ? 'dd/MM HH:mm' : 'HH:mm';

  const startSec = Math.floor(startMs / 1000);
  const endSec = Math.floor(endMs / 1000);
  const hourStartSec = Math.floor(startSec / 3600) * 3600;
  const xTicks: number[] = [];
  for (let v = hourStartSec; v <= endSec; v += TICK_INTERVAL_SEC) {
    if (v >= startSec) xTicks.push(v);
  }

  return {
    xDomain: [startSec, endSec],
    xTicks,
    xTickFormat,
  };
}
