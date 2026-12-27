"use client";

import { useCallback, useEffect, useState } from "react";
import { getDashboardStats, getRecentActivity } from "@/lib/firestore";
import { getFirestoreErrorMessage } from "@/lib/errors";
import type { ActivityItem, DashboardStats } from "@/types";

const EMPTY_STATS: DashboardStats = {
  totalClients: 0,
  activeClients: 0,
  totalProducts: 0,
  totalAssignments: 0,
  activeAssignments: 0,
};

export function useDashboardData(uid: string | undefined) {
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!uid) {
      setStats(EMPTY_STATS);
      setActivity([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [nextStats, nextActivity] = await Promise.all([
        getDashboardStats(uid),
        getRecentActivity(uid),
      ]);

      setStats(nextStats);
      setActivity(nextActivity);
    } catch (loadError) {
      setError(getFirestoreErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    if (!uid) {
      return;
    }

    let cancelled = false;

    Promise.all([getDashboardStats(uid), getRecentActivity(uid)])
      .then(([nextStats, nextActivity]) => {
        if (cancelled) {
          return;
        }

        setStats(nextStats);
        setActivity(nextActivity);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(getFirestoreErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [uid]);

  return { stats, activity, loading, error, reload: load };
}
