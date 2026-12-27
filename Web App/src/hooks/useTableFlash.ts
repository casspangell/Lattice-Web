"use client";

import { useCallback, useState } from "react";

export function useTableFlash() {
  const [flashKey, setFlashKey] = useState(0);

  const flashTable = useCallback(() => {
    setFlashKey((key) => key + 1);
  }, []);

  return { flashKey, flashTable };
}
