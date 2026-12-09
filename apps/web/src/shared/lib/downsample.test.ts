import { describe, expect, it } from 'vitest';
import { downsampleMinMax } from './downsample';

interface SamplePoint {
  ts: number;
  power: number;
  voltage: number;
}

function generateSeries(count: number): SamplePoint[] {
  const out: SamplePoint[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      ts: 1000 + i,
      power: Math.sin(i / 20) * 10 + (i === 5000 ? 99 : 0) + (i === 12000 ? -55 : 0),
      voltage: 12 + Math.cos(i / 50) * 1.5 + (i === 8000 ? 18 : 0),
    });
  }
  return out;
}

describe('downsampleMinMax', () => {
  it('returns input unchanged when length <= maxPoints', () => {
    const pts = generateSeries(50);
    const result = downsampleMinMax(pts, 100, [(p) => p.power]);
    expect(result).toBe(pts);
  });

  it('caps output at maxPoints while preserving endpoints and extreme peaks/valleys', () => {
    const pts = generateSeries(20000);
    const result = downsampleMinMax(pts, 2000, [(p) => p.power]);

    expect(result.length).toBeLessThanOrEqual(2000);
    expect(result[0]).toBe(pts[0]);
    expect(result[result.length - 1]).toBe(pts[pts.length - 1]);

    // Chronological order preserved
    for (let i = 1; i < result.length; i++) {
      expect(result[i]!.ts).toBeGreaterThan(result[i - 1]!.ts);
    }

    // Global max and min spikes preserved
    expect(result.some((p) => p.ts === 1000 + 5000)).toBe(true);
    expect(result.some((p) => p.ts === 1000 + 12000)).toBe(true);
  });

  it('supports multiple extractors (e.g. battery voltage + current) within maxPoints cap', () => {
    const pts = generateSeries(15000);
    const result = downsampleMinMax(pts, 1500, [(p) => p.power, (p) => p.voltage]);

    expect(result.length).toBeLessThanOrEqual(1500);
    expect(result.some((p) => p.ts === 1000 + 5000)).toBe(true);
    expect(result.some((p) => p.ts === 1000 + 8000)).toBe(true);
  });
});
