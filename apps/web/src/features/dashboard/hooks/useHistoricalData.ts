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
    staleTime: 0,
    gcTime: 10 * 60 * 1000,
    refetchInterval: 30 * 1000, // poll every 30s for live updates
    refetchOnWindowFocus: true,
  });
}