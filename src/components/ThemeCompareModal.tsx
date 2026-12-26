import { useEffect, useMemo, useState } from "react";
import { Check, Globe, Monitor, Moon, Smartphone, Sun, X } from "lucide-react";
import {
  getComponentById,
  getDefaultProps,
  RUNE_COMPONENTS,
} from "../data/components";
import { getContrastInk, getKitAccent, KIT_PRESETS } from "../data/tokens";
import { KitPreset, PlatformTarget, ThemeMode } from "../types/rune";
import { contrastRatio } from "../utils/testingChecks";
import { ComponentPreview } from "./ComponentPreview";

type ComparePolarity = "light" | "dark" | "both";

interface ThemeCompareModalProps {
  open: boolean;
  componentId: string;
  initialProps?: Record<string, string | boolean | number> | null;
  activeKit: KitPreset;
  studioTheme: ThemeMode;
  platform: PlatformTarget;
  accentHex: string;
  onClose: () => void;
  onApplyKit: (kit: KitPreset) => void;
}

const KITS: KitPreset[] = ["neutral", "opencode", "palette"];

export function ThemeCompareModal({
  open,
  componentId,
  initialProps,
  activeKit,
  studioTheme,
  platform,
  accentHex,
  onClose,
  onApplyKit,
}: ThemeCompareModalProps) {
  const [selectedId, setSelectedId] = useState<string>(componentId || "button");
  const [polarity, setPolarity] = useState<ComparePolarity>(studioTheme);
  const [previewPlatform, setPreviewPlatform] =
    useState<PlatformTarget>(platform);

  useEffect(() => {
    if (open) {
      setSelectedId(
        componentId && getComponentById(componentId) ? componentId : "button",
      );
      setPolarity(studioTheme);
      setPreviewPlatform(platform);
    }
  }, [open, componentId, studioTheme, platform]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const doc = useMemo(
    () => getComponentById(selectedId) || RUNE_COMPONENTS[0],
    [selectedId],
  );

  const previewProps = useMemo(() => {
    if (initialProps && selectedId === componentId) {
      return initialProps;
    }
    return getDefaultProps(doc);
  }, [doc, initialProps, selectedId, componentId]);

  if (!open) return null;

  const modesToShow: ThemeMode[] =
    polarity === "both" ? ["light", "dark"] : [polarity];
  const primaryMode: ThemeMode = polarity === "dark" ? "dark" : "light";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        aria-label="Close theme comparison modal"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="theme-compare-title"
        className="relative z-10 w-full max-w-[1260px] max-h-[90vh] flex flex-col rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-[#232730] bg-slate-50/70 dark:bg-[#14171D]">
          <div className="min-w-0">
            <h2
              id="theme-compare-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-white"
            >
              Side-by-Side Kit Comparison
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Compare neutral, opencode, and palette semantic tokens on any
              component in real time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Component Picker */}
            <div className="flex items-center gap-2">
              <label htmlFor="compare-component" className="sr-only">
                Component to compare
              </label>
              <select
                id="compare-component"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#0F1115] text-slate-900 dark:text-slate-100 outline-none focus:border-[#D9480F]"
              >
                {RUNE_COMPONENTS.map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Platform Target */}
            <div
              role="group"
              aria-label="Comparison platform"
              className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#1B1F27]"
            >
              {(
                [
                  { id: "desktop", label: "Desktop", Icon: Monitor },
                  { id: "android", label: "Android", Icon: Smartphone },
                  { id: "web", label: "Web", Icon: Globe },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPreviewPlatform(id)}
                  aria-label={`Compare on ${label}`}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    previewPlatform === id
                      ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            {/* Light / Dark / Both Polarity */}
            <div
              role="group"
              aria-label="Comparison theme polarity"
              className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#1B1F27]"
            >
              {(
                [
                  { id: "light", label: "Light", Icon: Sun },
                  { id: "dark", label: "Dark", Icon: Moon },
                  { id: "both", label: "Both", Icon: null },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPolarity(id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    polarity === id
                      ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {Icon && <Icon className="w-3 h-3" />}
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3-Column Comparison Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            {KITS.map((kitId) => {
              const preset = KIT_PRESETS[kitId];
              const isActive = activeKit === kitId;
              const isDarkMetric = primaryMode === "dark";
              const accent = getKitAccent(kitId, primaryMode, accentHex);
              const accentInk = getContrastInk(accent);
              const surface = isDarkMetric
                ? preset.surfaceDark
                : preset.surfaceLight;
              const canvas = isDarkMetric
                ? preset.canvasDark
                : preset.canvasLight;
              const text = isDarkMetric ? preset.textDark : preset.textLight;
              const textContrast = contrastRatio(text, surface);
              const accentContrast = contrastRatio(accentInk, accent);

              return (
                <section
                  key={kitId}
                  aria-label={`${preset.label} kit comparison`}
                  className={`flex flex-col rounded-xl border overflow-hidden transition-colors ${
                    isActive
                      ? "border-[#D9480F]/60 dark:border-[#FB923C]/60 bg-slate-50/40 dark:bg-[#14171D]"
                      : "border-slate-200 dark:border-[#232730] bg-white dark:bg-[#0F1115]"
                  }`}
                >
                  {/* Column header */}
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-[#232730] flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                          {preset.label}
                        </h3>
                        {isActive && (
                          <span className="text-[11px] font-mono text-[#C2410C] dark:text-[#FB923C]">
                            · Active
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-slate-500 dark:text-slate-400">
                        {preset.description}
                      </p>
                    </div>
                  </div>

                  {/* Live Preview Stage(s) */}
                  <div className="p-4 flex-1 flex flex-col gap-3 justify-center">
                    {modesToShow.map((mode) => {
                      const stageCanvas =
                        mode === "dark"
                          ? preset.canvasDark
                          : preset.canvasLight;
                      const stageBorder =
                        mode === "dark"
                          ? preset.borderDark
                          : preset.borderLight;
                      const stageMuted =
                        mode === "dark" ? preset.mutedDark : preset.mutedLight;
                      return (
                        <div
                          key={mode}
                          style={{
                            backgroundColor: stageCanvas,
                            borderColor: stageBorder,
                          }}
                          className="rounded-lg border overflow-hidden"
                        >
                          <div
                            style={{
                              borderBottom: `1px solid ${stageBorder}`,
                              color: stageMuted,
                            }}
                            className="px-3 py-1.5 flex items-center justify-between text-[11px] font-mono"
                          >
                            <span>
                              {mode === "dark" ? "Dark" : "Light"} ·{" "}
                              {previewPlatform}
                            </span>
                            <span>{kitId}</span>
                          </div>
                          <div className="min-h-[168px] p-4 flex items-center justify-center">
                            <ComponentPreview
                              componentId={doc.id}
                              props={previewProps}
                              kit={kitId}
                              theme={mode}
                              platform={previewPlatform}
                              accentHex={accentHex}
                              mini
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Token Specs Table */}
                  <div className="px-4 py-3 border-t border-slate-100 dark:border-[#1E222B] divide-y divide-slate-100 dark:divide-[#1E222B] text-xs">
                    <div className="py-1.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Accent ({primaryMode})
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                        <span
                          className="w-3 h-3 rounded border border-black/10 dark:border-white/15 shrink-0"
                          style={{ backgroundColor: accent }}
                        />
                        <span>{accent.toUpperCase()}</span>
                      </span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Surface / Canvas
                      </span>
                      <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                        {surface.toUpperCase()} / {canvas.toUpperCase()}
                      </span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Radius (sm / md / lg)
                      </span>
                      <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                        {preset.radiusSm} / {preset.radiusMd} /{" "}
                        {preset.radiusLg}px
                      </span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Elevation
                      </span>
                      <span className="font-mono text-slate-800 dark:text-slate-200 capitalize">
                        {preset.shadowStyle}
                      </span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Contrast (text / accent)
                      </span>
                      <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                        {textContrast.toFixed(1)}:1 /{" "}
                        {accentContrast.toFixed(1)}:1
                      </span>
                    </div>
                  </div>

                  {/* Column Action */}
                  <div className="p-4 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onApplyKit(kitId);
                        onClose();
                      }}
                      className={`w-full h-9 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        isActive
                          ? "bg-[#D9480F]/12 text-[#C2410C] dark:bg-[#FB923C]/15 dark:text-[#FDBA74] border border-[#D9480F]/30"
                          : "bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90"
                      }`}
                    >
                      {isActive && <Check className="w-3.5 h-3.5" />}
                      <span>
                        {isActive
                          ? `${preset.label} Active`
                          : `Use ${preset.label} Kit`}
                      </span>
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
