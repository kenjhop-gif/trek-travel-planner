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

export type FontPackId =
  | "editorial-serif"
  | "classic-magazine"
  | "modern-geometric"
  | "warm-humanist";

export interface FontPackMeta {
  id: FontPackId;
  name: string;
  subtitle: string;
  headingSample: string;
  bodySample: string;
}

export const FONT_PACKS: FontPackMeta[] = [
  {
    id: "editorial-serif",
    name: "Editorial Serif",
    subtitle: "Fraunces + Plus Jakarta Sans",
    headingSample: "Fraunces",
    bodySample: "Plus Jakarta Sans",
  },
  {
    id: "classic-magazine",
    name: "Classic Magazine",
    subtitle: "Playfair Display + Inter",
    headingSample: "Playfair Display",
    bodySample: "Inter",
  },
  {
    id: "modern-geometric",
    name: "Modern Studio",
    subtitle: "Space Grotesk + DM Sans",
    headingSample: "Space Grotesk",
    bodySample: "DM Sans",
  },
  {
    id: "warm-humanist",
    name: "Literary Journal",
    subtitle: "Lora + Source Sans 3",
    headingSample: "Lora",
    bodySample: "Source Sans 3",
  },
];

export const DEFAULT_FONT_PACK: FontPackId = "editorial-serif";
export const FONT_PACK_STORAGE_KEY = "trek-font-pack";

export function isValidFontPackId(
  value: string | null | undefined
): value is FontPackId {
  return FONT_PACKS.some((f) => f.id === value);
}
