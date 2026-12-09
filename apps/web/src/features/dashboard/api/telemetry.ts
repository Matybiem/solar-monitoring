import { ref, query, orderByKey, startAt, endAt, limitToLast, get, DataSnapshot } from 'firebase/database';
import { database } from '@/shared/lib/firebase';
import type { Telemetry } from '@solar/firebase-types';
import { loadCachedSeries, updateSlidingCache } from './telemetryCache';

const TELEMETRY_PATH = 'telemetry';
const DEFAULT_LIMIT = 86400;
const LEFT_COVERAGE_TOLERANCE_SEC = 60;

const flattenTelemetry = (obj: unknown): Telemetry[] => {
  const out: Telemetry[] = [];
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return out;
  }
  const record = obj as Record<string, unknown>;
  if (record.timestamp != null) {
    out.push(record as unknown as Telemetry);
  } else {
    for (const value of Object.values(record)) {
      out.push(...flattenTelemetry(value));
    }
  }
  return out;
};

export async function fetchHistoricalTelemetry(
  deviceId: string,
  startMs: number,
  endMs: number,
  limit = DEFAULT_LIMIT
): Promise<Telemetry[]> {
  const telemetryRef = ref(database, TELEMETRY_PATH);
  // Firebase keys are Unix epoch SECONDS (from firmware time(NULL)), not milliseconds
  const startSec = Math.floor(startMs / 1000);
  const endSec = Math.floor(endMs / 1000);
  if (startSec > endSec || limit <= 0) {
    return [];
  }

  const historicalQuery = query(
    telemetryRef,
    orderByKey(),
    startAt(startSec.toString()),
    endAt(endSec.toString()),
    limitToLast(limit)
  );

  const snapshot: DataSnapshot = await get(historicalQuery);
  const root = snapshot.val();

  const all = flattenTelemetry(root);
  const deviceTelemetry = all
    .filter((t) => t.deviceId === deviceId)
    .filter((t) => typeof t.timestamp === 'number')
    .sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));

  return deviceTelemetry;
}

/**
 * Loads the 24h window from browser cache (memory + IndexedDB) and only fetches
 * missing edge ranges from Firebase, pruning expired points on the left edge.
 */
export async function fetchIncrementalHistoricalTelemetry(
  deviceId: string,
  startMs: number,
  endMs: number,
  limit = DEFAULT_LIMIT,
  fetcher: typeof fetchHistoricalTelemetry = fetchHistoricalTelemetry
): Promise<Telemetry[]> {
  const startSec = Math.floor(startMs / 1000);
  const endSec = Math.floor(endMs / 1000);
  if (startSec > endSec || limit <= 0) {
    return [];
  }

  const cached = await loadCachedSeries(deviceId, startSec, endSec);

  // Cold start or cache completely outside the current window -> single full fetch.
  if (!cached || cached.latestSec < startSec) {
    const fullData = await fetcher(deviceId, startMs, endMs, limit);
    const oldest = fullData[0];
    const coveredFromSec =
      fullData.length >= limit && oldest ? oldest.timestamp : startSec;

    const updated = await updateSlidingCache({
      deviceId,
      incoming: fullData,
      startSec,
      endSec,
      coveredFromSec,
      replaceAll: true,
    });
    return updated.points;
  }

  const oldestCached = cached.points[0]?.timestamp;
  const needsLeftBackfill =
    cached.coveredFromSec > startSec + LEFT_COVERAGE_TOLERANCE_SEC &&
    (!oldestCached || oldestCached > startSec + LEFT_COVERAGE_TOLERANCE_SEC);

  const leftEndSec = oldestCached ? oldestCached - 1 : cached.coveredFromSec - 1;
  const shouldFetchLeft = needsLeftBackfill && startSec <= leftEndSec;
  const shouldFetchRight = cached.latestSec < endSec;

  const [leftGap, rightDelta] = await Promise.all([
    shouldFetchLeft
      ? fetcher(deviceId, startSec * 1000, leftEndSec * 1000, limit)
      : Promise.resolve([] as Telemetry[]),
    shouldFetchRight
      ? fetcher(deviceId, (cached.latestSec + 1) * 1000, endMs, limit)
      : Promise.resolve([] as Telemetry[]),
  ]);

  const incoming =
    leftGap.length > 0 && rightDelta.length > 0
      ? [...leftGap, ...rightDelta]
      : leftGap.length > 0
        ? leftGap
        : rightDelta;

  const leftOldest = leftGap[0];
  const nextCoveredFromSec = shouldFetchLeft
    ? leftGap.length >= limit && leftOldest
      ? leftOldest.timestamp
      : startSec
    : Math.max(cached.coveredFromSec, startSec);

  const updated = await updateSlidingCache({
    deviceId,
    incoming,
    startSec,
    endSec,
    coveredFromSec: nextCoveredFromSec,
  });

  return updated.points;
}
