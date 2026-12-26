import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Keyboard,
  Maximize2,
  RotateCcw,
} from "lucide-react";
import {
  getComponentById,
  getDefaultProps,
  RUNE_COMPONENTS,
} from "../data/components";
import { KitPreset, ThemeMode } from "../types/rune";
import {
  BREAKPOINT_PRESETS,
  evaluateA11yChecks,
  getKeyboardChecklist,
  VISION_MODES,
  VisionMode,
} from "../utils/testingChecks";
import { ComponentPreview } from "./ComponentPreview";

interface TestingViewProps {
  kit: KitPreset;
  theme: ThemeMode;
  accentHex: string;
  onKitChange: (kit: KitPreset) => void;
}

type TestMode = "responsive" | "a11y" | "keyboard";

export function TestingView({
  kit,
  theme,
  accentHex,
  onKitChange,
}: TestingViewProps) {
  const [selectedId, setSelectedId] = useState<string>("button");
  const [mode, setMode] = useState<TestMode>("responsive");
  const [viewportWidth, setViewportWidth] = useState<number>(768);
  const [textScale, setTextScale] = useState<number>(1);
  const [visionMode, setVisionMode] = useState<VisionMode>("normal");
  const [verifiedKeys, setVerifiedKeys] = useState<string[]>([]);
  const [lastPressed, setLastPressed] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);

  const component = getComponentById(selectedId) || RUNE_COMPONENTS[0];
  const defaultProps = useMemo(
    () => getDefaultProps(component),
    [component.id],
  );
  const a11yChecks = useMemo(
    () =>
      evaluateA11yChecks(
        component,
        kit,
        theme,
        accentHex,
        viewportWidth,
        textScale,
      ),
    [component, kit, theme, accentHex, viewportWidth, textScale],
  );
  const kbChecklist = useMemo(
    () => getKeyboardChecklist(component),
    [component],
  );

  const passCount = a11yChecks.filter((c) => c.status === "pass").length;
  const activeVision =
    VISION_MODES.find((v) => v.id === visionMode) || VISION_MODES[0];

  useEffect(() => {
    setVerifiedKeys([]);
    setLastPressed(null);
  }, [component.id]);

  const handleKeyTest = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const keyName = e.key === " " ? "Space" : e.key;
    setLastPressed(keyName);
    const match = kbChecklist.find((item) => item.key === e.key);
    if (match) {
      e.preventDefault();
      setVerifiedKeys((prev) =>
        prev.includes(match.key) ? prev : [...prev, match.key],
      );
    }
  };

  const simulateFullKeyboardPass = () => {
    setVerifiedKeys(kbChecklist.map((k) => k.key));
    setLastPressed(kbChecklist[kbChecklist.length - 1]?.display || null);
  };

  const simulatedPlatform =
    viewportWidth <= 480 ? "android" : viewportWidth <= 900 ? "web" : "desktop";

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-7 sm:py-9 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#232730]">
        <div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            AccessKit · Keyboard Navigation · Responsive Breakpoints
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Interactive Testing
          </h1>
          <p className="mt-2 text-[15px] text-slate-600 dark:text-slate-400 max-w-2xl">
            Simulate responsive width breakpoints, WCAG contrast and
            color-vision legibility, and keyboard navigation sequences across
            every RuneKit component.
          </p>
        </div>

        {/* Component Selector + Kit Preset */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <label
              htmlFor="test-component"
              className="text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Component
            </label>
            <select
              id="test-component"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="h-9 px-3 text-[13px] font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#14171D] text-slate-900 dark:text-slate-100 outline-none focus:border-[#D9480F]"
            >
              {RUNE_COMPONENTS.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {comp.name} ({comp.a11yRole})
                </option>
              ))}
            </select>
          </div>

          <div
            role="group"
            aria-label="Testing kit preset"
            className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#171A21]"
          >
            {(["neutral", "opencode", "palette"] as KitPreset[]).map(
              (preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onKitChange(preset)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                    kit === preset
                      ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {preset}
                </button>
              ),
            )}
          </div>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Testing simulation modes"
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#171A21]">
          {(
            [
              {
                id: "responsive",
                label: "Responsive Breakpoints",
                Icon: Maximize2,
              },
              { id: "a11y", label: "Accessibility Checks", Icon: Eye },
              { id: "keyboard", label: "Keyboard Navigation", Icon: Keyboard },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === id
                  ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
          A11y: {passCount}/{a11yChecks.length} pass · Keyboard:{" "}
          {verifiedKeys.length}/{kbChecklist.length} tested
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
        {/* Live Simulated Preview Stage */}
        <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-5 sm:p-6 space-y-4 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">
              Viewport: {viewportWidth}px · Scale: {Math.round(textScale * 100)}
              %
            </span>
            <span>
              Vision: {activeVision.label} · {component.name}
            </span>
          </div>

          <div
            ref={stageRef}
            tabIndex={0}
            onKeyDown={handleKeyTest}
            aria-label={`Interactive test stage for ${component.name}`}
            style={{
              width: "100%",
              maxWidth: `${viewportWidth}px`,
              filter: activeVision.filter,
            }}
            className="mx-auto transition-[max-width] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#D9480F] rounded-xl"
          >
            <div
              style={{
                transform: `scale(${textScale})`,
                transformOrigin: "top center",
              }}
            >
              <ComponentPreview
                componentId={component.id}
                props={defaultProps}
                kit={kit}
                theme={theme}
                platform={simulatedPlatform}
                accentHex={accentHex}
              />
            </div>
          </div>

          {mode === "keyboard" && (
            <p className="text-center text-xs text-slate-500 dark:text-slate-400 pt-2">
              {lastPressed ? (
                <>
                  Last key detected:{" "}
                  <kbd className="px-1.5 py-0.5 font-mono text-[11px] rounded border border-slate-200 dark:border-[#2B303C] text-slate-800 dark:text-slate-100">
                    {lastPressed}
                  </kbd>
                </>
              ) : (
                "Click “Focus Test Stage” and press Tab, Enter, Space, arrows, or Esc to verify bindings."
              )}
            </p>
          )}
        </div>

        {/* Right Control & Audit Panel */}
        <aside className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-5 space-y-5">
          {mode === "responsive" && (
            <>
              <div className="space-y-3">
                <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  Breakpoint Presets
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {BREAKPOINT_PRESETS.map((bp) => {
                    const active = viewportWidth === bp.width;
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        onClick={() => setViewportWidth(bp.width)}
                        className={`p-2.5 rounded-lg border text-left transition-colors ${
                          active
                            ? "border-[#D9480F]/60 bg-[#D9480F]/8 dark:bg-[#FB923C]/12"
                            : "border-slate-200 dark:border-[#232730] hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-white">
                          <span>{bp.label}</span>
                          <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                            {bp.width}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {bp.platformHint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="test-width"
                    className="font-medium text-slate-700 dark:text-slate-300"
                  >
                    Custom Width
                  </label>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {viewportWidth}px
                  </span>
                </div>
                <input
                  id="test-width"
                  type="range"
                  min={320}
                  max={1080}
                  step={10}
                  value={viewportWidth}
                  onChange={(e) => setViewportWidth(Number(e.target.value))}
                  className="w-full accent-[#D9480F]"
                />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Text &amp; UI Scale
                </span>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]">
                  {[1, 1.15, 1.3].map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => setTextScale(scale)}
                      className={`py-1.5 text-xs font-mono font-medium rounded-md tabular-nums transition-colors ${
                        textScale === scale
                          ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {Math.round(scale * 100)}%
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {mode === "a11y" && (
            <>
              <div className="space-y-2">
                <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  Color Vision Simulation
                </h2>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]">
                  {VISION_MODES.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVisionMode(v.id)}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                        visionMode === v.id
                          ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                    Audit Results
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {passCount}/{a11yChecks.length} pass
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-[#1E222B]">
                  {a11yChecks.map((check) => (
                    <div
                      key={check.id}
                      className="py-2.5 flex items-start gap-2.5"
                    >
                      {check.status === "pass" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {check.label}
                          </span>
                          {check.metric && (
                            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                              {check.metric}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11.5px] leading-snug text-slate-500 dark:text-slate-400">
                          {check.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {mode === "keyboard" && (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  Key Bindings ({component.a11yRole})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setVerifiedKeys([]);
                    setLastPressed(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => stageRef.current?.focus()}
                  className="flex-1 h-9 px-3 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors"
                >
                  Focus Test Stage
                </button>
                <button
                  type="button"
                  onClick={simulateFullKeyboardPass}
                  className="h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
                >
                  Simulate Pass
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[#1E222B]">
                {kbChecklist.map((item) => {
                  const verified = verifiedKeys.includes(item.key);
                  return (
                    <div
                      key={item.key}
                      className="py-2.5 flex items-start gap-2.5"
                    >
                      <kbd
                        className={`min-w-[44px] h-6 px-1.5 inline-flex items-center justify-center rounded border font-mono text-[11px] font-medium shrink-0 ${
                          verified
                            ? "border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-700 dark:text-slate-200"
                        }`}
                      >
                        {item.display}
                      </kbd>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-slate-700 dark:text-slate-200 leading-snug">
                          {item.expectedAction}
                        </div>
                        <div
                          className={`mt-0.5 text-[11px] font-mono ${
                            verified
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-slate-400"
                          }`}
                        >
                          {verified ? "Verified" : "Waiting for key press"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
