"use client";

import { useEffect, useState } from "react";
import { subscribeToProductCategories } from "@/lib/productCategories";
import { getFirestoreErrorMessage } from "@/lib/errors";
import type { ProductCategory } from "@/types";

export function useProductCategories(uid: string | undefined) {
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      return;
    }

    const unsubscribe = subscribeToProductCategories(
      uid,
      (nextCategories) => {
        setCategories(nextCategories);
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

  return { categories, loading, error };
}
