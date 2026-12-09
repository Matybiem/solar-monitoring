import { useQuery } from '@tanstack/react-query';
import { fetchIncrementalHistoricalTelemetry } from '@/features/dashboard/api/telemetry';

export interface UseHistoricalDataOptions {
  deviceId: string;
  startMs: number;
  endMs: number;
  limit?: number;
  enabled?: boolean;
}

export function useHistoricalData({
  deviceId,
  startMs,
  endMs,
  limit = 86400, // 24 h a 1 s de muestreo (24 × 3600 = 86400)
  enabled = true,
}: UseHistoricalDataOptions) {
  return useQuery({
    queryKey: ['telemetry-history', deviceId, limit],
    queryFn: () => fetchIncrementalHistoricalTelemetry(deviceId, startMs, endMs, limit),
    enabled: enabled && deviceId.length > 0 && startMs > 0,
    staleTime: 0,
    gcTime: 10 * 60 * 1000,
    refetchInterval: 30 * 1000, // poll every 30s for edge delta updates
    refetchOnWindowFocus: true,
  });
}