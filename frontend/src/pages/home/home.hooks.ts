import { useState, useEffect, useCallback, useRef } from 'react';
import { HomeService } from './home.service';
import type { DashboardData } from './home.types';

const EMPTY_DATA: DashboardData = {
  stats: { activeIncidents: 0, totalResources: 0, criticalAlarms: 0, inventoryValue: 0 },
  alarms: [],
  usage: [],
  trends: [],
  availability: [],
  volume: [],
};

export const useDashboardData = (range: string) => {
  const [data, setData] = useState<DashboardData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchAll = useCallback(async () => {
    // Cancel any in-flight request
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      const [stats, alarms, usage, trends, availability, volume] = await Promise.all([
        HomeService.getStats(range),
        HomeService.getAlarms(range),
        HomeService.getUsage(range),
        HomeService.getTrends(range),
        HomeService.getAvailability(range),
        HomeService.getVolume(range),
      ]);

      setData({ stats, alarms, usage, trends, availability, volume });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError('Failed to load dashboard data. Please try again.');
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchAll();
    return () => abortRef.current?.abort();
  }, [fetchAll]);

  return { data, loading, error, refetch: fetchAll };
};
