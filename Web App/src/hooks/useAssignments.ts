"use client";

import { useEffect, useState } from "react";
import { subscribeToAssignments } from "@/lib/assignments";
import { getFirestoreErrorMessage } from "@/lib/errors";
import type { Assignment } from "@/types";

export function useAssignments(uid: string | undefined) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      return;
    }

    const unsubscribe = subscribeToAssignments(
      uid,
      (nextAssignments) => {
        setAssignments(nextAssignments);
        setError(null);
        setLoading(false);
      },
      (loadError) => {
        setError(getFirestoreErrorMessage(loadError));
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [uid]);

  return { assignments, loading, error };
}
