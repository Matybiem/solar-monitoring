import { useQuery } from '@tanstack/react-query';
import { fetchHistoricalTelemetry } from '@/features/dashboard/api/telemetry';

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
  limit = 1000,
  enabled = true,
}: UseHistoricalDataOptions) {
  return useQuery({
    queryKey: ['telemetry-history', deviceId, startMs, endMs, limit],
    queryFn: () => fetchHistoricalTelemetry(deviceId, startMs, endMs, limit),
    enabled: enabled && deviceId.length > 0 && startMs > 0 && endMs > startMs,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}