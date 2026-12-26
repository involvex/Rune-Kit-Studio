import { KIT_PRESETS } from "../data/tokens";
import { CustomTokenState, KitPreset } from "../types/rune";
import { contrastRatio } from "./testingChecks";

export type HarmonyMode =
  | "complementary"
  | "analogous"
  | "triadic"
  | "split-complementary"
  | "monochromatic";

export interface ThemePresetDefinition {
  id: string;
  name: string;
  description: string;
  seedHex: string;
  category: "modern" | "minimal" | "cyber" | "earth" | "classic";
  tokens: CustomTokenState;
}

export interface ContrastMetric {
  ratio: number;
  passAA: boolean;
  passAAA: boolean;
}

export interface ThemeContrastReport {
  lightTextOnSurface: ContrastMetric;
  lightAccentOnSurface: ContrastMetric;
  lightMutedOnSurface: ContrastMetric;
  darkTextOnSurface: ContrastMetric;
  darkAccentOnSurface: ContrastMetric;
  darkMutedOnSurface: ContrastMetric;
}

export interface SavedCustomTheme {
  id: string;
  name: string;
  savedAt: string;
  tokens: CustomTokenState;
}

export const SAVED_THEMES_STORAGE_KEY = "runekit-saved-themes";

// --- Color Conversion & Math Utilities ---

export function hexToRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace("#", "").trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;
  if (full.length !== 6) return [0, 0, 0];
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (n: number) =>
    clamp(n).toString(16).padStart(2, "0").toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToHsl(hex: string): [number, number, number] {
  const [rNorm, gNorm, bNorm] = hexToRgb(hex).map((c) => c / 255);
  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / d + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / d + 4;
        break;
    }
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

export function hslToHex(h: number, s: number, l: number): string {
  const hNorm = ((h % 360) + 360) % 360;
  const sNorm = Math.max(0, Math.min(100, s)) / 100;
  const lNorm = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((hNorm / 60) % 2) - 1));
  const m = lNorm - c / 2;
  let r1: number;
  let g1: number;
  let b1: number;

  if (hNorm >= 0 && hNorm < 60) {
    r1 = c;
    g1 = x;
    b1 = 0;
  } else if (hNorm >= 60 && hNorm < 120) {
    r1 = x;
    g1 = c;
    b1 = 0;
  } else if (hNorm >= 120 && hNorm < 180) {
    r1 = 0;
    g1 = c;
    b1 = x;
  } else if (hNorm >= 180 && hNorm < 240) {
    r1 = 0;
    g1 = x;
    b1 = c;
  } else if (hNorm >= 240 && hNorm < 300) {
    r1 = x;
    g1 = 0;
    b1 = c;
  } else {
    r1 = c;
    g1 = 0;
    b1 = x;
  }

  return rgbToHex((r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255);
}

// --- Algorithmic Theme Generator ---

export function generateThemeFromSeed(
  seedHex: string,
  options?: {
    harmony?: HarmonyMode;
    kitBase?: KitPreset;
    themeName?: string;
    radiusScale?: number;
    elevationDepth?: "flat" | "subtle" | "elevated";
    motionProfile?: "snappy" | "balanced" | "relaxed";
  },
): CustomTokenState {
  const [h, s] = hexToHsl(seedHex);
  const harmony = options?.harmony || "analogous";
  const kitBase = options?.kitBase || "palette";

  // Calculate secondary/accent hues based on harmony mode
  let accentH: number;
  switch (harmony) {
    case "complementary":
      accentH = (h + 180) % 360;
      break;
    case "analogous":
      accentH = (h + 30) % 360;
      break;
    case "triadic":
      accentH = (h + 120) % 360;
      break;
    case "split-complementary":
      accentH = (h + 150) % 360;
      break;
    case "monochromatic":
    default:
      accentH = h;
      break;
  }

  // Accent color with balanced saturation & lightness
  const accentHex = hslToHex(accentH, Math.max(65, Math.min(95, s)), 48);

  // Surface & Canvas Light tints influenced by seed hue
  const canvasLight = hslToHex(h, Math.min(18, Math.round(s * 0.2)), 96);
  const surfaceLight = hslToHex(h, Math.min(12, Math.round(s * 0.12)), 99);
  const borderLight = hslToHex(h, Math.min(22, Math.round(s * 0.25)), 88);
  const textLight = hslToHex(h, Math.min(25, Math.round(s * 0.3)), 10);
  const mutedLight = hslToHex(h, Math.min(18, Math.round(s * 0.2)), 38);

  // Surface & Canvas Dark shades with rich subtle tone
  const canvasDark = hslToHex(h, Math.min(30, Math.round(s * 0.35)), 6);
  const surfaceDark = hslToHex(h, Math.min(24, Math.round(s * 0.28)), 10);
  const borderDark = hslToHex(h, Math.min(20, Math.round(s * 0.25)), 19);
  const textDark = hslToHex(h, Math.min(15, Math.round(s * 0.15)), 96);
  const mutedDark = hslToHex(h, Math.min(18, Math.round(s * 0.2)), 64);

  return {
    kitBase,
    accentHex,
    themeName: options?.themeName || "custom_theme",
    radiusScale: options?.radiusScale ?? 1.0,
    elevationDepth: options?.elevationDepth ?? "subtle",
    motionProfile: options?.motionProfile ?? "snappy",
    fontScale: 1.0,
    canvasLight,
    surfaceLight,
    borderLight,
    textLight,
    mutedLight,
    canvasDark,
    surfaceDark,
    borderDark,
    textDark,
    mutedDark,
  };
}

export const SEED_INSPIRATIONS = [
  { name: "Rune Ember", hex: "#D9480F", harmony: "analogous" as const },
  { name: "Cobalt Forge", hex: "#2563EB", harmony: "complementary" as const },
  { name: "Emerald Pine", hex: "#059669", harmony: "triadic" as const },
  {
    name: "Amethyst Night",
    hex: "#7C3AED",
    harmony: "split-complementary" as const,
  },
  { name: "Solar Amber", hex: "#D97706", harmony: "monochromatic" as const },
  { name: "Crimson Blade", hex: "#DC2626", harmony: "analogous" as const },
  { name: "Arctic Cyan", hex: "#0284C7", harmony: "complementary" as const },
  { name: "Rose Quartz", hex: "#E11D48", harmony: "triadic" as const },
];

export function generateRandomTheme(): CustomTokenState {
  const seed =
    SEED_INSPIRATIONS[Math.floor(Math.random() * SEED_INSPIRATIONS.length)];
  const randomHue = Math.floor(Math.random() * 360);
  const randomSat = 65 + Math.floor(Math.random() * 30);
  const randomLight = 42 + Math.floor(Math.random() * 14);
  const generatedHex =
    Math.random() > 0.4
      ? seed.hex
      : hslToHex(randomHue, randomSat, randomLight);

  const harmonies: HarmonyMode[] = [
    "analogous",
    "complementary",
    "triadic",
    "monochromatic",
    "split-complementary",
  ];
  const chosenHarmony = harmonies[Math.floor(Math.random() * harmonies.length)];

  const elevations: ("flat" | "subtle" | "elevated")[] = [
    "flat",
    "subtle",
    "elevated",
  ];
  const motions: ("snappy" | "balanced" | "relaxed")[] = [
    "snappy",
    "balanced",
    "relaxed",
  ];

  return generateThemeFromSeed(generatedHex, {
    harmony: chosenHarmony,
    kitBase: "palette",
    themeName: `theme_${Math.random().toString(36).slice(2, 7)}`,
    radiusScale: Number((0.6 + Math.random() * 0.8).toFixed(1)),
    elevationDepth: elevations[Math.floor(Math.random() * elevations.length)],
    motionProfile: motions[Math.floor(Math.random() * motions.length)],
  });
}

// --- Curated Built-in Theme Presets ---

export const CURATED_THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: "opencode-ember",
    name: "OpenCode Ember",
    description:
      "Warm ink and fiery ember accents aligned with signature Rune aesthetics.",
    seedHex: "#D9480F",
    category: "modern",
    tokens: {
      kitBase: "opencode",
      accentHex: "#D9480F",
      themeName: "opencode_ember",
      radiusScale: 1.0,
      elevationDepth: "subtle",
      motionProfile: "snappy",
      fontScale: 1.0,
      canvasLight: "#F6F4F0",
      surfaceLight: "#FFFEFC",
      borderLight: "#E6E1D8",
      textLight: "#1C1917",
      mutedLight: "#57534E",
      canvasDark: "#0B0A09",
      surfaceDark: "#141312",
      borderDark: "#2A2622",
      textDark: "#F5F2EE",
      mutedDark: "#A8A29E",
    },
  },
  {
    id: "nordic-frost",
    name: "Nordic Frost",
    description:
      "Crisp arctic blue, icy light surfaces, and deep polar dark tones.",
    seedHex: "#0284C7",
    category: "modern",
    tokens: {
      kitBase: "palette",
      accentHex: "#0284C7",
      themeName: "nordic_frost",
      radiusScale: 0.9,
      elevationDepth: "subtle",
      motionProfile: "balanced",
      fontScale: 1.0,
      canvasLight: "#F0F6FA",
      surfaceLight: "#FFFFFF",
      borderLight: "#D2E3EF",
      textLight: "#082F49",
      mutedLight: "#475569",
      canvasDark: "#070E17",
      surfaceDark: "#0C1929",
      borderDark: "#1E3A5F",
      textDark: "#F0F9FF",
      mutedDark: "#94A3B8",
    },
  },
  {
    id: "emerald-forge",
    name: "Emerald Forge",
    description: "Industrial pine and vivid emerald highlights on slate bases.",
    seedHex: "#059669",
    category: "earth",
    tokens: {
      kitBase: "palette",
      accentHex: "#059669",
      themeName: "emerald_forge",
      radiusScale: 1.1,
      elevationDepth: "elevated",
      motionProfile: "snappy",
      fontScale: 1.0,
      canvasLight: "#F1F8F4",
      surfaceLight: "#FFFFFF",
      borderLight: "#CCE3D4",
      textLight: "#064E3B",
      mutedLight: "#374151",
      canvasDark: "#06130E",
      surfaceDark: "#0E221B",
      borderDark: "#1D4536",
      textDark: "#ECFDF5",
      mutedDark: "#9CA3AF",
    },
  },
  {
    id: "midnight-violet",
    name: "Midnight Cyber",
    description:
      "Electric neon violet with high-contrast pitch-black dark mode.",
    seedHex: "#7C3AED",
    category: "cyber",
    tokens: {
      kitBase: "palette",
      accentHex: "#7C3AED",
      themeName: "midnight_cyber",
      radiusScale: 1.2,
      elevationDepth: "elevated",
      motionProfile: "snappy",
      fontScale: 1.0,
      canvasLight: "#F5F3FF",
      surfaceLight: "#FFFFFF",
      borderLight: "#DDD6FE",
      textLight: "#1E1B4B",
      mutedLight: "#4B5563",
      canvasDark: "#080512",
      surfaceDark: "#110D24",
      borderDark: "#291F52",
      textDark: "#EDE9FE",
      mutedDark: "#A78BFA",
    },
  },
  {
    id: "solar-amber",
    name: "Solar Amber",
    description:
      "Golden topaz warmth, parchment light, and obsidian dark surfaces.",
    seedHex: "#D97706",
    category: "modern",
    tokens: {
      kitBase: "palette",
      accentHex: "#D97706",
      themeName: "solar_amber",
      radiusScale: 0.8,
      elevationDepth: "subtle",
      motionProfile: "balanced",
      fontScale: 1.0,
      canvasLight: "#FEFBF6",
      surfaceLight: "#FFFFFF",
      borderLight: "#EADBCA",
      textLight: "#451A03",
      mutedLight: "#57534E",
      canvasDark: "#120D06",
      surfaceDark: "#1C150A",
      borderDark: "#3A2C18",
      textDark: "#FFFBEB",
      mutedDark: "#D97706",
    },
  },
  {
    id: "slate-minimal",
    name: "Slate Minimal",
    description:
      "Architectural monochrome gray and silver with pure black accent.",
    seedHex: "#18181B",
    category: "minimal",
    tokens: {
      kitBase: "neutral",
      accentHex: "#18181B",
      themeName: "slate_minimal",
      radiusScale: 0.5,
      elevationDepth: "flat",
      motionProfile: "snappy",
      fontScale: 1.0,
      canvasLight: "#F4F4F5",
      surfaceLight: "#FFFFFF",
      borderLight: "#E4E4E7",
      textLight: "#09090B",
      mutedLight: "#52525B",
      canvasDark: "#0D0E11",
      surfaceDark: "#16181D",
      borderDark: "#272A32",
      textDark: "#FAFAFA",
      mutedDark: "#A1A1AA",
    },
  },
  {
    id: "crimson-valiant",
    name: "Crimson Valiant",
    description:
      "Bold ruby red accents for high-energy dashboard and game shells.",
    seedHex: "#DC2626",
    category: "modern",
    tokens: {
      kitBase: "palette",
      accentHex: "#DC2626",
      themeName: "crimson_valiant",
      radiusScale: 1.0,
      elevationDepth: "elevated",
      motionProfile: "snappy",
      fontScale: 1.0,
      canvasLight: "#FFF5F5",
      surfaceLight: "#FFFFFF",
      borderLight: "#FECDD3",
      textLight: "#4C0519",
      mutedLight: "#4B5563",
      canvasDark: "#120508",
      surfaceDark: "#1F0B11",
      borderDark: "#4A1523",
      textDark: "#FFE4E6",
      mutedDark: "#F43F5E",
    },
  },
];

// --- WCAG Contrast Evaluation ---

export function evaluateThemeContrast(
  tokens: CustomTokenState,
): ThemeContrastReport {
  const preset = KIT_PRESETS[tokens.kitBase];
  const lightSurface = tokens.surfaceLight || preset.surfaceLight;
  const lightCanvas = tokens.canvasLight || preset.canvasLight;
  const lightText = tokens.textLight || preset.textLight;
  const lightMuted = tokens.mutedLight || preset.mutedLight;
  const lightAccent = tokens.accentHex || preset.accentLight;

  const darkSurface = tokens.surfaceDark || preset.surfaceDark;
  const darkCanvas = tokens.canvasDark || preset.canvasDark;
  const darkText = tokens.textDark || preset.textDark;
  const darkMuted = tokens.mutedDark || preset.mutedDark;
  const darkAccent = tokens.accentHex || preset.accentDark;

  const scoreMetric = (fg: string, bg: string): ContrastMetric => {
    const ratio = contrastRatio(fg, bg);
    return {
      ratio,
      passAA: ratio >= 4.5,
      passAAA: ratio >= 7.0,
    };
  };

  return {
    lightTextOnSurface: scoreMetric(lightText, lightSurface),
    lightAccentOnSurface: scoreMetric(lightAccent, lightCanvas),
    lightMutedOnSurface: scoreMetric(lightMuted, lightSurface),
    darkTextOnSurface: scoreMetric(darkText, darkSurface),
    darkAccentOnSurface: scoreMetric(darkAccent, darkCanvas),
    darkMutedOnSurface: scoreMetric(darkMuted, darkSurface),
  };
}

// --- Serialization & JSON Presets ---

export function serializeThemeJson(
  tokens: CustomTokenState,
  name?: string,
): string {
  const payload = {
    schemaVersion: 1,
    name: name || tokens.themeName || "Custom Rune Theme",
    createdAt: new Date().toISOString(),
    tokens,
  };
  return JSON.stringify(payload, null, 2) + "\n";
}

export function parseThemeJson(
  rawText: string,
):
  | { ok: true; value: CustomTokenState & { name: string } }
  | { ok: false; error: string } {
  if (!rawText.trim()) {
    return { ok: false, error: "Theme JSON file is empty." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: "Invalid JSON syntax. Ensure quotes and brackets are valid.",
    };
  }

  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "Theme JSON must be an object." };
  }

  const obj = parsed as Record<string, unknown>;
  const name =
    typeof obj.name === "string" && obj.name.trim()
      ? obj.name.trim()
      : "Imported Theme";
  const tokenCandidate =
    obj.tokens && typeof obj.tokens === "object"
      ? (obj.tokens as Record<string, unknown>)
      : obj;

  const validKits = new Set<KitPreset>(["neutral", "opencode", "palette"]);
  const kitBase: KitPreset =
    typeof tokenCandidate.kitBase === "string" &&
    validKits.has(tokenCandidate.kitBase as KitPreset)
      ? (tokenCandidate.kitBase as KitPreset)
      : "opencode";

  const accentHex =
    typeof tokenCandidate.accentHex === "string" &&
    /^#[0-9A-Fa-f]{6}$/.test(tokenCandidate.accentHex)
      ? tokenCandidate.accentHex
      : "#D9480F";

  const radiusScale =
    typeof tokenCandidate.radiusScale === "number" &&
    !Number.isNaN(tokenCandidate.radiusScale)
      ? Math.max(0, Math.min(2.0, tokenCandidate.radiusScale))
      : 1.0;

  const fontScale =
    typeof tokenCandidate.fontScale === "number" &&
    !Number.isNaN(tokenCandidate.fontScale)
      ? Math.max(0.8, Math.min(1.3, tokenCandidate.fontScale))
      : 1.0;

  const elevationDepth =
    tokenCandidate.elevationDepth === "flat" ||
    tokenCandidate.elevationDepth === "subtle" ||
    tokenCandidate.elevationDepth === "elevated"
      ? tokenCandidate.elevationDepth
      : "subtle";

  const motionProfile =
    tokenCandidate.motionProfile === "snappy" ||
    tokenCandidate.motionProfile === "balanced" ||
    tokenCandidate.motionProfile === "relaxed"
      ? tokenCandidate.motionProfile
      : "snappy";

  const safeHex = (val: unknown) =>
    typeof val === "string" && /^#[0-9A-Fa-f]{6}$/.test(val) ? val : undefined;

  const result: CustomTokenState & { name: string } = {
    name,
    kitBase,
    accentHex,
    themeName: name.toLowerCase().replace(/[^a-z0-9_]+/g, "_"),
    radiusScale,
    fontScale,
    elevationDepth,
    motionProfile,
    surfaceLight: safeHex(tokenCandidate.surfaceLight),
    surfaceDark: safeHex(tokenCandidate.surfaceDark),
    canvasLight: safeHex(tokenCandidate.canvasLight),
    canvasDark: safeHex(tokenCandidate.canvasDark),
    borderLight: safeHex(tokenCandidate.borderLight),
    borderDark: safeHex(tokenCandidate.borderDark),
    textLight: safeHex(tokenCandidate.textLight),
    textDark: safeHex(tokenCandidate.textDark),
    mutedLight: safeHex(tokenCandidate.mutedLight),
    mutedDark: safeHex(tokenCandidate.mutedDark),
  };

  return { ok: true, value: result };
}

export function loadSavedThemesFromStorage(): SavedCustomTheme[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_THEMES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((t) => t && typeof t.id === "string" && t.tokens);
    }
    return [];
  } catch {
    return [];
  }
}

export function saveThemeToStorage(
  theme: SavedCustomTheme,
): SavedCustomTheme[] {
  if (typeof window === "undefined") return [];
  try {
    const existing = loadSavedThemesFromStorage().filter(
      (t) => t.id !== theme.id,
    );
    const updated = [theme, ...existing];
    window.localStorage.setItem(
      SAVED_THEMES_STORAGE_KEY,
      JSON.stringify(updated),
    );
    return updated;
  } catch {
    return [];
  }
}

export function deleteThemeFromStorage(id: string): SavedCustomTheme[] {
  if (typeof window === "undefined") return [];
  try {
    const updated = loadSavedThemesFromStorage().filter((t) => t.id !== id);
    window.localStorage.setItem(
      SAVED_THEMES_STORAGE_KEY,
      JSON.stringify(updated),
    );
    return updated;
  } catch {
    return [];
  }
}
