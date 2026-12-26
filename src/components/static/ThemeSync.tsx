"use client";

import { useEffect } from "react";
import { applyTheme } from "@/libs/funcs/themeDetection";
import { useTheme } from "@/libs/funcs/useTheme";

export function ThemeSync() {
  const theme = useTheme();

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return null;
}
