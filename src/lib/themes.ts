import { ThemeId } from "./types";

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  swatches: {
    bg: string;
    surface: string;
    text: string;
    accent: string;
    secondary: string;
  };
}

export const THEMES: ThemeMeta[] = [
  {
    id: "polarsteps-classic",
    name: "Polarsteps Classic",
    subtitle: "Warm paper & crimson",
    isDark: false,
    swatches: {
      bg: "#FAF9F6",
      surface: "#FFFFFF",
      text: "#1B2A4A",
      accent: "#E63946",
      secondary: "#1D3557",
    },
  },
  {
    id: "alpine-pine",
    name: "Alpine Pine",
    subtitle: "Crisp mist & forest",
    isDark: false,
    swatches: {
      bg: "#F4F7F5",
      surface: "#FFFFFF",
      text: "#162E23",
      accent: "#2D6A4F",
      secondary: "#40916C",
    },
  },
  {
    id: "amalfi-coast",
    name: "Amalfi Coast",
    subtitle: "Sunlit limestone & sea",
    isDark: false,
    swatches: {
      bg: "#FDFBF7",
      surface: "#FFFFFF",
      text: "#0D2B45",
      accent: "#0077B6",
      secondary: "#E07A5F",
    },
  },
  {
    id: "desert-terracotta",
    name: "Desert Terracotta",
    subtitle: "Sandstone & clay",
    isDark: false,
    swatches: {
      bg: "#FAF6F0",
      surface: "#FFFFFF",
      text: "#3D2C2E",
      accent: "#C85A32",
      secondary: "#E09F3E",
    },
  },
  {
    id: "midnight-atlas",
    name: "Midnight Atlas",
    subtitle: "Deep slate & sky",
    isDark: true,
    swatches: {
      bg: "#0F172A",
      surface: "#1E293B",
      text: "#F8FAFC",
      accent: "#38BDF8",
      secondary: "#F59E0B",
    },
  },
];

export const DEFAULT_THEME: ThemeId = "polarsteps-classic";
export const THEME_STORAGE_KEY = "trek-theme";

export function isValidThemeId(value: string | null | undefined): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}
