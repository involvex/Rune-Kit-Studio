import { KIT_PRESETS } from "../data/tokens";
import { KitPreset, ThemeMode } from "../types/rune";

export type ElevationLevel = "flat" | "subtle" | "medium" | "elevated";

export interface InspectorStyleState {
  padding: number;
  borderRadius: number;
  elevation: ElevationLevel;
  borderWidth: number;
}

export const ELEVATION_OPTIONS: {
  id: ElevationLevel;
  label: string;
  rustVariant: string;
  description: string;
}[] = [
  {
    id: "flat",
    label: "Flat",
    rustVariant: "Elevation::flat()",
    description: "No drop shadow; hairline boundary only.",
  },
  {
    id: "subtle",
    label: "Subtle",
    rustVariant: "Elevation::subtle()",
    description: "Soft ambient lift for cards and controls.",
  },
  {
    id: "medium",
    label: "Medium",
    rustVariant: "Elevation::medium()",
    description: "Noticeable separation for popovers and menus.",
  },
  {
    id: "elevated",
    label: "Elevated",
    rustVariant: "Elevation::elevated()",
    description: "Deep floating shadow for dialogs and sheets.",
  },
];

export const PADDING_PRESETS: { label: string; value: number }[] = [
  { label: "Compact", value: 12 },
  { label: "Default", value: 24 },
  { label: "Relaxed", value: 36 },
];

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function getDefaultInspectorStyle(kit: KitPreset): InspectorStyleState {
  const preset = KIT_PRESETS[kit];
  return {
    padding: 24,
    borderRadius: preset.radiusMd,
    elevation:
      preset.shadowStyle === "flat"
        ? "flat"
        : preset.shadowStyle === "crisp"
          ? "subtle"
          : "medium",
    borderWidth: 1,
  };
}

export function sanitizeInspectorStyle(
  state: InspectorStyleState,
): InspectorStyleState {
  return {
    padding: Math.round(clampNumber(state.padding, 0, 48)),
    borderRadius: Math.round(clampNumber(state.borderRadius, 0, 28)),
    elevation: state.elevation,
    borderWidth: Math.round(clampNumber(state.borderWidth, 0, 3)),
  };
}

export function getElevationBoxShadow(
  level: ElevationLevel,
  theme: ThemeMode,
): string {
  const isDark = theme === "dark";
  switch (level) {
    case "flat":
      return "none";
    case "subtle":
      return isDark
        ? "0 2px 8px rgba(0, 0, 0, 0.35), 0 1px 2px rgba(0, 0, 0, 0.25)"
        : "0 2px 8px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)";
    case "medium":
      return isDark
        ? "0 10px 24px rgba(0, 0, 0, 0.48), 0 2px 6px rgba(0, 0, 0, 0.32)"
        : "0 10px 24px rgba(15, 23, 42, 0.10), 0 2px 6px rgba(15, 23, 42, 0.06)";
    case "elevated":
      return isDark
        ? "0 20px 44px rgba(0, 0, 0, 0.62), 0 6px 14px rgba(0, 0, 0, 0.40)"
        : "0 20px 44px rgba(15, 23, 42, 0.16), 0 6px 14px rgba(15, 23, 42, 0.08)";
  }
}

export function formatInspectorRustChain(state: InspectorStyleState): string {
  const clean = sanitizeInspectorStyle(state);
  const elev =
    ELEVATION_OPTIONS.find((e) => e.id === clean.elevation) ||
    ELEVATION_OPTIONS[0];
  const parts = [
    `.p(${clean.padding}.0)`,
    `.radius(${clean.borderRadius}.0)`,
    `.elevation(${elev.rustVariant})`,
  ];
  if (clean.borderWidth !== 1) {
    parts.push(`.border_width(${clean.borderWidth}.0)`);
  }
  return parts.join("");
}

export function formatInspectorRustBlock(state: InspectorStyleState): string {
  const clean = sanitizeInspectorStyle(state);
  const elev =
    ELEVATION_OPTIONS.find((e) => e.id === clean.elevation) ||
    ELEVATION_OPTIONS[0];
  const lines = [
    `// Applied by Playground Inspector`,
    `pub fn apply_surface_style<S>(el: El<S>) -> El<S> {`,
    `    el.p(${clean.padding}.0)`,
    `        .radius(${clean.borderRadius}.0)`,
    `        .elevation(${elev.rustVariant})`,
    `        .border_width(${clean.borderWidth}.0)`,
    `}`,
  ];
  return lines.join("\n");
}

export function injectInspectorIntoCode(
  code: string,
  state: InspectorStyleState,
): string {
  const block = formatInspectorRustBlock(state);
  const marker = "// Applied by Playground Inspector";
  const existingIdx = code.indexOf(marker);
  if (existingIdx !== -1) {
    const trimmedBefore = code.slice(0, existingIdx).trimEnd();
    return `${trimmedBefore}\n\n${block}\n`;
  }
  return `${code.trimEnd()}\n\n${block}\n`;
}
