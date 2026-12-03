import { ref, onValue, query, orderByKey, limitToLast, DataSnapshot } from 'firebase/database';
import { useEffect, useRef, useState } from 'react';
import type { Telemetry } from '@solar/firebase-types';
import { database } from './firebase';

const TELEMETRY_PATH = 'telemetry';
const STALENESS_MS = 60000;
const CHECK_INTERVAL_MS = 2000;

interface UseTelemetryResult {
  telemetry: Telemetry | null;
  loading: boolean;
  error: string | null;
  isOnline: boolean;
}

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

export function useTelemetry(): UseTelemetryResult {
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(false);
  const telemetryRef = useRef<Telemetry | null>(null);

  useEffect(() => {
    telemetryRef.current = telemetry;
  }, [telemetry]);

  const setOnlineFromTelemetry = (data: Telemetry | null) => {
    if (!data || data.timestamp == null) {
      setIsOnline(false);
      return;
    }
    const dataMs = data.timestamp * 1000;
    setIsOnline(Date.now() - dataMs <= STALENESS_MS);
  };

  useEffect(() => {
    const telemetryRefNode = ref(database, TELEMETRY_PATH);
    const latestQuery = query(telemetryRefNode, orderByKey(), limitToLast(1));

    const unsubscribe = onValue(
      latestQuery,
      (snapshot: DataSnapshot) => {
        const snap = snapshot.val();
        if (!snap) {
          setTelemetry(null);
          setLoading(false);
          setError(null);
          setOnlineFromTelemetry(null);
          return;
        }

        setLoading(false);
        setError(null);

        const all = flattenTelemetry(snap);
        if (all.length === 0) {
          setTelemetry(null);
          setOnlineFromTelemetry(null);
          return;
        }

        all.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
        const latestTelemetry = all[0] ?? null;
        setTelemetry(latestTelemetry);
        setOnlineFromTelemetry(latestTelemetry);
      },
      (err) => {
        setError(err.message || 'Failed to listen for telemetry');
        setLoading(false);
        setOnlineFromTelemetry(null);
      }
    );

    const interval = setInterval(() => {
      setOnlineFromTelemetry(telemetryRef.current);
    }, CHECK_INTERVAL_MS);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  return { telemetry, loading, error, isOnline };
}

export type { Telemetry };