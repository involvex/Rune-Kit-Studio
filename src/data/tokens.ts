import { CustomTokenState, KitPreset, KitTokenSet } from "../types/rune";

export const KIT_PRESETS: Record<KitPreset, KitTokenSet> = {
  neutral: {
    id: "neutral",
    label: "Neutral",
    description:
      "Restrained graphite and paper surfaces from rune-kit default neutral theme.",
    accentLight: "#18181B",
    accentDark: "#F4F4F5",
    surfaceLight: "#FFFFFF",
    surfaceDark: "#16181D",
    canvasLight: "#F4F4F5",
    canvasDark: "#0D0E11",
    borderLight: "#E4E4E7",
    borderDark: "#272A32",
    textLight: "#09090B",
    textDark: "#FAFAFA",
    mutedLight: "#52525B",
    mutedDark: "#A1A1AA",
    radiusSm: 6,
    radiusMd: 8,
    radiusLg: 12,
    shadowStyle: "flat",
    motionSpring: "Spring::new(420.0, 34.0)",
  },
  opencode: {
    id: "opencode",
    label: "OpenCode",
    description:
      "Warm ink-and-ember token mapping aligned with @opencode/ui light/dark themes.",
    accentLight: "#C2410C",
    accentDark: "#FB923C",
    surfaceLight: "#FFFEFC",
    surfaceDark: "#141312",
    canvasLight: "#F6F4F0",
    canvasDark: "#0B0A09",
    borderLight: "#E6E1D8",
    borderDark: "#2A2622",
    textLight: "#1C1917",
    textDark: "#F5F2EE",
    mutedLight: "#57534E",
    mutedDark: "#A8A29E",
    radiusSm: 4,
    radiusMd: 6,
    radiusLg: 10,
    shadowStyle: "crisp",
    motionSpring: "Spring::new(480.0, 38.0)",
  },
  palette: {
    id: "palette",
    label: "Palette",
    description:
      "Expressive custom brand palette mapped onto semantic Kit surface and accent roles.",
    accentLight: "#2563EB",
    accentDark: "#60A5FA",
    surfaceLight: "#FFFFFF",
    surfaceDark: "#111622",
    canvasLight: "#EFF4FA",
    canvasDark: "#080C14",
    borderLight: "#D5E0EE",
    borderDark: "#1F2A3E",
    textLight: "#0F172A",
    textDark: "#F1F5F9",
    mutedLight: "#475569",
    mutedDark: "#94A3B8",
    radiusSm: 8,
    radiusMd: 10,
    radiusLg: 14,
    shadowStyle: "soft",
    motionSpring: "Spring::new(360.0, 28.0)",
  },
};

export const ACCENT_SWATCHES = [
  { name: "Rust Forge", hex: "#D9480F" },
  { name: "Cobalt", hex: "#2563EB" },
  { name: "Emerald", hex: "#059669" },
  { name: "Graphite", hex: "#18181B" },
  { name: "Indigo", hex: "#4F46E5" },
  { name: "Amber", hex: "#B45309" },
];

export const DEFAULT_CUSTOM_TOKENS: CustomTokenState = {
  kitBase: "opencode",
  accentHex: "#D9480F",
  radiusScale: 1,
  elevationDepth: "subtle",
  motionProfile: "snappy",
  fontScale: 1,
};

export function getKitAccent(
  kit: KitPreset,
  theme: "light" | "dark",
  customAccent?: string,
): string {
  if (kit === "palette" && customAccent) {
    return customAccent;
  }
  const preset = KIT_PRESETS[kit];
  return theme === "dark" ? preset.accentDark : preset.accentLight;
}

export function getContrastInk(hexColor: string): "#FFFFFF" | "#0F172A" {
  const cleaned = hexColor.replace("#", "");
  if (cleaned.length !== 6) return "#FFFFFF";
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#0F172A" : "#FFFFFF";
}
