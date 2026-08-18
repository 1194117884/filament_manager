import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import * as repo from '@/db/repository';
import { useDb } from '@/hooks/use-db';
import type {
  Consumption,
  ConsumptionWithSpool,
  FarmSettings,
  LabelTemplate,
  MarkerWithActiveSpool,
  MarkerWithBindings,
  Spool,
  SpoolStatus,
  Stats,
} from '@/types';

// 這些 hook 在畫面獲得焦點時自動重載，並對外暴露 reload() 供「操作完成後立即刷新」。

export function useFarmSettings() {
  const db = useDb();
  const [farm, setFarm] = useState<FarmSettings | null>(null);

  const reload = useCallback(async () => {
    setFarm(await repo.ensureFarmSettings(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { farm, reload };
}

export function useSpools(status?: SpoolStatus) {
  const db = useDb();
  const [spools, setSpools] = useState<Spool[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setSpools(await repo.listSpools(db, status));
    setLoading(false);
  }, [db, status]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { spools, loading, reload };
}

export function useSpool(id: string) {
  const db = useDb();
  const [spool, setSpool] = useState<Spool | null>(null);

  const reload = useCallback(async () => {
    setSpool(await repo.getSpool(db, id));
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { spool, reload };
}

export function useConsumptions(spoolId: string) {
  const db = useDb();
  const [consumptions, setConsumptions] = useState<Consumption[]>([]);

  const reload = useCallback(async () => {
    setConsumptions(await repo.listConsumptions(db, spoolId));
  }, [db, spoolId]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { consumptions, reload };
}

export function useConsumptionHistory(startDate: string, endDate: string) {
  const db = useDb();
  const [consumptions, setConsumptions] = useState<ConsumptionWithSpool[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setConsumptions(await repo.listConsumptionsByDateRange(db, startDate, endDate));
    setLoading(false);
  }, [db, startDate, endDate]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { consumptions, loading, reload };
}

export function useStats() {
  const db = useDb();
  const [stats, setStats] = useState<Stats | null>(null);

  const reload = useCallback(async () => {
    setStats(await repo.getStats(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { stats, reload };
}

export function useMarkers() {
  const db = useDb();
  const [markers, setMarkers] = useState<MarkerWithActiveSpool[]>([]);

  const reload = useCallback(async () => {
    setMarkers(await repo.listMarkersWithActiveSpool(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { markers, reload };
}

export function useLabelTemplates() {
  const db = useDb();
  const [templates, setTemplates] = useState<LabelTemplate[]>([]);

  const reload = useCallback(async () => {
    setTemplates(await repo.listLabelTemplates(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { templates, reload };
}

export function useMarker(markerId: string) {
  const db = useDb();
  const [marker, setMarker] = useState<MarkerWithBindings | null>(null);

  const reload = useCallback(async () => {
    setMarker(await repo.getMarkerWithBindings(db, markerId));
  }, [db, markerId]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { marker, reload };
}
