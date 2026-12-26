import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Folder,
  FileCode2,
  Info,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { getContrastInk, getKitAccent, KIT_PRESETS } from "../data/tokens";
import { KitPreset, PlatformTarget, ThemeMode } from "../types/rune";
import {
  getElevationBoxShadow,
  InspectorStyleState,
} from "../utils/inspectorStyle";

interface ComponentPreviewProps {
  componentId: string;
  props: Record<string, string | boolean | number>;
  kit: KitPreset;
  theme: ThemeMode;
  platform?: PlatformTarget;
  accentHex?: string;
  mini?: boolean;
  inspectorStyle?: InspectorStyleState;
}

export function ComponentPreview({
  componentId,
  props,
  kit,
  theme,
  platform = "desktop",
  accentHex,
  mini = false,
  inspectorStyle,
}: ComponentPreviewProps) {
  const preset = KIT_PRESETS[kit];
  const isDark = theme === "dark";
  const accent = getKitAccent(kit, theme, accentHex);
  const accentInk = getContrastInk(accent);
  const surface = isDark ? preset.surfaceDark : preset.surfaceLight;
  const canvas = isDark ? preset.canvasDark : preset.canvasLight;
  const border = isDark ? preset.borderDark : preset.borderLight;
  const text = isDark ? preset.textDark : preset.textLight;
  const muted = isDark ? preset.mutedDark : preset.mutedLight;
  const baseRadius = inspectorStyle
    ? inspectorStyle.borderRadius
    : preset.radiusMd;
  const rSm = `${inspectorStyle ? Math.max(0, Math.round(baseRadius * 0.65)) : preset.radiusSm}px`;
  const rMd = `${baseRadius}px`;
  const rLg = `${inspectorStyle ? Math.min(32, Math.round(baseRadius * 1.35)) : preset.radiusLg}px`;

  // Local interactive states for realistic live testing
  const [pressCount, setPressCount] = useState(0);
  const [inputVal, setInputVal] = useState<string | null>(null);
  const [checkState, setCheckState] = useState<boolean | null>(null);
  const [switchState, setSwitchState] = useState<boolean | null>(null);
  const [selectOpen, setSelectOpen] = useState(false);
  const [selectVal, setSelectVal] = useState<string | null>(null);
  const [comboQuery, setComboQuery] = useState<string | null>(null);
  const [tabIdx, setTabIdx] = useState(0);
  const [openAccordion, setOpenAccordion] = useState<number[]>([0]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [toastVisible, setToastVisible] = useState(true);
  const [sortAsc, setSortAsc] = useState(true);
  const [expandedDirs, setExpandedDirs] = useState<string[]>([
    "crates",
    "rune-kit",
  ]);
  const [selectedFile, setSelectedFile] = useState("button.rs");

  const renderWidget = () => {
    switch (componentId) {
      case "button": {
        const label = String(props.label ?? "Save changes");
        const variant = String(props.variant ?? "contrast");
        const size =
          platform === "android" && props.size === "sm"
            ? "md"
            : String(props.size ?? "md");
        const loading = Boolean(props.loading);
        const disabled = Boolean(props.disabled);
        const withIcon = Boolean(props.withIcon);

        const sizeCls =
          size === "sm"
            ? "h-7 px-2.5 text-xs gap-1.5"
            : size === "lg"
              ? "h-10.5 px-5 text-sm gap-2"
              : "h-9 px-3.5 text-[13px] gap-1.5";

        let style: React.CSSProperties = { borderRadius: rMd };
        if (variant === "contrast") {
          style = { ...style, backgroundColor: accent, color: accentInk };
        } else if (variant === "primary") {
          style = {
            ...style,
            backgroundColor: isDark ? "#F1F5F9" : "#0F172A",
            color: isDark ? "#0F172A" : "#FFFFFF",
          };
        } else if (variant === "secondary") {
          style = {
            ...style,
            backgroundColor: surface,
            color: text,
            border: `1px solid ${border}`,
          };
        } else if (variant === "ghost") {
          style = { ...style, backgroundColor: "transparent", color: text };
        } else if (variant === "danger") {
          style = { ...style, backgroundColor: "#DC2626", color: "#FFFFFF" };
        }

        return (
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={disabled || loading}
                onClick={() => setPressCount((c) => c + 1)}
                style={style}
                className={`inline-flex items-center justify-center font-medium transition-all active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap ${sizeCls}`}
              >
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : withIcon ? (
                  <Check className="w-3.5 h-3.5" />
                ) : null}
                <span>{label}</span>
              </button>
              {!mini && (
                <>
                  <button
                    type="button"
                    disabled={disabled}
                    style={{
                      backgroundColor: surface,
                      color: text,
                      border: `1px solid ${border}`,
                      borderRadius: rMd,
                    }}
                    className={`inline-flex items-center justify-center font-medium transition-colors hover:opacity-85 disabled:opacity-50 whitespace-nowrap ${sizeCls}`}
                  >
                    Secondary
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    style={{ color: muted, borderRadius: rMd }}
                    className={`inline-flex items-center justify-center font-medium hover:opacity-80 disabled:opacity-50 whitespace-nowrap ${sizeCls}`}
                  >
                    Ghost
                  </button>
                </>
              )}
            </div>
            {!mini && pressCount > 0 && (
              <span
                className="text-xs font-mono tabular-nums"
                style={{ color: muted }}
              >
                on_press fired {pressCount}{" "}
                {pressCount === 1 ? "time" : "times"}
              </span>
            )}
          </div>
        );
      }

      case "badge": {
        const tone = String(props.tone ?? "neutral");
        const outlined = Boolean(props.outlined);
        const label = String(props.label ?? "Stable");
        const toneMap: Record<string, { bg: string; fg: string; bd: string }> =
          {
            neutral: {
              bg: isDark ? "#23262F" : "#ECEEF2",
              fg: text,
              bd: border,
            },
            accent: { bg: `${accent}18`, fg: accent, bd: `${accent}40` },
            success: {
              bg: isDark ? "rgba(16,185,129,0.14)" : "#ECFDF5",
              fg: isDark ? "#34D399" : "#047857",
              bd: isDark ? "rgba(16,185,129,0.35)" : "#A7F3D0",
            },
            warning: {
              bg: isDark ? "rgba(245,158,11,0.14)" : "#FFFBEB",
              fg: isDark ? "#FBBF24" : "#B45309",
              bd: isDark ? "rgba(245,158,11,0.35)" : "#FDE68A",
            },
            danger: {
              bg: isDark ? "rgba(239,68,68,0.14)" : "#FEF2F2",
              fg: isDark ? "#F87171" : "#B91C1C",
              bd: isDark ? "rgba(239,68,68,0.35)" : "#FECACA",
            },
          };
        const active = toneMap[tone] || toneMap.neutral;
        return (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              style={{
                backgroundColor: active.bg,
                color: active.fg,
                border: outlined
                  ? `1px solid ${active.bd}`
                  : "1px solid transparent",
                borderRadius: rSm,
              }}
              className="inline-flex items-center px-2 py-0.5 text-xs font-medium"
            >
              {label}
            </span>
            {!mini && (
              <>
                <span
                  style={{
                    backgroundColor: toneMap.accent.bg,
                    color: toneMap.accent.fg,
                    border: outlined
                      ? `1px solid ${toneMap.accent.bd}`
                      : "none",
                    borderRadius: rSm,
                  }}
                  className="inline-flex items-center px-2 py-0.5 text-xs font-medium"
                >
                  v0.4.2
                </span>
                <span
                  style={{
                    backgroundColor: toneMap.success.bg,
                    color: toneMap.success.fg,
                    border: outlined
                      ? `1px solid ${toneMap.success.bd}`
                      : "none",
                    borderRadius: rSm,
                  }}
                  className="inline-flex items-center px-2 py-0.5 text-xs font-medium"
                >
                  Wasm Ready
                </span>
              </>
            )}
          </div>
        );
      }

      case "keybind": {
        const raw = String(props.keys ?? "Cmd+Shift+K");
        const subtle = Boolean(props.subtle);
        const parts = raw
          .split("+")
          .map((p) => p.trim())
          .filter(Boolean);
        const symbol = (k: string) => {
          const lower = k.toLowerCase();
          if (lower === "cmd" || lower === "meta") return "⌘";
          if (lower === "shift") return "⇧";
          if (lower === "alt" || lower === "opt") return "⌥";
          if (lower === "ctrl") return "Ctrl";
          return k.toUpperCase();
        };
        return (
          <div className="inline-flex items-center gap-1.5">
            {parts.map((part, i) => (
              <kbd
                key={i}
                style={{
                  backgroundColor: subtle ? "transparent" : surface,
                  color: text,
                  border: `1px solid ${border}`,
                  borderRadius: rSm,
                  boxShadow: subtle
                    ? "none"
                    : isDark
                      ? "0 1px 0 rgba(255,255,255,0.08)"
                      : "0 1px 0 rgba(15,23,42,0.08)",
                }}
                className="min-w-[26px] h-7 px-2 inline-flex items-center justify-center font-mono text-xs font-medium"
              >
                {symbol(part)}
              </kbd>
            ))}
          </div>
        );
      }

      case "card": {
        const variant = String(props.variant ?? "default");
        const showFooter = Boolean(props.showFooter);
        return (
          <div
            style={{
              backgroundColor: variant === "outlined" ? "transparent" : surface,
              border: `1px solid ${border}`,
              borderRadius: rLg,
              boxShadow:
                variant === "elevated"
                  ? isDark
                    ? "0 10px 28px rgba(0,0,0,0.45)"
                    : "0 8px 24px rgba(15,23,42,0.08)"
                  : "none",
            }}
            className={
              mini ? "w-full max-w-[220px] p-3.5" : "w-full max-w-[360px] p-5"
            }
          >
            <div
              className="font-display font-semibold text-[15px]"
              style={{ color: text }}
            >
              {String(props.title ?? "Release Pipeline")}
            </div>
            <p
              className="mt-1.5 text-[13px] leading-relaxed"
              style={{ color: muted }}
            >
              {String(
                props.subtitle ?? "GPU shader cache warmed across 3 targets.",
              )}
            </p>
            {showFooter && !mini && (
              <div
                className="mt-4 pt-3.5 flex justify-end"
                style={{ borderTop: `1px solid ${border}` }}
              >
                <button
                  type="button"
                  style={{
                    backgroundColor: canvas,
                    color: text,
                    border: `1px solid ${border}`,
                    borderRadius: rMd,
                  }}
                  className="px-3 py-1.5 text-xs font-medium hover:opacity-85 transition-opacity"
                >
                  Inspect build
                </button>
              </div>
            )}
          </div>
        );
      }

      case "callout": {
        const tone = String(props.tone ?? "info");
        const cfg = {
          info: {
            bg: isDark ? "rgba(59,130,246,0.1)" : "#EFF6FF",
            bd: isDark ? "rgba(59,130,246,0.28)" : "#BFDBFE",
            fg: isDark ? "#93C5FD" : "#1D4ED8",
            Icon: Info,
          },
          success: {
            bg: isDark ? "rgba(16,185,129,0.1)" : "#ECFDF5",
            bd: isDark ? "rgba(16,185,129,0.28)" : "#A7F3D0",
            fg: isDark ? "#6EE7B7" : "#047857",
            Icon: CheckCircle2,
          },
          warning: {
            bg: isDark ? "rgba(245,158,11,0.1)" : "#FFFBEB",
            bd: isDark ? "rgba(245,158,11,0.28)" : "#FDE68A",
            fg: isDark ? "#FCD34D" : "#B45309",
            Icon: AlertTriangle,
          },
          danger: {
            bg: isDark ? "rgba(239,68,68,0.1)" : "#FEF2F2",
            bd: isDark ? "rgba(239,68,68,0.28)" : "#FECACA",
            fg: isDark ? "#FCA5A5" : "#B91C1C",
            Icon: AlertCircle,
          },
        }[tone] || { bg: "#EFF6FF", bd: "#BFDBFE", fg: "#1D4ED8", Icon: Info };
        const Icon = cfg.Icon;
        return (
          <div
            style={{
              backgroundColor: cfg.bg,
              border: `1px solid ${cfg.bd}`,
              borderRadius: rMd,
            }}
            className={`w-full ${mini ? "p-2.5 max-w-[220px]" : "p-4 max-w-[420px]"} flex items-start gap-2.5`}
          >
            <Icon
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: cfg.fg }}
            />
            <div className="min-w-0">
              <div
                className="text-[13px] font-semibold"
                style={{ color: text }}
              >
                {String(props.title ?? "WebAssembly target ready")}
              </div>
              {!mini && (
                <p
                  className="mt-0.5 text-xs leading-relaxed"
                  style={{ color: muted }}
                >
                  {String(
                    props.body ??
                      "Compile with wasm32-unknown-unknown to embed live previews.",
                  )}
                </p>
              )}
            </div>
          </div>
        );
      }

      case "divider": {
        const vertical = props.orientation === "vertical";
        const label = String(props.label ?? "");
        if (vertical) {
          return (
            <div
              className="flex items-center gap-4 h-12 text-xs font-medium"
              style={{ color: muted }}
            >
              <span>Desktop</span>
              <span
                className="h-full w-px"
                style={{ backgroundColor: border }}
              />
              <span>Android</span>
              <span
                className="h-full w-px"
                style={{ backgroundColor: border }}
              />
              <span>Web</span>
            </div>
          );
        }
        return (
          <div className="w-full max-w-[360px] flex items-center gap-3">
            <span className="flex-1 h-px" style={{ backgroundColor: border }} />
            {label && (
              <span
                className="text-xs whitespace-nowrap"
                style={{ color: muted }}
              >
                {label}
              </span>
            )}
            <span className="flex-1 h-px" style={{ backgroundColor: border }} />
          </div>
        );
      }

      case "tooltip": {
        return (
          <div className="relative inline-flex flex-col items-center gap-2 py-4">
            <div
              style={{
                backgroundColor: isDark ? "#F1F5F9" : "#0F172A",
                color: isDark ? "#0F172A" : "#F8FAFC",
                borderRadius: rSm,
              }}
              className="px-2.5 py-1.5 text-xs font-medium flex items-center gap-2 shadow-sm whitespace-nowrap"
            >
              <span>{String(props.text ?? "Toggle inspector panel")}</span>
              {Boolean(props.shortcut) && (
                <span className="font-mono text-[10px] opacity-70">
                  {String(props.shortcut)}
                </span>
              )}
            </div>
            <button
              type="button"
              style={{
                backgroundColor: surface,
                color: text,
                border: `1px solid ${border}`,
                borderRadius: rMd,
              }}
              className="px-3.5 py-1.5 text-xs font-medium"
            >
              Inspector
            </button>
          </div>
        );
      }

      case "text-input": {
        const val = inputVal ?? String(props.value ?? "rune-workspace");
        const invalid = Boolean(props.invalid);
        const disabled = Boolean(props.disabled);
        return (
          <div className={`w-full ${mini ? "max-w-[200px]" : "max-w-[320px]"}`}>
            <div className="relative flex items-center">
              <input
                type="text"
                disabled={disabled}
                value={val}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder={String(props.placeholder ?? "Enter crate name...")}
                aria-label="Preview text input"
                style={{
                  backgroundColor: surface,
                  color: text,
                  border: `1px solid ${invalid ? "#DC2626" : border}`,
                  borderRadius: rMd,
                }}
                className="w-full h-9 px-3 pr-8 text-[13px] outline-none disabled:opacity-55"
              />
              {Boolean(props.clearable) && val && !disabled && (
                <button
                  type="button"
                  onClick={() => setInputVal("")}
                  aria-label="Clear input"
                  className="absolute right-2 p-0.5 rounded hover:opacity-80"
                  style={{ color: muted }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      }

      case "text-area": {
        const rows = mini
          ? 2
          : Math.min(6, Math.max(2, Number(props.rows) || 3));
        return (
          <textarea
            rows={rows}
            readOnly={mini}
            defaultValue={mini ? "GPU-rendered multi-line editor." : undefined}
            placeholder={String(
              props.placeholder ?? "Describe release notes...",
            )}
            aria-label="Preview textarea"
            style={{
              backgroundColor: surface,
              color: text,
              border: `1px solid ${border}`,
              borderRadius: rMd,
            }}
            className={`w-full ${mini ? "max-w-[200px]" : "max-w-[360px]"} p-3 text-[13px] outline-none resize-y`}
          />
        );
      }

      case "field": {
        const err = String(props.error ?? "");
        return (
          <div
            className={`w-full ${mini ? "max-w-[200px]" : "max-w-[320px]"} flex flex-col gap-1.5`}
          >
            <label
              className="text-xs font-medium flex items-center gap-1"
              style={{ color: text }}
            >
              <span>{String(props.label ?? "Package Name")}</span>
              {Boolean(props.required) && (
                <span className="text-red-500">*</span>
              )}
            </label>
            <input
              type="text"
              defaultValue="rune-studio"
              aria-label="Preview field input"
              style={{
                backgroundColor: surface,
                color: text,
                border: `1px solid ${err ? "#DC2626" : border}`,
                borderRadius: rMd,
              }}
              className="h-9 px-3 text-[13px] outline-none"
            />
            {!mini && (
              <span
                className="text-xs"
                style={{ color: err ? "#DC2626" : muted }}
              >
                {err ||
                  String(
                    props.helper ??
                      "Lowercase ASCII letters, digits, and hyphens.",
                  )}
              </span>
            )}
          </div>
        );
      }

      case "checkbox": {
        const isChecked = checkState ?? Boolean(props.checked);
        const indeterminate = Boolean(props.indeterminate);
        const disabled = Boolean(props.disabled);
        return (
          <label
            className={`inline-flex items-center gap-2.5 select-none ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
          >
            <button
              type="button"
              role="checkbox"
              disabled={disabled}
              aria-checked={indeterminate ? "mixed" : isChecked}
              onClick={() => setCheckState(!isChecked)}
              style={{
                backgroundColor: isChecked || indeterminate ? accent : surface,
                border: `1px solid ${isChecked || indeterminate ? accent : border}`,
                borderRadius: rSm,
                color: accentInk,
              }}
              className="w-4.5 h-4.5 flex items-center justify-center transition-colors shrink-0"
            >
              {indeterminate ? (
                <span className="w-2 h-0.5 rounded-full bg-current" />
              ) : isChecked ? (
                <Check className="w-3 h-3 stroke-[3]" />
              ) : null}
            </button>
            <span className="text-[13px] font-medium" style={{ color: text }}>
              {String(props.label ?? "Enable headless snapshot CLI")}
            </span>
          </label>
        );
      }

      case "switch": {
        const isOn = switchState ?? Boolean(props.checked);
        const disabled = Boolean(props.disabled);
        return (
          <label
            className={`inline-flex items-center gap-3 select-none ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
          >
            <button
              type="button"
              role="switch"
              disabled={disabled}
              aria-checked={isOn}
              onClick={() => setSwitchState(!isOn)}
              style={{
                backgroundColor: isOn ? accent : isDark ? "#272B35" : "#D4D8E0",
              }}
              className="relative w-10 h-5.5 rounded-full transition-colors shrink-0"
            >
              <span
                className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 rounded-full bg-white shadow-sm transition-transform ${
                  isOn ? "translate-x-4.5" : "translate-x-0"
                }`}
              />
            </button>
            <span className="text-[13px] font-medium" style={{ color: text }}>
              {String(props.label ?? "Hardware GPU acceleration")}
            </span>
          </label>
        );
      }

      case "select": {
        const options = [
          { value: "desktop", label: "Desktop (macOS/Win/Linux)" },
          { value: "android", label: "Android (NDK / wgpu)" },
          { value: "web", label: "Web (Wasm / WebGPU)" },
        ];
        const current = selectVal ?? String(props.selected ?? "desktop");
        const currentLabel =
          options.find((o) => o.value === current)?.label ||
          String(props.placeholder ?? "Select target");
        return (
          <div
            className={`relative w-full ${mini ? "max-w-[200px]" : "max-w-[280px]"}`}
          >
            <button
              type="button"
              disabled={Boolean(props.disabled)}
              onClick={() => setSelectOpen((o) => !o)}
              style={{
                backgroundColor: surface,
                color: text,
                border: `1px solid ${border}`,
                borderRadius: rMd,
              }}
              className="w-full h-9 px-3 flex items-center justify-between text-[13px] disabled:opacity-50"
            >
              <span className="truncate">{currentLabel}</span>
              <ChevronDown className="w-4 h-4 shrink-0 opacity-60" />
            </button>
            {selectOpen && !mini && (
              <div
                style={{
                  backgroundColor: surface,
                  border: `1px solid ${border}`,
                  borderRadius: rMd,
                }}
                className="mt-1.5 py-1 shadow-lg z-20 relative"
              >
                {options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setSelectVal(opt.value);
                      setSelectOpen(false);
                    }}
                    className="w-full px-3 py-1.5 text-left text-[13px] flex items-center justify-between hover:opacity-80"
                    style={{
                      color: text,
                      backgroundColor:
                        current === opt.value ? `${accent}14` : "transparent",
                    }}
                  >
                    <span>{opt.label}</span>
                    {current === opt.value && (
                      <Check
                        className="w-3.5 h-3.5"
                        style={{ color: accent }}
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      }

      case "combobox": {
        const items = [
          "rune_kit::button",
          "rune_kit::card",
          "rune_kit::dialog",
          "rune_kit::select",
          "rune_kit::table",
        ];
        const q = comboQuery ?? String(props.query ?? "");
        const filtered = items.filter((item) =>
          item.toLowerCase().includes(q.toLowerCase()),
        );
        return (
          <div className={`w-full ${mini ? "max-w-[200px]" : "max-w-[300px]"}`}>
            <div className="relative flex items-center">
              <Search
                className="w-3.5 h-3.5 absolute left-3 opacity-50"
                style={{ color: muted }}
              />
              <input
                type="text"
                value={q}
                onChange={(e) => setComboQuery(e.target.value)}
                placeholder={String(
                  props.placeholder ?? "Filter components...",
                )}
                aria-label="Preview combobox filter"
                style={{
                  backgroundColor: surface,
                  color: text,
                  border: `1px solid ${border}`,
                  borderRadius: rMd,
                }}
                className="w-full h-9 pl-8 pr-3 text-[13px] outline-none"
              />
            </div>
            {!mini && (
              <div
                style={{
                  backgroundColor: surface,
                  border: `1px solid ${border}`,
                  borderRadius: rMd,
                }}
                className="mt-1.5 py-1 divide-y"
              >
                {filtered.length === 0 ? (
                  <div className="px-3 py-2 text-xs" style={{ color: muted }}>
                    No matching modules
                  </div>
                ) : (
                  filtered.slice(0, 4).map((item) => (
                    <div
                      key={item}
                      className="px-3 py-1.5 font-mono text-xs border-0"
                      style={{ color: text }}
                    >
                      {item}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        );
      }

      case "progress": {
        const val = Math.min(100, Math.max(0, Number(props.value) || 0));
        const indeterminate = Boolean(props.indeterminate);
        return (
          <div
            className={`w-full ${mini ? "max-w-[200px]" : "max-w-[320px]"} flex flex-col gap-1.5`}
          >
            {Boolean(props.showLabel) && (
              <div
                className="flex items-center justify-between text-xs font-medium tabular-nums"
                style={{ color: muted }}
              >
                <span>Compiling crate</span>
                <span style={{ color: text }}>
                  {indeterminate ? "Working..." : `${val}%`}
                </span>
              </div>
            )}
            <div
              style={{
                backgroundColor: isDark ? "#23262F" : "#E2E8F0",
                borderRadius: rSm,
              }}
              className="w-full h-2 overflow-hidden"
            >
              <div
                style={{
                  backgroundColor: accent,
                  width: indeterminate ? "45%" : `${val}%`,
                  borderRadius: rSm,
                }}
                className={`h-full transition-all duration-300 ${indeterminate ? "animate-pulse translate-x-1/2" : ""}`}
              />
            </div>
          </div>
        );
      }

      case "spinner": {
        const size = String(props.size ?? "md");
        const dim =
          size === "sm" ? "w-3.5 h-3.5" : size === "lg" ? "w-7 h-7" : "w-5 h-5";
        return (
          <div className="inline-flex items-center gap-2.5">
            <Loader2
              className={`${dim} animate-spin`}
              style={{ color: accent }}
            />
            {Boolean(props.label) && (
              <span
                className="text-[13px] font-medium"
                style={{ color: muted }}
              >
                {String(props.label)}
              </span>
            )}
          </div>
        );
      }

      case "skeleton": {
        const lines = mini
          ? 2
          : Math.min(6, Math.max(1, Number(props.lines) || 3));
        const bg = isDark ? "#23262F" : "#E2E8F0";
        return (
          <div
            className={`w-full ${mini ? "max-w-[200px]" : "max-w-[320px]"} flex items-start gap-3`}
          >
            {Boolean(props.showAvatar) && (
              <div
                className="w-9 h-9 rounded-full shrink-0 animate-pulse"
                style={{ backgroundColor: bg }}
              />
            )}
            <div className="flex-1 flex flex-col gap-2 pt-1">
              {Array.from({ length: lines }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-2.5 rounded animate-pulse"
                  style={{
                    backgroundColor: bg,
                    width: idx === 0 ? "48%" : idx % 2 === 1 ? "94%" : "72%",
                  }}
                />
              ))}
            </div>
          </div>
        );
      }

      case "toast": {
        const tone = String(props.tone ?? "success");
        const color =
          tone === "danger"
            ? "#EF4444"
            : tone === "warning"
              ? "#F59E0B"
              : tone === "success"
                ? "#10B981"
                : accent;
        if (!toastVisible && !mini) {
          return (
            <button
              type="button"
              onClick={() => setToastVisible(true)}
              style={{
                backgroundColor: surface,
                color: text,
                border: `1px solid ${border}`,
                borderRadius: rMd,
              }}
              className="px-3.5 py-2 text-xs font-medium"
            >
              Show Toast Again
            </button>
          );
        }
        return (
          <div
            style={{
              backgroundColor: surface,
              border: `1px solid ${border}`,
              borderRadius: rLg,
            }}
            className={`w-full ${mini ? "max-w-[220px] p-2.5" : "max-w-[340px] p-3.5"} shadow-sm flex items-start justify-between gap-3`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <CheckCircle2
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color }}
              />
              <div className="min-w-0">
                <div
                  className="text-[13px] font-semibold truncate"
                  style={{ color: text }}
                >
                  {String(props.title ?? "Export bundle written")}
                </div>
                {!mini && (
                  <div className="text-xs mt-0.5" style={{ color: muted }}>
                    {String(
                      props.description ?? "Saved 7 files to ./my-rune-app",
                    )}
                  </div>
                )}
              </div>
            </div>
            {!mini && (
              <button
                type="button"
                onClick={() => setToastVisible(false)}
                aria-label="Dismiss toast"
                className="p-0.5 rounded hover:opacity-75"
                style={{ color: muted }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      }

      case "tabs": {
        const items = ["Preview", "Rust Code", "API Docs"];
        const underline = props.variant === "underline";
        const fullWidth = Boolean(props.fullWidth);
        return (
          <div className={fullWidth ? "w-full max-w-[360px]" : ""}>
            <div
              style={
                underline
                  ? { borderBottom: `1px solid ${border}` }
                  : {
                      backgroundColor: isDark ? "#1A1D24" : "#E7E9EE",
                      borderRadius: rMd,
                    }
              }
              className={`flex items-center gap-1 ${underline ? "" : "p-1"}`}
            >
              {items.map((label, idx) => {
                const active = tabIdx === idx;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setTabIdx(idx)}
                    style={
                      underline
                        ? {
                            color: active ? text : muted,
                            borderBottom: `2px solid ${active ? accent : "transparent"}`,
                          }
                        : {
                            backgroundColor: active ? surface : "transparent",
                            color: active ? text : muted,
                            borderRadius: rSm,
                          }
                    }
                    className={`${fullWidth ? "flex-1" : ""} px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case "accordion": {
        const sections = [
          {
            title: "Desktop target",
            body: "Uses native wgpu Metal, DX12, or Vulkan backend.",
          },
          {
            title: "Android target",
            body: "Ships touch-safe hit padding and NDK lifecycle hooks.",
          },
        ];
        return (
          <div
            style={{
              backgroundColor: surface,
              border: `1px solid ${border}`,
              borderRadius: rMd,
            }}
            className={`w-full ${mini ? "max-w-[220px]" : "max-w-[360px]"} divide-y overflow-hidden`}
          >
            {sections.map((sec, idx) => {
              const isOpen = openAccordion.includes(idx);
              return (
                <div key={sec.title} style={{ borderColor: border }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (props.multiple) {
                        setOpenAccordion((prev) =>
                          prev.includes(idx)
                            ? prev.filter((i) => i !== idx)
                            : [...prev, idx],
                        );
                      } else {
                        setOpenAccordion(isOpen ? [] : [idx]);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold"
                    style={{ color: text }}
                  >
                    <span>{sec.title}</span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-90" : ""}`}
                      style={{ color: muted }}
                    />
                  </button>
                  {isOpen && !mini && (
                    <div
                      className="px-3.5 pb-3 text-xs leading-relaxed"
                      style={{ color: muted }}
                    >
                      {sec.body}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      }

      case "dialog": {
        if (mini) {
          return (
            <div
              style={{
                backgroundColor: surface,
                border: `1px solid ${border}`,
                borderRadius: rLg,
              }}
              className="w-full max-w-[210px] p-3 shadow-sm"
            >
              <div className="text-xs font-semibold" style={{ color: text }}>
                Export Rust Crate
              </div>
              <div className="text-[11px] mt-1" style={{ color: muted }}>
                Cargo.toml + theme.rs
              </div>
              <div className="mt-2.5 flex justify-end gap-1.5">
                <span
                  className="px-2 py-0.5 text-[10px] font-medium"
                  style={{
                    backgroundColor: accent,
                    color: accentInk,
                    borderRadius: rSm,
                  }}
                >
                  Generate
                </span>
              </div>
            </div>
          );
        }
        return (
          <div className="w-full max-w-[380px] flex flex-col items-center gap-3">
            {!dialogOpen ? (
              <button
                type="button"
                onClick={() => setDialogOpen(true)}
                style={{
                  backgroundColor: accent,
                  color: accentInk,
                  borderRadius: rMd,
                }}
                className="px-4 py-2 text-xs font-medium hover:opacity-90 transition-opacity"
              >
                Open Dialog Preview
              </button>
            ) : (
              <div
                style={{
                  backgroundColor: surface,
                  border: `1px solid ${border}`,
                  borderRadius: rLg,
                }}
                className="w-full p-5 shadow-xl"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="font-display font-semibold text-base"
                    style={{ color: text }}
                  >
                    {String(props.title ?? "Export Rust Crate")}
                  </div>
                  <button
                    type="button"
                    aria-label="Close dialog preview"
                    onClick={() => setDialogOpen(false)}
                    style={{ color: muted }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p
                  className="mt-1.5 text-[13px] leading-relaxed"
                  style={{ color: muted }}
                >
                  {String(
                    props.description ??
                      "Generate Cargo.toml, theme.rs, and platform entry points.",
                  )}
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDialogOpen(false)}
                    style={{ color: text, borderRadius: rMd }}
                    className="px-3 py-1.5 text-xs font-medium hover:opacity-80"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setDialogOpen(false)}
                    style={{
                      backgroundColor: accent,
                      color: accentInk,
                      borderRadius: rMd,
                    }}
                    className="px-3.5 py-1.5 text-xs font-medium"
                  >
                    {String(props.confirmLabel ?? "Generate Files")}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      }

      case "popover": {
        return (
          <div className="relative inline-flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setPopoverOpen((p) => !p)}
              style={{
                backgroundColor: surface,
                color: text,
                border: `1px solid ${border}`,
                borderRadius: rMd,
              }}
              className="px-3.5 py-1.5 text-xs font-medium"
            >
              {String(props.triggerLabel ?? "Theme Options")}
            </button>
            {(popoverOpen || mini) && (
              <div
                style={{
                  backgroundColor: surface,
                  border: `1px solid ${border}`,
                  borderRadius: rMd,
                }}
                className={`${mini ? "w-44 p-2.5" : "w-56 p-3.5"} shadow-lg`}
              >
                <div className="text-xs font-semibold" style={{ color: text }}>
                  Kit Preset
                </div>
                <div
                  className="text-[11px] mt-0.5 leading-snug"
                  style={{ color: muted }}
                >
                  Switch tokens live with zero recompile.
                </div>
              </div>
            )}
          </div>
        );
      }

      case "split-view": {
        return (
          <div
            style={{
              backgroundColor: surface,
              border: `1px solid ${border}`,
              borderRadius: rMd,
            }}
            className={`w-full ${mini ? "h-20 max-w-[220px]" : "h-36 max-w-[440px]"} flex overflow-hidden`}
          >
            <div
              style={{
                backgroundColor: canvas,
                borderRight: `1px solid ${border}`,
                width: mini
                  ? "36%"
                  : `${Math.min(180, Math.max(96, Number(props.ratio) * 0.6 || 130))}px`,
              }}
              className="p-2.5 text-[11px] font-medium shrink-0"
            >
              <div style={{ color: text }}>Sidebar</div>
              {!mini && (
                <div
                  className="mt-1 opacity-60 font-mono text-[10px]"
                  style={{ color: muted }}
                >
                  resizable
                </div>
              )}
            </div>
            <div className="flex-1 p-2.5 text-[11px]" style={{ color: muted }}>
              <div className="font-medium" style={{ color: text }}>
                Main Canvas
              </div>
              {!mini && <div className="mt-1">SplitView::horizontal()</div>}
            </div>
          </div>
        );
      }

      case "data-table": {
        const rows = [
          { name: "rune-core", target: "All", count: 14 },
          { name: "rune-kit", target: "All", count: 22 },
          { name: "kit-gallery", target: "Desktop / Web", count: 38 },
        ];
        const sorted = [...rows].sort((a, b) =>
          sortAsc ? a.count - b.count : b.count - a.count,
        );
        return (
          <div
            style={{
              backgroundColor: surface,
              border: `1px solid ${border}`,
              borderRadius: rMd,
            }}
            className={`w-full ${mini ? "max-w-[220px]" : "max-w-[420px]"} overflow-hidden text-xs`}
          >
            <table className="w-full border-collapse">
              <thead>
                <tr
                  style={{
                    backgroundColor: canvas,
                    borderBottom: `1px solid ${border}`,
                    color: muted,
                  }}
                >
                  <th className="text-left px-3 py-2 font-medium">Crate</th>
                  {!mini && (
                    <th className="text-left px-3 py-2 font-medium">Target</th>
                  )}
                  <th className="text-right px-3 py-2 font-medium">
                    <button
                      type="button"
                      onClick={() => setSortAsc((s) => !s)}
                      className="hover:opacity-80"
                    >
                      Items {sortAsc ? "↑" : "↓"}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r, i) => (
                  <tr
                    key={r.name}
                    style={{
                      borderTop: i > 0 ? `1px solid ${border}` : "none",
                      backgroundColor:
                        props.striped && i % 2 === 1 ? canvas : "transparent",
                      color: text,
                    }}
                  >
                    <td
                      className={`px-3 font-mono ${props.compact ? "py-1.5" : "py-2.5"}`}
                    >
                      {r.name}
                    </td>
                    {!mini && (
                      <td
                        className={`px-3 ${props.compact ? "py-1.5" : "py-2.5"}`}
                        style={{ color: muted }}
                      >
                        {r.target}
                      </td>
                    )}
                    <td
                      className={`px-3 text-right font-mono tabular-nums ${props.compact ? "py-1.5" : "py-2.5"}`}
                    >
                      {r.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case "tree-view": {
        const toggleDir = (id: string) =>
          setExpandedDirs((prev) =>
            prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id],
          );
        return (
          <div
            style={{
              backgroundColor: surface,
              border: `1px solid ${border}`,
              borderRadius: rMd,
            }}
            className={`w-full ${mini ? "max-w-[200px] p-2" : "max-w-[280px] p-3"} text-xs font-mono`}
          >
            <button
              type="button"
              onClick={() => toggleDir("crates")}
              className="w-full flex items-center gap-1.5 py-1 hover:opacity-80"
              style={{ color: text }}
            >
              <ChevronRight
                className={`w-3.5 h-3.5 transition-transform ${expandedDirs.includes("crates") ? "rotate-90" : ""}`}
              />
              <Folder className="w-3.5 h-3.5" style={{ color: accent }} />
              <span>crates</span>
            </button>
            {expandedDirs.includes("crates") && (
              <div
                className="pl-4"
                style={
                  props.showGuides
                    ? { borderLeft: `1px solid ${border}`, marginLeft: "7px" }
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => toggleDir("rune-kit")}
                  className="w-full flex items-center gap-1.5 py-1 hover:opacity-80"
                  style={{ color: text }}
                >
                  <ChevronRight
                    className={`w-3.5 h-3.5 transition-transform ${expandedDirs.includes("rune-kit") ? "rotate-90" : ""}`}
                  />
                  <Folder className="w-3.5 h-3.5 opacity-70" />
                  <span>rune-kit</span>
                </button>
                {expandedDirs.includes("rune-kit") && !mini && (
                  <div
                    className="pl-4"
                    style={
                      props.showGuides
                        ? {
                            borderLeft: `1px solid ${border}`,
                            marginLeft: "7px",
                          }
                        : undefined
                    }
                  >
                    {["button.rs", "dialog.rs", "lib.rs"].map((file) => (
                      <button
                        key={file}
                        type="button"
                        onClick={() => setSelectedFile(file)}
                        style={{
                          color: selectedFile === file ? accent : muted,
                          backgroundColor:
                            selectedFile === file
                              ? `${accent}14`
                              : "transparent",
                          borderRadius: rSm,
                        }}
                        className="w-full flex items-center gap-1.5 py-1 px-1.5 text-left"
                      >
                        <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{file}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      }

      default:
        return (
          <div className="text-xs" style={{ color: muted }}>
            Interactive preview ready
          </div>
        );
    }
  };

  if (mini) {
    return (
      <div className="w-full flex items-center justify-center pointer-events-none select-none">
        {renderWidget()}
      </div>
    );
  }

  // Full framed preview stage adapting to Desktop, Android, and Web targets
  const frameWidth =
    platform === "android" ? "max-w-[360px]" : "w-full max-w-[680px]";
  const chromeLabel =
    platform === "android"
      ? "Android · 44dp touch"
      : platform === "web"
        ? "Web · Wasm canvas"
        : "Desktop · wgpu";

  return (
    <div
      style={{ backgroundColor: canvas, borderColor: border }}
      className={`${frameWidth} mx-auto rounded-xl border overflow-hidden transition-all duration-200 shadow-sm`}
    >
      {/* Subtle platform frame bar */}
      <div
        style={{
          backgroundColor: surface,
          borderBottom: `1px solid ${border}`,
          color: muted,
        }}
        className="flex items-center justify-between gap-3 px-3.5 py-2 text-[11px] font-mono"
      >
        <span className="whitespace-nowrap truncate">{chromeLabel}</span>
        <span className="whitespace-nowrap shrink-0">
          {kit} · {theme}
        </span>
      </div>
      <div className="preview-stage-grid min-h-[250px] p-6 sm:p-8 flex items-center justify-center">
        {inspectorStyle ? (
          <div
            data-testid="inspector-surface"
            style={{
              backgroundColor: surface,
              border: `${inspectorStyle.borderWidth}px solid ${border}`,
              borderRadius: `${inspectorStyle.borderRadius}px`,
              padding: `${inspectorStyle.padding}px`,
              boxShadow: getElevationBoxShadow(inspectorStyle.elevation, theme),
            }}
            className="transition-all duration-150 flex items-center justify-center max-w-full"
          >
            {renderWidget()}
          </div>
        ) : (
          renderWidget()
        )}
      </div>
    </div>
  );
}
