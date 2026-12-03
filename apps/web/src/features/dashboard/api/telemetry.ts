import { ref, query, orderByKey, startAt, endAt, limitToLast, get, DataSnapshot } from 'firebase/database';
import { database } from '@/shared/lib/firebase';
import type { Telemetry } from '@solar/firebase-types';

const TELEMETRY_PATH = 'telemetry';
const DEFAULT_LIMIT = 1000;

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
