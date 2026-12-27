"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useServerInsertedHTML } from "next/navigation";
import { applyTheme, getStoredTheme } from "@/lib/theme";

const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("lattice-theme");if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);document.documentElement.style.colorScheme=t;}}catch(e){}})()`;

export function ThemeProvider({ children }: { children: ReactNode }) {
  const inserted = useRef(false);

  useServerInsertedHTML(() => {
    if (inserted.current) {
      return null;
    }

    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
  });

  useLayoutEffect(() => {
    applyTheme(getStoredTheme());
  }, []);

  return children;
}
