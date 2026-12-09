import { describe, expect, it } from 'vitest';
import { buildDeviceStatusSeries } from './deviceStatusSeries';

describe('buildDeviceStatusSeries', () => {
  it('compacta un tramo continuo online a sus extremos y lo extiende hasta ahora', () => {
    const ts = Array.from({ length: 31 }, (_, i) => 1000 + i);
    expect(buildDeviceStatusSeries(ts, 1040)).toEqual([
      { timestamp: 1000, online: 1 },
      { timestamp: 1030, online: 1 },
      { timestamp: 1040, online: 1 },
    ]);
  });

  it('marca offline desde que vence el timeout hasta la siguiente muestra', () => {
    expect(buildDeviceStatusSeries([1000, 1001, 1500, 1501], 1502)).toEqual([
      { timestamp: 1000, online: 1 },
      { timestamp: 1001, online: 1 },
      { timestamp: 1061, online: 0 },
      { timestamp: 1500, online: 0 },
      { timestamp: 1500, online: 1 },
      { timestamp: 1501, online: 1 },
      { timestamp: 1502, online: 1 },
    ]);
  });

  it('termina en offline si la última muestra es antigua', () => {
    expect(buildDeviceStatusSeries([1000, 1001], 2000)).toEqual([
      { timestamp: 1000, online: 1 },
      { timestamp: 1001, online: 1 },
      { timestamp: 1061, online: 0 },
      { timestamp: 2000, online: 0 },
    ]);
  });

  it('devuelve vacío sin datos', () => {
    expect(buildDeviceStatusSeries([], 2000)).toEqual([]);
  });
});
