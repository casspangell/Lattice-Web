"use client";

import { useEffect, useState } from "react";
import { ensureProductsTableRecords, subscribeToProducts } from "@/lib/products";
import { getFirestoreErrorMessage } from "@/lib/errors";
import type { Product } from "@/types";

export function useProducts(uid: string | undefined) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      return;
    }

    const unsubscribe = subscribeToProducts(
      uid,
      (nextProducts) => {
        setProducts(nextProducts);
        setError(null);
        setLoading(false);
        void ensureProductsTableRecords(uid, nextProducts).catch(() => {
          // The catalog can still load if a products table write is delayed.
        });
      },
      (loadError) => {
        setError(getFirestoreErrorMessage(loadError));
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [uid]);

  return { products, loading, error };
}
