import { ACCENT_SWATCHES, getContrastInk, KIT_PRESETS } from "../data/tokens";
import { CustomTokenState, KitPreset, ThemeMode } from "../types/rune";
import { generateThemeRust } from "../utils/rustGenerator";
import { CodeBlock } from "./CodeBlock";

interface TokensViewProps {
  tokens: CustomTokenState;
  theme: ThemeMode;
  onChange: (next: CustomTokenState) => void;
  onApplyKit: (kit: KitPreset) => void;
}

export function TokensView({
  tokens,
  theme,
  onChange,
  onApplyKit,
}: TokensViewProps) {
  const preset = KIT_PRESETS[tokens.kitBase];
  const generated = generateThemeRust(tokens, tokens.kitBase);
  const activeAccent =
    tokens.kitBase === "palette"
      ? tokens.accentHex
      : theme === "dark"
        ? preset.accentDark
        : preset.accentLight;
  const rSm = Math.round(preset.radiusSm * tokens.radiusScale);
  const rMd = Math.round(preset.radiusMd * tokens.radiusScale);
  const rLg = Math.round(preset.radiusLg * tokens.radiusScale);

  const previewModes: ThemeMode[] = ["light", "dark"];

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
      <div className="pb-6 border-b border-slate-200 dark:border-[#232730]">
        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
          rune_kit::Kit · Palette · Elevation · Radius · Motion
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Design Tokens
        </h1>
        <p className="mt-2 text-[15px] text-slate-600 dark:text-slate-400 max-w-2xl">
          Customize semantic Kit values and copy the generated{" "}
          <code className="font-mono text-slate-800 dark:text-slate-200">
            src/theme.rs
          </code>{" "}
          directly into your Rune crate.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-6 items-start">
        {/* Controls */}
        <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-5 space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Base Kit Preset
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]">
              {(["neutral", "opencode", "palette"] as KitPreset[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    onChange({ ...tokens, kitBase: k });
                    onApplyKit(k);
                  }}
                  className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                    tokens.kitBase === k
                      ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Custom Accent
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {tokens.accentHex}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {ACCENT_SWATCHES.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  title={swatch.name}
                  aria-label={`Select ${swatch.name} accent`}
                  onClick={() => {
                    onChange({
                      ...tokens,
                      kitBase: "palette",
                      accentHex: swatch.hex,
                    });
                    onApplyKit("palette");
                  }}
                  style={{ backgroundColor: swatch.hex }}
                  className={`w-8 h-8 rounded-lg transition-transform hover:scale-105 ${
                    tokens.kitBase === "palette" &&
                    tokens.accentHex === swatch.hex
                      ? "ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#111318]"
                      : ""
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="tok-radius"
                className="font-semibold text-slate-700 dark:text-slate-300"
              >
                Radius Scale
              </label>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {tokens.radiusScale.toFixed(2)}× ({rMd}px md)
              </span>
            </div>
            <input
              id="tok-radius"
              type="range"
              min={0}
              max={1.6}
              step={0.1}
              value={tokens.radiusScale}
              onChange={(e) =>
                onChange({ ...tokens, radiusScale: Number(e.target.value) })
              }
              className="w-full accent-[#D9480F]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="tok-font"
                className="font-semibold text-slate-700 dark:text-slate-300"
              >
                Type Scale
              </label>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {tokens.fontScale.toFixed(2)}×
              </span>
            </div>
            <input
              id="tok-font"
              type="range"
              min={0.9}
              max={1.15}
              step={0.05}
              value={tokens.fontScale}
              onChange={(e) =>
                onChange({ ...tokens, fontScale: Number(e.target.value) })
              }
              className="w-full accent-[#D9480F]"
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Elevation
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]">
              {(["flat", "subtle", "elevated"] as const).map((el) => (
                <button
                  key={el}
                  type="button"
                  onClick={() => onChange({ ...tokens, elevationDepth: el })}
                  className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                    tokens.elevationDepth === el
                      ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {el}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Motion Spring
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]">
              {(["snappy", "balanced", "relaxed"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChange({ ...tokens, motionProfile: m })}
                  className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                    tokens.motionProfile === m
                      ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Light/Dark Comparison + Generated theme.rs */}
        <div className="space-y-5 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {previewModes.map((m) => {
              const dark = m === "dark";
              const accent =
                tokens.kitBase === "palette"
                  ? tokens.accentHex
                  : dark
                    ? preset.accentDark
                    : preset.accentLight;
              const bg = dark ? preset.canvasDark : preset.canvasLight;
              const surf = dark ? preset.surfaceDark : preset.surfaceLight;
              const bd = dark ? preset.borderDark : preset.borderLight;
              const ink = dark ? preset.textDark : preset.textLight;
              const mut = dark ? preset.mutedDark : preset.mutedLight;
              return (
                <div
                  key={m}
                  style={{
                    backgroundColor: bg,
                    borderColor: bd,
                    borderRadius: `${rLg}px`,
                  }}
                  className="p-5 border space-y-4"
                >
                  <div
                    className="flex items-center justify-between text-xs font-mono"
                    style={{ color: mut }}
                  >
                    <span className="capitalize">{m} theme</span>
                    <span>
                      {rSm}/{rMd}/{rLg}px
                    </span>
                  </div>
                  <div
                    style={{
                      backgroundColor: surf,
                      borderColor: bd,
                      borderRadius: `${rMd}px`,
                      boxShadow:
                        tokens.elevationDepth === "elevated"
                          ? dark
                            ? "0 10px 24px rgba(0,0,0,0.45)"
                            : "0 8px 20px rgba(15,23,42,0.08)"
                          : tokens.elevationDepth === "subtle"
                            ? dark
                              ? "0 2px 6px rgba(0,0,0,0.3)"
                              : "0 1px 3px rgba(15,23,42,0.05)"
                            : "none",
                    }}
                    className="p-4 border space-y-3"
                  >
                    <div
                      style={{
                        color: ink,
                        fontSize: `${15 * tokens.fontScale}px`,
                      }}
                      className="font-display font-semibold"
                    >
                      Semantic surface
                    </div>
                    <p
                      style={{
                        color: mut,
                        fontSize: `${12.5 * tokens.fontScale}px`,
                      }}
                    >
                      Mapped directly onto Kit::palette tokens.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <span
                        style={{
                          backgroundColor: accent,
                          color: getContrastInk(accent),
                          borderRadius: `${rSm}px`,
                        }}
                        className="px-3 py-1.5 text-xs font-medium"
                      >
                        Primary Action
                      </span>
                      <span
                        style={{
                          backgroundColor: bg,
                          color: ink,
                          border: `1px solid ${bd}`,
                          borderRadius: `${rSm}px`,
                        }}
                        className="px-3 py-1.5 text-xs font-medium"
                      >
                        Cancel
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <CodeBlock
            code={generated}
            language="rust"
            title="src/theme.rs"
            fileName="theme.rs"
          />
          <div className="sr-only">Active accent {activeAccent}</div>
        </div>
      </div>
    </div>
  );
}
