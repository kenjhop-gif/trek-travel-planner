"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  DEFAULT_FONT_PACK,
  DEFAULT_THEME,
  FONT_PACK_STORAGE_KEY,
  FontPackId,
  isValidFontPackId,
  isValidThemeId,
  THEME_STORAGE_KEY,
  THEMES,
} from "@/lib/themes";
import { ThemeId } from "@/lib/types";

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  fontPack: FontPackId;
  setFontPack: (fontPack: FontPackId) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);
  const [fontPack, setFontPackState] = useState<FontPackId>(DEFAULT_FONT_PACK);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (isValidThemeId(saved)) {
        setThemeState(saved);
        document.documentElement.setAttribute("data-theme", saved);
      } else {
        document.documentElement.setAttribute("data-theme", DEFAULT_THEME);
      }

      const savedFont = window.localStorage.getItem(FONT_PACK_STORAGE_KEY);
      if (isValidFontPackId(savedFont)) {
        setFontPackState(savedFont);
        document.documentElement.setAttribute("data-font-pack", savedFont);
      } else {
        document.documentElement.setAttribute("data-font-pack", DEFAULT_FONT_PACK);
      }
    } catch {
      document.documentElement.setAttribute("data-theme", DEFAULT_THEME);
      document.documentElement.setAttribute("data-font-pack", DEFAULT_FONT_PACK);
    }
  }, []);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const setFontPack = useCallback((next: FontPackId) => {
    setFontPackState(next);
    document.documentElement.setAttribute("data-font-pack", next);
    try {
      window.localStorage.setItem(FONT_PACK_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const currentMeta = THEMES.find((t) => t.id === theme) ?? THEMES[0];

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, fontPack, setFontPack, isDark: currentMeta.isDark }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
