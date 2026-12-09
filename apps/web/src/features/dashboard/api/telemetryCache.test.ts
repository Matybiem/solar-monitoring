import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Telemetry } from '@solar/firebase-types';
import {
  clearTelemetryCache,
  mergeSortedPoints,
  pruneWindow,
} from './telemetryCache';
import { fetchIncrementalHistoricalTelemetry } from './telemetry';

function makePoint(timestamp: number, deviceId = 'solar-mon-prod'): Telemetry {
  return {
    schema_version: 1,
    deviceId,
    timestamp,
    solar_voltage: 18,
    solar_current: 1,
    solar_power: -18,
    battery_voltage: 13.2,
    battery_current: 0.5,
    battery_soc_est: 90,
    rssi: -60,
    fw_version: 'v1.0.0',
  };
}

describe('telemetryCache helpers', () => {
  it('pruneWindow returns same reference when all points are inside range', () => {
    const pts = [makePoint(100), makePoint(200), makePoint(300)];
    const result = pruneWindow(pts, 100, 300);
    expect(result).toBe(pts);
  });

  it('pruneWindow trims left and right edges outside [startSec, endSec]', () => {
    const pts = [makePoint(90), makePoint(100), makePoint(200), makePoint(300), makePoint(310)];
    const result = pruneWindow(pts, 100, 300);
    expect(result.map((p) => p.timestamp)).toEqual([100, 200, 300]);
  });

  it('mergeSortedPoints appends strictly newer points without duplicates', () => {
    const existing = [makePoint(100), makePoint(101)];
    const incoming = [makePoint(102), makePoint(103), makePoint(103)];
    const merged = mergeSortedPoints(existing, incoming);
    expect(merged.map((p) => p.timestamp)).toEqual([100, 101, 102, 103]);
  });

  it('mergeSortedPoints handles overlapping/out-of-order incoming points', () => {
    const existing = [makePoint(100), makePoint(102), makePoint(104)];
    const incoming = [makePoint(103), makePoint(102), makePoint(101)];
    const merged = mergeSortedPoints(existing, incoming);
    expect(merged.map((p) => p.timestamp)).toEqual([100, 101, 102, 103, 104]);
  });
});

describe('fetchIncrementalHistoricalTelemetry', () => {
  beforeEach(async () => {
    await clearTelemetryCache();
  });

  it('loads full window once and only fetches right-edge delta while pruning left edge', async () => {
    const fetcher = vi.fn(async (_deviceId: string, startMs: number, endMs: number) => {
      const s = Math.floor(startMs / 1000);
      const e = Math.floor(endMs / 1000);
      const out: Telemetry[] = [];
      for (let t = s; t <= e; t += 10) {
        out.push(makePoint(t));
      }
      return out;
    });

    // Initial cold load: [1000, 1100]
    const first = await fetchIncrementalHistoricalTelemetry(
      'solar-mon-prod',
      1000 * 1000,
      1100 * 1000,
      86400,
      fetcher
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenLastCalledWith('solar-mon-prod', 1000 * 1000, 1100 * 1000, 86400);
    expect(first[0]?.timestamp).toBe(1000);
    expect(first[first.length - 1]?.timestamp).toBe(1100);

    // Slide window forward by 30s: [1030, 1130]
    const second = await fetchIncrementalHistoricalTelemetry(
      'solar-mon-prod',
      1030 * 1000,
      1130 * 1000,
      86400,
      fetcher
    );
    expect(fetcher).toHaveBeenCalledTimes(2);
    // Only queries after latestSec (1100 + 1 = 1101)
    expect(fetcher).toHaveBeenLastCalledWith('solar-mon-prod', 1101 * 1000, 1130 * 1000, 86400);
    // Left edge pruned (< 1030), right edge appended up to 1121/1130
    expect(second[0]?.timestamp).toBe(1030);
    expect(second[second.length - 1]?.timestamp).toBe(1121);
  });

  it('skips network fetch when cached latestSec already covers endSec', async () => {
    const fetcher = vi.fn(async () => [makePoint(1000), makePoint(1050), makePoint(1100)]);

    await fetchIncrementalHistoricalTelemetry(
      'solar-mon-prod',
      1000 * 1000,
      1100 * 1000,
      86400,
      fetcher
    );
    expect(fetcher).toHaveBeenCalledTimes(1);

    const cached = await fetchIncrementalHistoricalTelemetry(
      'solar-mon-prod',
      1010 * 1000,
      1100 * 1000,
      86400,
      fetcher
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(cached.map((p) => p.timestamp)).toEqual([1050, 1100]);
  });

  it('resets and refetches when cached data is completely older than the new window', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce([makePoint(1000), makePoint(1050)])
      .mockResolvedValueOnce([makePoint(5000), makePoint(5050)]);

    await fetchIncrementalHistoricalTelemetry(
      'solar-mon-prod',
      1000 * 1000,
      1100 * 1000,
      86400,
      fetcher
    );

    const refreshed = await fetchIncrementalHistoricalTelemetry(
      'solar-mon-prod',
      4900 * 1000,
      5100 * 1000,
      86400,
      fetcher
    );
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenLastCalledWith('solar-mon-prod', 4900 * 1000, 5100 * 1000, 86400);
    expect(refreshed.map((p) => p.timestamp)).toEqual([5000, 5050]);
  });
});
