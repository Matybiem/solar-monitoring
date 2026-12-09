import type { Telemetry } from '@solar/firebase-types';

const DB_NAME = 'solar-monitoring-telemetry-cache';
const DB_VERSION = 1;
const BUCKETS_STORE = 'buckets';
const META_STORE = 'meta';
const HOUR_SECONDS = 3600;

interface HourBucketRecord {
  key: string;
  deviceId: string;
  hourEpoch: number;
  points: Telemetry[];
}

export interface CacheMetaRecord {
  deviceId: string;
  coveredFromSec: number;
  latestSec: number;
  updatedAtMs: number;
}

export interface CachedSeries {
  points: Telemetry[];
  coveredFromSec: number;
  latestSec: number;
}

const memoryCache = new Map<string, CachedSeries>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function makeBucketKey(deviceId: string, hourEpoch: number): string {
  return `${deviceId}:${hourEpoch}`;
}

export function getHourEpoch(timestampSec: number): number {
  return Math.floor(timestampSec / HOUR_SECONDS);
}

/**
 * Binary-search lower bound: first index where `points[idx].timestamp >= targetSec`.
 */
function lowerBound(points: readonly Telemetry[], targetSec: number): number {
  let lo = 0;
  let hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const item = points[mid];
    if (item && item.timestamp < targetSec) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/**
 * Binary-search upper bound: first index where `points[idx].timestamp > targetSec`.
 */
function upperBound(points: readonly Telemetry[], targetSec: number): number {
  let lo = 0;
  let hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const item = points[mid];
    if (item && item.timestamp <= targetSec) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/**
 * Trims a sorted Telemetry array to `[startSec, endSec]` without scanning the whole array.
 * Returns the original array reference when nothing was trimmed.
 */
export function pruneWindow(
  points: Telemetry[],
  startSec: number,
  endSec: number
): Telemetry[] {
  if (points.length === 0) return points;
  const startIdx = lowerBound(points, startSec);
  const endIdx = upperBound(points, endSec);
  if (startIdx === 0 && endIdx === points.length) {
    return points;
  }
  if (startIdx >= endIdx) {
    return [];
  }
  return points.slice(startIdx, endIdx);
}

/**
 * Merges sorted `incoming` points into sorted `existing` points, deduplicating by timestamp.
 * Uses an O(K) append fast-path when all incoming points are strictly newer than existing ones.
 */
export function mergeSortedPoints(
  existing: Telemetry[],
  incoming: Telemetry[]
): Telemetry[] {
  if (incoming.length === 0) return existing;

  const sortedIncoming = [...incoming].sort((a, b) => a.timestamp - b.timestamp);
  if (existing.length === 0) {
    const dedup = new Map<number, Telemetry>();
    for (const p of sortedIncoming) {
      dedup.set(p.timestamp, p);
    }
    return Array.from(dedup.values());
  }

  const lastExisting = existing[existing.length - 1];
  const firstIncoming = sortedIncoming[0];

  if (lastExisting && firstIncoming && firstIncoming.timestamp > lastExisting.timestamp) {
    const dedupedTail: Telemetry[] = [];
    let prevTs = lastExisting.timestamp;
    for (const p of sortedIncoming) {
      if (p.timestamp === prevTs && dedupedTail.length > 0) {
        dedupedTail[dedupedTail.length - 1] = p;
      } else {
        dedupedTail.push(p);
        prevTs = p.timestamp;
      }
    }
    return existing.concat(dedupedTail);
  }

  const merged = new Map<number, Telemetry>();
  for (const p of existing) {
    merged.set(p.timestamp, p);
  }
  for (const p of sortedIncoming) {
    merged.set(p.timestamp, p);
  }
  return Array.from(merged.values()).sort((a, b) => a.timestamp - b.timestamp);
}

function groupByHourBucket(points: readonly Telemetry[]): Map<number, Telemetry[]> {
  const grouped = new Map<number, Telemetry[]>();
  for (const point of points) {
    const hourEpoch = getHourEpoch(point.timestamp);
    const list = grouped.get(hourEpoch);
    if (list) {
      list.push(point);
    } else {
      grouped.set(hourEpoch, [point]);
    }
  }
  return grouped;
}

function openTelemetryDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(BUCKETS_STORE)) {
          const buckets = db.createObjectStore(BUCKETS_STORE, { keyPath: 'key' });
          buckets.createIndex('by_device', 'deviceId', { unique: false });
        }
        if (!db.objectStoreNames.contains(META_STORE)) {
          db.createObjectStore(META_STORE, { keyPath: 'deviceId' });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function waitForTransaction(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function readFromIdb(
  deviceId: string,
  startSec: number,
  endSec: number
): Promise<CachedSeries | null> {
  const db = await openTelemetryDb();
  if (!db) return null;

  try {
    const minHour = getHourEpoch(startSec);
    const maxHour = getHourEpoch(endSec);

    const tx = db.transaction([BUCKETS_STORE, META_STORE], 'readonly');
    const metaStore = tx.objectStore(META_STORE);
    const bucketsStore = tx.objectStore(BUCKETS_STORE);
    const deviceIndex = bucketsStore.index('by_device');

    const [meta, records] = await Promise.all([
      idbRequest<CacheMetaRecord | undefined>(metaStore.get(deviceId)),
      idbRequest<HourBucketRecord[]>(deviceIndex.getAll(IDBKeyRange.only(deviceId))),
    ]);

    if (!meta || records.length === 0) {
      return meta
        ? { points: [], coveredFromSec: meta.coveredFromSec, latestSec: meta.latestSec }
        : null;
    }

    const validRecords = records
      .filter((r) => r.hourEpoch >= minHour && r.hourEpoch <= maxHour)
      .sort((a, b) => a.hourEpoch - b.hourEpoch);

    const rawPoints: Telemetry[] = [];
    for (const record of validRecords) {
      rawPoints.push(...record.points);
    }

    const sortedPoints = mergeSortedPoints([], rawPoints);
    const pruned = pruneWindow(sortedPoints, startSec, endSec);

    return {
      points: pruned,
      coveredFromSec: meta.coveredFromSec,
      latestSec: meta.latestSec,
    };
  } catch {
    return null;
  }
}

async function persistBucketsToIdb(
  deviceId: string,
  touchedBuckets: Map<number, Telemetry[]>,
  expiredBeforeHour: number,
  meta: CacheMetaRecord
): Promise<void> {
  const db = await openTelemetryDb();
  if (!db) return;

  try {
    const tx = db.transaction([BUCKETS_STORE, META_STORE], 'readwrite');
    const bucketsStore = tx.objectStore(BUCKETS_STORE);
    const metaStore = tx.objectStore(META_STORE);

    // Delete expired hourly buckets outside the sliding 24h window.
    const deviceIndex = bucketsStore.index('by_device');
    const existingRecords = await idbRequest<HourBucketRecord[]>(
      deviceIndex.getAll(IDBKeyRange.only(deviceId))
    );
    for (const record of existingRecords) {
      if (record.hourEpoch < expiredBeforeHour) {
        bucketsStore.delete(record.key);
      }
    }

    for (const [hourEpoch, points] of touchedBuckets.entries()) {
      bucketsStore.put({
        key: makeBucketKey(deviceId, hourEpoch),
        deviceId,
        hourEpoch,
        points,
      } satisfies HourBucketRecord);
    }

    metaStore.put(meta);
    await waitForTransaction(tx);
  } catch {
    // Graceful degradation: memory cache remains authoritative for this session.
  }
}

/**
 * Loads the cached series for `deviceId` (from L1 memory or L2 IndexedDB),
 * trimmed to `[startSec, endSec]`.
 */
export async function loadCachedSeries(
  deviceId: string,
  startSec: number,
  endSec: number
): Promise<CachedSeries | null> {
  const inMemory = memoryCache.get(deviceId);
  if (inMemory) {
    const pruned = pruneWindow(inMemory.points, startSec, endSec);
    if (pruned !== inMemory.points) {
      const updated: CachedSeries = {
        points: pruned,
        coveredFromSec: Math.max(inMemory.coveredFromSec, startSec),
        latestSec: inMemory.latestSec,
      };
      memoryCache.set(deviceId, updated);
      return updated;
    }
    return inMemory;
  }

  const fromIdb = await readFromIdb(deviceId, startSec, endSec);
  if (fromIdb) {
    memoryCache.set(deviceId, fromIdb);
  }
  return fromIdb;
}

/**
 * Applies edge updates (`incoming` points) onto the cached window, trims points older than
 * `startSec`, and persists only the touched hourly buckets + expired bucket cleanup to IndexedDB.
 */
export async function updateSlidingCache(options: {
  deviceId: string;
  incoming: Telemetry[];
  startSec: number;
  endSec: number;
  coveredFromSec: number;
  replaceAll?: boolean;
}): Promise<CachedSeries> {
  const { deviceId, incoming, startSec, endSec, coveredFromSec, replaceAll = false } = options;
  const current = replaceAll ? undefined : memoryCache.get(deviceId);

  const trimmedExisting = current
    ? pruneWindow(current.points, startSec, endSec)
    : [];
  const nextPoints = pruneWindow(
    mergeSortedPoints(trimmedExisting, incoming),
    startSec,
    endSec
  );

  const lastPoint = nextPoints[nextPoints.length - 1];
  const latestSec = lastPoint
    ? Math.max(current?.latestSec ?? 0, lastPoint.timestamp)
    : Math.max(current?.latestSec ?? 0, endSec);

  const nextSeries: CachedSeries = {
    points: nextPoints,
    coveredFromSec: Math.max(coveredFromSec, startSec),
    latestSec,
  };
  memoryCache.set(deviceId, nextSeries);

  // Only re-write the hourly buckets affected by incoming points (or all buckets on full reset).
  const pointsByHour = groupByHourBucket(nextPoints);
  const touchedBuckets = new Map<number, Telemetry[]>();

  if (replaceAll || !current) {
    for (const [hourEpoch, pts] of pointsByHour.entries()) {
      touchedBuckets.set(hourEpoch, pts);
    }
  } else {
    const touchedHours = new Set<number>();
    for (const p of incoming) {
      touchedHours.add(getHourEpoch(p.timestamp));
    }
    for (const hourEpoch of touchedHours) {
      const pts = pointsByHour.get(hourEpoch);
      if (pts) {
        touchedBuckets.set(hourEpoch, pts);
      }
    }
  }

  const expiredBeforeHour = getHourEpoch(startSec);
  const didTrimLeft = current ? trimmedExisting !== current.points : false;

  if (replaceAll || touchedBuckets.size > 0 || didTrimLeft || !current) {
    await persistBucketsToIdb(deviceId, touchedBuckets, expiredBeforeHour, {
      deviceId,
      coveredFromSec: nextSeries.coveredFromSec,
      latestSec: nextSeries.latestSec,
      updatedAtMs: Date.now(),
    });
  }

  return nextSeries;
}

export async function clearTelemetryCache(deviceId?: string): Promise<void> {
  if (deviceId) {
    memoryCache.delete(deviceId);
  } else {
    memoryCache.clear();
  }

  const db = await openTelemetryDb();
  if (!db) return;

  try {
    const tx = db.transaction([BUCKETS_STORE, META_STORE], 'readwrite');
    const bucketsStore = tx.objectStore(BUCKETS_STORE);
    const metaStore = tx.objectStore(META_STORE);

    if (!deviceId) {
      bucketsStore.clear();
      metaStore.clear();
    } else {
      const deviceIndex = bucketsStore.index('by_device');
      const records = await idbRequest<HourBucketRecord[]>(
        deviceIndex.getAll(IDBKeyRange.only(deviceId))
      );
      for (const record of records) {
        bucketsStore.delete(record.key);
      }
      metaStore.delete(deviceId);
    }
    await waitForTransaction(tx);
  } catch {
    // Ignore IDB cleanup failures.
  }
}
