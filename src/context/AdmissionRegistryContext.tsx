import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  getAdmissionSourceRecord,
  mergeAdmissionSourceRegistry,
} from '../data/admissionSourceRegistry';
import {
  isAdmissionRegistryRemoteConfigured,
  loadPublishedAdmissionRegistry,
} from '../lib/admissionRegistry';
import type { AdmissionSourceRegistryRecord } from '../types/admissionSourceRegistry';

export type AdmissionRegistryStatus = 'loading' | 'ready' | 'fallback';

type AdmissionRegistryContextValue = {
  records: readonly AdmissionSourceRegistryRecord[];
  status: AdmissionRegistryStatus;
  rejectedRowCount: number;
  getRecord: (programmeId: string, targetCycle?: number) => AdmissionSourceRegistryRecord | null;
  isLiveRecord: (record: AdmissionSourceRegistryRecord) => boolean;
  refresh: () => void;
};

const AdmissionRegistryContext = createContext<AdmissionRegistryContextValue | null>(null);

export const AdmissionRegistryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const remoteConfigured = isAdmissionRegistryRemoteConfigured();
  const [liveRecords, setLiveRecords] = useState<AdmissionSourceRegistryRecord[]>([]);
  const [status, setStatus] = useState<AdmissionRegistryStatus>(
    remoteConfigured ? 'loading' : 'fallback',
  );
  const [rejectedRowCount, setRejectedRowCount] = useState(0);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!remoteConfigured) return undefined;
    const controller = new AbortController();
    void loadPublishedAdmissionRegistry({ signal: controller.signal })
      .then(result => {
        if (controller.signal.aborted) return;
        setLiveRecords(result.records);
        setRejectedRowCount(result.rejectedCount);
        setStatus(result.records.length > 0 ? 'ready' : 'fallback');
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setLiveRecords([]);
        setRejectedRowCount(0);
        setStatus('fallback');
      });
    return () => controller.abort();
  }, [remoteConfigured, revision]);

  const records = useMemo(() => mergeAdmissionSourceRegistry(liveRecords), [liveRecords]);
  const liveIds = useMemo(() => new Set(liveRecords.map(record => record.id)), [liveRecords]);
  const getRecord = useCallback((programmeId: string, targetCycle?: number) => (
    getAdmissionSourceRecord(programmeId, targetCycle, records)
  ), [records]);
  const isLiveRecord = useCallback(
    (record: AdmissionSourceRegistryRecord) => liveIds.has(record.id),
    [liveIds],
  );
  const refresh = useCallback(() => setRevision(current => current + 1), []);

  const value = useMemo<AdmissionRegistryContextValue>(() => ({
    records,
    status,
    rejectedRowCount,
    getRecord,
    isLiveRecord,
    refresh,
  }), [getRecord, isLiveRecord, records, refresh, rejectedRowCount, status]);

  return (
    <AdmissionRegistryContext.Provider value={value}>
      {children}
    </AdmissionRegistryContext.Provider>
  );
};

export function useAdmissionRegistry() {
  const context = useContext(AdmissionRegistryContext);
  if (!context) throw new Error('useAdmissionRegistry must be used within AdmissionRegistryProvider');
  return context;
}
