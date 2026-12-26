import { getContrastInk, getKitAccent, KIT_PRESETS } from "../data/tokens";
import { ComponentDoc, KitPreset, ThemeMode } from "../types/rune";

export type CheckStatus = "pass" | "warn";
export type VisionMode = "normal" | "deuteranopia" | "protanopia" | "grayscale";

export interface A11yCheckResult {
  id: string;
  label: string;
  detail: string;
  status: CheckStatus;
  metric?: string;
}

export interface KeyboardCheckItem {
  key: string;
  display: string;
  expectedAction: string;
}

export interface BreakpointPreset {
  id: string;
  label: string;
  width: number;
  platformHint: string;
}

export const BREAKPOINT_PRESETS: BreakpointPreset[] = [
  {
    id: "mobile",
    label: "Mobile",
    width: 360,
    platformHint: "Android compact",
  },
  {
    id: "compact",
    label: "Compact",
    width: 480,
    platformHint: "Large phone / split",
  },
  {
    id: "tablet",
    label: "Tablet",
    width: 768,
    platformHint: "Web / tablet portrait",
  },
  {
    id: "desktop",
    label: "Desktop",
    width: 1024,
    platformHint: "Native window",
  },
];

export const VISION_MODES: { id: VisionMode; label: string; filter: string }[] =
  [
    { id: "normal", label: "Normal", filter: "none" },
    {
      id: "deuteranopia",
      label: "Deuteranopia",
      filter: "sepia(0.35) hue-rotate(-25deg) saturate(0.85)",
    },
    {
      id: "protanopia",
      label: "Protanopia",
      filter: "sepia(0.42) hue-rotate(-40deg) saturate(0.75)",
    },
    { id: "grayscale", label: "Grayscale", filter: "grayscale(1)" },
  ];

function parseHexRgb(hex: string): [number, number, number] {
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

function channelToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex);
  return (
    0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
  );
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function evaluateA11yChecks(
  component: ComponentDoc,
  kit: KitPreset,
  theme: ThemeMode,
  accentHex: string | undefined,
  viewportWidth: number,
  textScale: number,
): A11yCheckResult[] {
  const preset = KIT_PRESETS[kit];
  const isDark = theme === "dark";
  const surface = isDark ? preset.surfaceDark : preset.surfaceLight;
  const ink = isDark ? preset.textDark : preset.textLight;
  const muted = isDark ? preset.mutedDark : preset.mutedLight;
  const accent = getKitAccent(kit, theme, accentHex);
  const accentInk = getContrastInk(accent);

  const textRatio = contrastRatio(ink, surface);
  const mutedRatio = contrastRatio(muted, surface);
  const accentRatio = contrastRatio(accentInk, accent);
  const supportsAndroid = component.platforms.includes("android");

  const results: A11yCheckResult[] = [
    {
      id: "body-contrast",
      label: "Primary text contrast",
      metric: `${textRatio.toFixed(1)}:1`,
      status: textRatio >= 4.5 ? "pass" : "warn",
      detail:
        textRatio >= 7
          ? `Exceeds WCAG AAA (${ink} on ${surface}).`
          : textRatio >= 4.5
            ? `Passes WCAG AA (${ink} on ${surface}).`
            : `Below WCAG AA 4.5:1 threshold.`,
    },
    {
      id: "muted-contrast",
      label: "Secondary label contrast",
      metric: `${mutedRatio.toFixed(1)}:1`,
      status: mutedRatio >= 4.5 ? "pass" : "warn",
      detail:
        mutedRatio >= 4.5
          ? `Helper and metadata ink meets AA readability.`
          : `Muted text is slightly low contrast; consider darker/lighter neutral.`,
    },
    {
      id: "accent-contrast",
      label: "Accent control contrast",
      metric: `${accentRatio.toFixed(1)}:1`,
      status: accentRatio >= 4.5 ? "pass" : "warn",
      detail:
        accentRatio >= 4.5
          ? `Foreground ${accentInk} on ${accent} passes WCAG AA.`
          : `Selected accent ${accent} may be hard to read with ${accentInk} text.`,
    },
    {
      id: "accesskit-role",
      label: "AccessKit semantic role",
      metric: component.a11yRole,
      status: "pass",
      detail: component.a11yNotes,
    },
    {
      id: "touch-target",
      label: "Mobile touch target sizing",
      metric:
        viewportWidth <= 480
          ? supportsAndroid
            ? "≥ 44dp"
            : "Desktop/Web"
          : `${viewportWidth}px`,
      status: viewportWidth <= 480 && !supportsAndroid ? "warn" : "pass",
      detail:
        viewportWidth <= 480 && !supportsAndroid
          ? `${component.name} is optimized for Desktop/Web rather than compact Android touch layouts.`
          : supportsAndroid
            ? `Respects touch-safe padding for ${component.name} across compact viewports.`
            : `Adequate horizontal space available at ${viewportWidth}px.`,
    },
    {
      id: "text-scaling",
      label: "Dynamic text scaling",
      metric: `${Math.round(textScale * 100)}%`,
      status: textScale > 1.2 && viewportWidth <= 360 ? "warn" : "pass",
      detail:
        textScale > 1.2 && viewportWidth <= 360
          ? `Large ${Math.round(textScale * 100)}% text on 360px width may wrap tight labels.`
          : `Labels and controls remain legible at ${Math.round(textScale * 100)}% scale.`,
    },
  ];

  return results;
}

export function getKeyboardChecklist(
  component: ComponentDoc,
): KeyboardCheckItem[] {
  const base: KeyboardCheckItem[] = [
    {
      key: "Tab",
      display: "Tab",
      expectedAction: `Moves focus ring onto ${component.name} container or trigger.`,
    },
  ];

  switch (component.a11yRole) {
    case "Button":
      return [
        ...base,
        {
          key: "Enter",
          display: "Enter",
          expectedAction: "Fires primary press / toggle handler.",
        },
        {
          key: " ",
          display: "Space",
          expectedAction: "Activates button cleanly without scrolling page.",
        },
      ];
    case "CheckBox":
    case "Switch":
      return [
        ...base,
        {
          key: " ",
          display: "Space",
          expectedAction: "Toggles checked state and notifies AccessKit.",
        },
        {
          key: "Enter",
          display: "Enter",
          expectedAction: "Toggles or submits enclosing form control.",
        },
      ];
    case "ComboBox":
      return [
        ...base,
        {
          key: "ArrowDown",
          display: "↓",
          expectedAction: "Opens listbox or moves highlight to next option.",
        },
        {
          key: "ArrowUp",
          display: "↑",
          expectedAction: "Moves highlight to previous option.",
        },
        {
          key: "Enter",
          display: "Enter",
          expectedAction: "Commits highlighted option and closes menu.",
        },
        {
          key: "Escape",
          display: "Esc",
          expectedAction: "Dismisses popup without modifying selection.",
        },
      ];
    case "TabList":
      return [
        ...base,
        {
          key: "ArrowRight",
          display: "→",
          expectedAction: "Selects next tab with spring indicator.",
        },
        {
          key: "ArrowLeft",
          display: "←",
          expectedAction: "Selects previous tab.",
        },
      ];
    case "Dialog":
      return [
        ...base,
        {
          key: "Enter",
          display: "Enter",
          expectedAction: "Confirms focused modal action.",
        },
        {
          key: "Escape",
          display: "Esc",
          expectedAction: "Closes dialog and restores focus to trigger.",
        },
      ];
    case "Tree":
      return [
        ...base,
        {
          key: "ArrowDown",
          display: "↓",
          expectedAction: "Navigates to next visible tree node.",
        },
        {
          key: "ArrowRight",
          display: "→",
          expectedAction: "Expands collapsed directory node.",
        },
        {
          key: "ArrowLeft",
          display: "←",
          expectedAction: "Collapses expanded node or jumps to parent.",
        },
      ];
    default:
      return [
        ...base,
        {
          key: "Enter",
          display: "Enter",
          expectedAction: "Triggers default interactive action if present.",
        },
        {
          key: "Escape",
          display: "Esc",
          expectedAction: "Clears transient focus overlay or tooltip.",
        },
      ];
  }
}
