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
  limit = 2880, // 24 h a 30 s de polling (24 × 3600 ÷ 30 = 2880)
  enabled = true,
}: UseHistoricalDataOptions) {
  return useQuery({
    queryKey: ['telemetry-history', deviceId, startMs, limit],
    queryFn: () => fetchHistoricalTelemetry(deviceId, startMs, endMs, limit),
    enabled: enabled && deviceId.length > 0 && startMs > 0,
    staleTime: 0,
    gcTime: 10 * 60 * 1000,
    refetchInterval: 30 * 1000, // poll every 30s for live updates
    refetchOnWindowFocus: true,
  });
}