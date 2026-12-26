import { useState } from "react";
import { Check, Code2, Copy, RotateCcw } from "lucide-react";
import {
  ELEVATION_OPTIONS,
  ElevationLevel,
  formatInspectorRustChain,
  InspectorStyleState,
  PADDING_PRESETS,
} from "../utils/inspectorStyle";

interface ComponentInspectorPanelProps {
  value: InspectorStyleState;
  onChange: (next: InspectorStyleState) => void;
  onReset: () => void;
  onApplyToCode: () => void;
  appliedRecently?: boolean;
}

export function ComponentInspectorPanel({
  value,
  onChange,
  onReset,
  onApplyToCode,
  appliedRecently = false,
}: ComponentInspectorPanelProps) {
  const [copiedChain, setCopiedChain] = useState(false);

  const rustChain = formatInspectorRustChain(value);
  const activeElevation =
    ELEVATION_OPTIONS.find((e) => e.id === value.elevation) ||
    ELEVATION_OPTIONS[0];

  const handleCopyChain = async () => {
    try {
      await navigator.clipboard.writeText(rustChain);
    } catch {
      const area = document.createElement("textarea");
      area.value = rustChain;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    setCopiedChain(true);
    window.setTimeout(() => setCopiedChain(false), 1600);
  };

  return (
    <section
      aria-labelledby="playground-inspector-title"
      className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-4 sm:p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[#1E222B]">
        <div>
          <h2
            id="playground-inspector-title"
            className="font-display font-semibold text-sm text-slate-900 dark:text-white"
          >
            Component Inspector
          </h2>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
            Tune padding, border radius, and elevation live.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          aria-label="Reset inspector properties"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Sliders Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Padding */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="insp-padding"
              className="font-medium text-slate-700 dark:text-slate-300"
            >
              Padding
            </label>
            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {value.padding}px
            </span>
          </div>
          <input
            id="insp-padding"
            type="range"
            min={0}
            max={48}
            step={2}
            value={value.padding}
            onChange={(e) =>
              onChange({ ...value, padding: Number(e.target.value) })
            }
            className="w-full accent-[#D9480F]"
          />
          <div className="flex items-center gap-1">
            {PADDING_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => onChange({ ...value, padding: preset.value })}
                className={`flex-1 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                  value.padding === preset.value
                    ? "border-[#D9480F]/50 bg-[#D9480F]/10 dark:bg-[#FB923C]/15 text-[#C2410C] dark:text-[#FDBA74]"
                    : "border-slate-200 dark:border-[#232730] text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Border Radius */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="insp-radius"
              className="font-medium text-slate-700 dark:text-slate-300"
            >
              Border Radius
            </label>
            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {value.borderRadius}px
            </span>
          </div>
          <input
            id="insp-radius"
            type="range"
            min={0}
            max={28}
            step={1}
            value={value.borderRadius}
            onChange={(e) =>
              onChange({ ...value, borderRadius: Number(e.target.value) })
            }
            className="w-full accent-[#D9480F]"
          />
          <div className="flex items-center gap-1">
            {[
              { label: "Sharp", val: 0 },
              { label: "Soft", val: 8 },
              { label: "Round", val: 16 },
              { label: "Pill", val: 24 },
            ].map((p) => (
              <button
                key={p.val}
                type="button"
                onClick={() => onChange({ ...value, borderRadius: p.val })}
                className={`flex-1 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                  value.borderRadius === p.val
                    ? "border-[#D9480F]/50 bg-[#D9480F]/10 dark:bg-[#FB923C]/15 text-[#C2410C] dark:text-[#FDBA74]"
                    : "border-slate-200 dark:border-[#232730] text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Elevation & Border Width */}
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_160px] gap-4 items-start">
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Elevation
          </span>
          <div
            role="group"
            aria-label="Component elevation level"
            className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]"
          >
            {ELEVATION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChange({ ...value, elevation: opt.id as ElevationLevel })
                }
                className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  value.elevation === opt.id
                    ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {activeElevation.description}
          </p>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Border Width
          </span>
          <div
            role="group"
            aria-label="Component border width"
            className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]"
          >
            {[0, 1, 2, 3].map((bw) => (
              <button
                key={bw}
                type="button"
                onClick={() => onChange({ ...value, borderWidth: bw })}
                className={`py-1.5 text-xs font-mono font-medium rounded-md tabular-nums transition-colors ${
                  value.borderWidth === bw
                    ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {bw}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Rust Modifier Chain Output + Actions */}
      <div className="pt-3 border-t border-slate-100 dark:border-[#1E222B] space-y-2.5">
        <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0F14] border border-slate-200 dark:border-[#232730] font-mono text-[11.5px] text-[#C2410C] dark:text-[#FB923C] overflow-x-auto whitespace-nowrap">
          {rustChain}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopyChain}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
          >
            {copiedChain ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedChain ? "Copied" : "Copy Modifiers"}</span>
          </button>
          <button
            type="button"
            onClick={onApplyToCode}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            {appliedRecently ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Code2 className="w-3.5 h-3.5" />
            )}
            <span>{appliedRecently ? "Applied to Code" : "Apply to Code"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
