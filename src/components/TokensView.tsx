import { type ChangeEvent, useId, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Archive,
  BookmarkPlus,
  Check,
  Code2,
  Columns2,
  Copy,
  Dices,
  Download,
  Eye,
  Globe,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import { ACCENT_SWATCHES, getContrastInk, KIT_PRESETS } from "../data/tokens";
import {
  CustomTokenState,
  KitPreset,
  PlatformTarget,
  ThemeMode,
} from "../types/rune";
import { generateThemeRust } from "../utils/rustGenerator";
import {
  CURATED_THEME_PRESETS,
  deleteThemeFromStorage,
  evaluateThemeContrast,
  generateRandomTheme,
  generateThemeFromSeed,
  HarmonyMode,
  hexToHsl,
  loadSavedThemesFromStorage,
  parseThemeJson,
  SavedCustomTheme,
  saveThemeToStorage,
  SEED_INSPIRATIONS,
  serializeThemeJson,
} from "../utils/themeGenerator";
import { CodeBlock } from "./CodeBlock";

interface TokensViewProps {
  tokens: CustomTokenState;
  theme: ThemeMode;
  onChange: (next: CustomTokenState) => void;
  onApplyKit: (kit: KitPreset) => void;
}

export function TokensView({
  tokens,
  theme: studioTheme,
  onChange,
  onApplyKit,
}: TokensViewProps) {
  const seedInputId = useId();
  const radiusInputId = useId();
  const fontInputId = useId();
  const [activeTab, setActiveTab] = useState<"preview" | "code" | "saved">(
    "preview",
  );
  const [previewLayout, setPreviewLayout] = useState<
    "split" | "light" | "dark"
  >("split");
  const [colorModeTab, setColorModeTab] = useState<"light" | "dark">("light");
  const [seedColor, setSeedColor] = useState<string>(
    tokens.accentHex || "#D9480F",
  );
  const [harmonyMode, setHarmonyMode] = useState<HarmonyMode>("analogous");
  const [previewPlatform, setPreviewPlatform] =
    useState<PlatformTarget>("desktop");
  const [themeNameInput, setThemeNameInput] = useState<string>(
    tokens.themeName || "Custom Theme",
  );
  const [savedThemes, setSavedThemes] = useState<SavedCustomTheme[]>(() =>
    loadSavedThemesFromStorage(),
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [testInputVal, setTestInputVal] = useState("Build with Rune");
  const [testSwitchOn, setTestSwitchOn] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const preset = KIT_PRESETS[tokens.kitBase];
  const generatedCode = useMemo(
    () => generateThemeRust(tokens, tokens.kitBase),
    [tokens],
  );
  const contrastReport = useMemo(() => evaluateThemeContrast(tokens), [tokens]);

  const rSm = Math.max(0, Math.round(preset.radiusSm * tokens.radiusScale));
  const rMd = Math.max(0, Math.round(preset.radiusMd * tokens.radiusScale));
  const rLg = Math.max(0, Math.round(preset.radiusLg * tokens.radiusScale));

  const showToast = (
    message: string,
    type: "success" | "error" = "success",
  ) => {
    setFeedback({ type, message });
    window.setTimeout(() => setFeedback(null), 2800);
  };

  const handleApplyPreset = (def: (typeof CURATED_THEME_PRESETS)[0]) => {
    onChange({ ...def.tokens });
    onApplyKit(def.tokens.kitBase);
    setSeedColor(def.seedHex);
    setThemeNameInput(def.name);
    showToast(`Applied "${def.name}" theme preset.`);
  };

  const handleGenerateFromSeed = () => {
    const next = generateThemeFromSeed(seedColor, {
      harmony: harmonyMode,
      kitBase: "palette",
      themeName:
        themeNameInput.toLowerCase().replace(/[^a-z0-9_]+/g, "_") ||
        "generated_theme",
      radiusScale: tokens.radiusScale,
      elevationDepth: tokens.elevationDepth,
      motionProfile: tokens.motionProfile,
    });
    onChange(next);
    onApplyKit("palette");
    showToast(`Generated harmonious ${harmonyMode} theme from ${seedColor}.`);
  };

  const handleRandomize = () => {
    const random = generateRandomTheme();
    onChange(random);
    onApplyKit("palette");
    setSeedColor(random.accentHex);
    setThemeNameInput("Surprise Theme");
    showToast(`Generated surprise ${random.motionProfile} theme.`);
  };

  const handleResetToKitDefaults = () => {
    const base = KIT_PRESETS[tokens.kitBase];
    onChange({
      kitBase: tokens.kitBase,
      accentHex: base.accentLight,
      radiusScale: 1.0,
      elevationDepth: "subtle",
      motionProfile: "snappy",
      fontScale: 1.0,
      themeName: `${tokens.kitBase}_default`,
      surfaceLight: undefined,
      surfaceDark: undefined,
      canvasLight: undefined,
      canvasDark: undefined,
      borderLight: undefined,
      borderDark: undefined,
      textLight: undefined,
      textDark: undefined,
      mutedLight: undefined,
      mutedDark: undefined,
    });
    setSeedColor(base.accentLight);
    showToast(`Reset colors to standard ${tokens.kitBase} defaults.`);
  };

  const handleSaveTheme = () => {
    const trimmed = themeNameInput.trim() || "My Custom Theme";
    const saved: SavedCustomTheme = {
      id: `theme-${Date.now().toString(36)}`,
      name: trimmed,
      savedAt: new Date().toISOString(),
      tokens: { ...tokens, themeName: trimmed },
    };
    const updated = saveThemeToStorage(saved);
    setSavedThemes(updated);
    showToast(`Saved theme "${trimmed}" to your library.`);
  };

  const handleLoadSavedTheme = (st: SavedCustomTheme) => {
    onChange(st.tokens);
    onApplyKit(st.tokens.kitBase);
    setSeedColor(st.tokens.accentHex);
    setThemeNameInput(st.name);
    showToast(`Loaded "${st.name}" theme.`);
  };

  const handleDeleteSavedTheme = (id: string, name: string) => {
    const updated = deleteThemeFromStorage(id);
    setSavedThemes(updated);
    showToast(`Deleted "${name}" theme.`);
  };

  const handleDownloadThemeRust = () => {
    const blob = new Blob([generatedCode], { type: "text/rust;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "theme.rs";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded theme.rs");
  };

  const handleDownloadThemeJson = () => {
    const jsonStr = serializeThemeJson(tokens, themeNameInput);
    const blob = new Blob([jsonStr], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${themeNameInput.toLowerCase().replace(/[^a-z0-9_-]+/g, "-") || "rune-theme"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported theme JSON preset.");
  };

  const handleImportThemeFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseThemeJson(text);
      if (!parsed.ok) {
        showToast(parsed.error, "error");
        return;
      }
      onChange(parsed.value);
      onApplyKit(parsed.value.kitBase);
      setSeedColor(parsed.value.accentHex);
      setThemeNameInput(parsed.value.name);
      showToast(`Imported and applied "${parsed.value.name}".`);
    } catch {
      showToast("Could not parse the selected JSON theme file.", "error");
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopiedCode(true);
      showToast("Copied theme.rs code to clipboard.");
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast("Failed to copy code to clipboard.", "error");
    }
  };

  // Color values active in editor
  const lightVals = {
    accent: tokens.accentHex || preset.accentLight,
    canvas: tokens.canvasLight || preset.canvasLight,
    surface: tokens.surfaceLight || preset.surfaceLight,
    border: tokens.borderLight || preset.borderLight,
    text: tokens.textLight || preset.textLight,
    muted: tokens.mutedLight || preset.mutedLight,
  };

  const darkVals = {
    accent: tokens.accentHex || preset.accentDark,
    canvas: tokens.canvasDark || preset.canvasDark,
    surface: tokens.surfaceDark || preset.surfaceDark,
    border: tokens.borderDark || preset.borderDark,
    text: tokens.textDark || preset.textDark,
    muted: tokens.mutedDark || preset.mutedDark,
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-7">
      {/* Header with Title & Action Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#232730]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
            <Palette className="w-3.5 h-3.5 text-[#D9480F] dark:text-[#FB923C]" />
            <span>rune_kit::Kit · Semantic Theme Settings &amp; Generator</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Theme Generator
          </h1>
          <p className="mt-1.5 text-[14.5px] text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Generate, fine-tune, and export custom RuneKit themes with real-time
            component previews, WCAG contrast verification, and full{" "}
            <code className="font-mono text-slate-800 dark:text-slate-200">
              src/theme.rs
            </code>{" "}
            code generation.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportThemeFile}
            className="hidden"
            aria-label="Import theme JSON preset"
          />
          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex items-center gap-1.5 h-8.5 px-3 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#111318] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            title="Randomize and surprise with a new harmonious palette"
          >
            <Dices className="w-3.5 h-3.5 text-[#D9480F] dark:text-[#FB923C]" />
            <span>Surprise Me</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 h-8.5 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#111318] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadThemeJson}
            className="inline-flex items-center gap-1.5 h-8.5 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#111318] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadThemeRust}
            className="inline-flex items-center gap-1.5 h-8.5 px-3.5 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>theme.rs</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {feedback && (
        <div
          role="status"
          className={`px-4 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-all ${
            feedback.type === "error"
              ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/40"
              : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40"
          }`}
        >
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Curated Theme Presets Strip */}
      <section aria-labelledby="curated-presets-title" className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span
            id="curated-presets-title"
            className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#D9480F] dark:text-[#FB923C]" />
            <span>Curated Theme Presets</span>
          </span>
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
            One-click aesthetic jumpstart
          </span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {CURATED_THEME_PRESETS.map((def) => {
            const isMatch =
              tokens.accentHex === def.tokens.accentHex &&
              tokens.kitBase === def.tokens.kitBase;
            return (
              <button
                key={def.id}
                type="button"
                onClick={() => handleApplyPreset(def)}
                className={`inline-flex items-center gap-2 h-8 px-3 rounded-lg border text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                  isMatch
                    ? "border-[#D9480F] bg-[#D9480F]/10 text-[#C2410C] dark:text-[#FB923C] ring-1 ring-[#D9480F]/40"
                    : "border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#111318] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                  style={{ backgroundColor: def.seedHex }}
                />
                <span>{def.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Algorithmic Harmony Generator Toolbar */}
      <section
        aria-labelledby="harmony-gen-title"
        className="p-4 rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2
              id="harmony-gen-title"
              className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5"
            >
              <Wand2 className="w-3.5 h-3.5 text-[#D9480F] dark:text-[#FB923C]" />
              <span>Algorithmic Harmony Generator</span>
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Pick a seed color and harmony formula to mathematically generate
              an accessible, balanced light and dark palette.
            </p>
          </div>
          <div className="flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span>Seed:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 uppercase">
              {seedColor}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {/* Seed Input with Native Color Picker Swatch */}
          <div className="flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21]">
            <input
              id={seedInputId}
              type="color"
              value={seedColor}
              onChange={(e) => setSeedColor(e.target.value.toUpperCase())}
              className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
              aria-label="Seed color picker"
            />
            <input
              type="text"
              value={seedColor}
              onChange={(e) => setSeedColor(e.target.value.toUpperCase())}
              maxLength={7}
              placeholder="#D9480F"
              aria-label="Seed color hex code"
              className="w-20 font-mono text-xs uppercase bg-transparent text-slate-900 dark:text-white outline-none"
            />
          </div>

          {/* Quick Seed Swatches */}
          <div className="flex items-center gap-1">
            {SEED_INSPIRATIONS.slice(0, 6).map((item) => (
              <button
                key={item.hex}
                type="button"
                title={`${item.name} (${item.harmony})`}
                aria-label={`Select ${item.name} seed`}
                onClick={() => {
                  setSeedColor(item.hex);
                  setHarmonyMode(item.harmony);
                }}
                className={`w-6 h-6 rounded-md transition-transform hover:scale-110 ${
                  seedColor.toUpperCase() === item.hex.toUpperCase()
                    ? "ring-2 ring-[#D9480F] ring-offset-1"
                    : ""
                }`}
                style={{ backgroundColor: item.hex }}
              />
            ))}
          </div>

          {/* Harmony Mode Dropdown */}
          <select
            value={harmonyMode}
            onChange={(e) => setHarmonyMode(e.target.value as HarmonyMode)}
            aria-label="Harmony Mode"
            className="h-9 px-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#171A21] text-slate-800 dark:text-slate-200 outline-none focus:border-[#D9480F]"
          >
            <option value="analogous">Analogous (Harmonious Neighbor)</option>
            <option value="complementary">Complementary (High Contrast)</option>
            <option value="triadic">Triadic (Vibrant 3-Way)</option>
            <option value="split-complementary">
              Split-Complementary (Balanced Accent)
            </option>
            <option value="monochromatic">Monochromatic (Clean Tone)</option>
          </select>

          <button
            type="button"
            onClick={handleGenerateFromSeed}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Generate Palette</span>
          </button>
        </div>
      </section>

      {/* Main Studio Grid: Left Settings & Right Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-6 items-start">
        {/* Left Column: Theme Settings Controls */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-5 space-y-5">
            {/* Theme Name & Save Header */}
            <div className="space-y-2">
              <label
                htmlFor="theme-name-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Theme Identifier
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="theme-name-input"
                  type="text"
                  value={themeNameInput}
                  onChange={(e) => setThemeNameInput(e.target.value)}
                  placeholder="My Custom Theme"
                  maxLength={40}
                  className="flex-1 min-w-0 h-8.5 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-900 dark:text-white outline-none focus:border-[#D9480F]"
                />
                <button
                  type="button"
                  onClick={handleSaveTheme}
                  title="Save current configuration to local theme presets"
                  className="inline-flex items-center gap-1 h-8.5 px-3 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </div>

            {/* Base Kit Preset */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Base Kit Preset
                </span>
                <button
                  type="button"
                  onClick={handleResetToKitDefaults}
                  className="text-[11px] font-medium text-slate-400 hover:text-[#D9480F] dark:hover:text-[#FB923C] transition-colors"
                >
                  Reset Defaults
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]">
                {(["neutral", "opencode", "palette"] as KitPreset[]).map(
                  (k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        onChange({ ...tokens, kitBase: k });
                        onApplyKit(k);
                      }}
                      className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                        tokens.kitBase === k
                          ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {k}
                    </button>
                  ),
                )}
              </div>
            </div>

            {/* Primary Accent Color */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Primary Accent
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 uppercase">
                  {tokens.accentHex}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={tokens.accentHex}
                  onChange={(e) => {
                    const hex = e.target.value.toUpperCase();
                    onChange({ ...tokens, kitBase: "palette", accentHex: hex });
                    onApplyKit("palette");
                  }}
                  className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                  aria-label="Custom accent color picker"
                />
                <div className="flex flex-wrap gap-1.5 flex-1">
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
                      className={`w-6 h-6 rounded-md transition-transform hover:scale-110 ${
                        tokens.accentHex.toUpperCase() ===
                        swatch.hex.toUpperCase()
                          ? "ring-2 ring-[#D9480F] ring-offset-1"
                          : ""
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Semantic Palette Slots Customizer */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-[#232730]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Semantic Slots
                </span>
                <div className="flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-[#171A21] text-[11px]">
                  <button
                    type="button"
                    onClick={() => setColorModeTab("light")}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                      colorModeTab === "light"
                        ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <Sun className="w-3 h-3" />
                    <span>Light</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setColorModeTab("dark")}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                      colorModeTab === "dark"
                        ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <Moon className="w-3 h-3" />
                    <span>Dark</span>
                  </button>
                </div>
              </div>

              {/* Slot Inputs */}
              {(() => {
                const isLight = colorModeTab === "light";
                const currentVals = isLight ? lightVals : darkVals;
                const slots: {
                  key: string;
                  label: string;
                  val: string;
                  tokenProp: keyof CustomTokenState;
                }[] = [
                  {
                    key: "canvas",
                    label: "Canvas Bg",
                    val: currentVals.canvas,
                    tokenProp: isLight ? "canvasLight" : "canvasDark",
                  },
                  {
                    key: "surface",
                    label: "Surface Container",
                    val: currentVals.surface,
                    tokenProp: isLight ? "surfaceLight" : "surfaceDark",
                  },
                  {
                    key: "border",
                    label: "Border",
                    val: currentVals.border,
                    tokenProp: isLight ? "borderLight" : "borderDark",
                  },
                  {
                    key: "text",
                    label: "Primary Text",
                    val: currentVals.text,
                    tokenProp: isLight ? "textLight" : "textDark",
                  },
                  {
                    key: "muted",
                    label: "Muted Text",
                    val: currentVals.muted,
                    tokenProp: isLight ? "mutedLight" : "mutedDark",
                  },
                ];

                return (
                  <div className="space-y-2 text-xs">
                    {slots.map((s) => (
                      <div
                        key={s.key}
                        className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-slate-50 dark:bg-[#14171D] border border-slate-100 dark:border-[#232730]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="color"
                            value={s.val}
                            onChange={(e) => {
                              onChange({
                                ...tokens,
                                [s.tokenProp]: e.target.value.toUpperCase(),
                              });
                            }}
                            className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                            aria-label={`Pick ${s.label} color`}
                          />
                          <span className="text-slate-700 dark:text-slate-300 truncate">
                            {s.label}
                          </span>
                        </div>
                        <input
                          type="text"
                          value={s.val}
                          onChange={(e) => {
                            const val = e.target.value.toUpperCase();
                            onChange({ ...tokens, [s.tokenProp]: val });
                          }}
                          maxLength={7}
                          className="w-18 font-mono text-[11px] text-right uppercase bg-transparent text-slate-600 dark:text-slate-400 outline-none"
                        />
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Geometry & Radius */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#232730]">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor={radiusInputId}
                  className="font-semibold text-slate-700 dark:text-slate-300"
                >
                  Corner Radius
                </label>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {tokens.radiusScale.toFixed(2)}× ({rSm}/{rMd}/{rLg}px)
                </span>
              </div>
              <input
                id={radiusInputId}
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

            {/* Typography Scale */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor={fontInputId}
                  className="font-semibold text-slate-700 dark:text-slate-300"
                >
                  Type Scale
                </label>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {tokens.fontScale.toFixed(2)}×
                </span>
              </div>
              <input
                id={fontInputId}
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

            {/* Elevation & Shadow */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Elevation Depth
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]">
                {(["flat", "subtle", "elevated"] as const).map((el) => (
                  <button
                    key={el}
                    type="button"
                    onClick={() => onChange({ ...tokens, elevationDepth: el })}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                      tokens.elevationDepth === el
                        ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {el}
                  </button>
                ))}
              </div>
            </div>

            {/* Motion Dynamics */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Motion Spring
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {tokens.motionProfile === "snappy"
                    ? "140ms"
                    : tokens.motionProfile === "balanced"
                      ? "190ms"
                      : "260ms"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]">
                {(["snappy", "balanced", "relaxed"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChange({ ...tokens, motionProfile: m })}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                      tokens.motionProfile === m
                        ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Saved Themes Library Accordion / Panel */}
          {savedThemes.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <BookmarkPlus className="w-3.5 h-3.5 text-[#D9480F] dark:text-[#FB923C]" />
                  <span>Saved Themes ({savedThemes.length})</span>
                </span>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {savedThemes.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-[#14171D] border border-slate-100 dark:border-[#232730] text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: st.tokens.accentHex }}
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {st.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadSavedTheme(st)}
                        className="px-2 py-0.5 rounded text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedTheme(st.id, st.name)}
                        className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                        title="Delete saved theme"
                        aria-label={`Delete saved theme ${st.name}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live Showcase, WCAG Health & Generated Code */}
        <div className="space-y-5 min-w-0">
          {/* View Toolbar: Layout Switcher & Platform */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-2 rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318]">
            <div className="flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg font-medium transition-colors ${
                  activeTab === "preview"
                    ? "bg-[#D9480F] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Component Showcase</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("code")}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg font-medium transition-colors ${
                  activeTab === "code"
                    ? "bg-[#D9480F] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>src/theme.rs</span>
              </button>
            </div>

            {activeTab === "preview" && (
              <div className="flex items-center gap-2">
                {/* Split vs Light vs Dark layout */}
                <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#171A21] text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewLayout("split")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium ${
                      previewLayout === "split"
                        ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <Columns2 className="w-3 h-3" />
                    <span>Split</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLayout("light")}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium ${
                      previewLayout === "light"
                        ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <Sun className="w-3 h-3" />
                    <span>Light</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLayout("dark")}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium ${
                      previewLayout === "dark"
                        ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <Moon className="w-3 h-3" />
                    <span>Dark</span>
                  </button>
                </div>

                {/* Target platform preview selector */}
                <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#171A21] text-xs">
                  {(["desktop", "android", "web"] as PlatformTarget[]).map(
                    (p) => {
                      const active = previewPlatform === p;
                      const Icon =
                        p === "desktop"
                          ? Monitor
                          : p === "android"
                            ? Smartphone
                            : Globe;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPreviewPlatform(p)}
                          title={`Preview on ${p}`}
                          className={`p-1.5 rounded-md ${
                            active
                              ? "bg-white dark:bg-[#0F1115] text-[#D9480F] dark:text-[#FB923C] shadow-xs"
                              : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      );
                    },
                  )}
                </div>
              </div>
            )}
          </div>

          {/* WCAG Accessibility & Contrast Health Score Strip */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>WCAG Contrast &amp; Accessibility Verification</span>
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                AA: &ge; 4.5:1 · AAA: &ge; 7.0:1
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-xs">
              {[
                {
                  label: "Light Text",
                  metric: contrastReport.lightTextOnSurface,
                },
                {
                  label: "Light Accent",
                  metric: contrastReport.lightAccentOnSurface,
                },
                {
                  label: "Light Muted",
                  metric: contrastReport.lightMutedOnSurface,
                },
                {
                  label: "Dark Text",
                  metric: contrastReport.darkTextOnSurface,
                },
                {
                  label: "Dark Accent",
                  metric: contrastReport.darkAccentOnSurface,
                },
                {
                  label: "Dark Muted",
                  metric: contrastReport.darkMutedOnSurface,
                },
              ].map(({ label, metric }) => (
                <div
                  key={label}
                  className="p-2 rounded-lg bg-slate-50 dark:bg-[#14171D] border border-slate-100 dark:border-[#232730] space-y-1"
                >
                  <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {label}
                  </div>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {metric.ratio}:1
                    </span>
                    <span
                      className={`text-[9.5px] font-semibold px-1 rounded ${
                        metric.passAAA
                          ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                          : metric.passAA
                            ? "bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300"
                            : "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {metric.passAAA ? "AAA" : metric.passAA ? "AA" : "LOW"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active Tab: Interactive Showcase */}
          {activeTab === "preview" && (
            <div
              className={`grid gap-4 ${
                previewLayout === "split"
                  ? "grid-cols-1 md:grid-cols-2"
                  : "grid-cols-1"
              }`}
            >
              {(previewLayout === "split"
                ? (["light", "dark"] as const)
                : [previewLayout]
              ).map((mode) => {
                const isDark = mode === "dark";
                const cv = isDark ? darkVals : lightVals;
                const inkContrast = getContrastInk(cv.accent);
                const shadow =
                  tokens.elevationDepth === "elevated"
                    ? isDark
                      ? "0 12px 28px -6px rgba(0,0,0,0.6)"
                      : "0 10px 24px -4px rgba(15,23,42,0.1)"
                    : tokens.elevationDepth === "subtle"
                      ? isDark
                        ? "0 3px 8px -1px rgba(0,0,0,0.4)"
                        : "0 2px 6px -1px rgba(15,23,42,0.06)"
                      : "none";

                return (
                  <div
                    key={mode}
                    style={{
                      backgroundColor: cv.canvas,
                      borderColor: cv.border,
                      borderRadius: `${rLg}px`,
                      color: cv.text,
                    }}
                    className="p-5 border space-y-4 transition-colors"
                  >
                    {/* Header bar of theme card */}
                    <div
                      className="flex items-center justify-between text-xs font-mono"
                      style={{ color: cv.muted }}
                    >
                      <span className="capitalize font-semibold">
                        {mode} Mode
                      </span>
                      <span>
                        r: {rSm}/{rMd}/{rLg}px · {tokens.motionProfile}
                      </span>
                    </div>

                    {/* Interactive Component Card Container */}
                    <div
                      style={{
                        backgroundColor: cv.surface,
                        borderColor: cv.border,
                        borderRadius: `${rMd}px`,
                        boxShadow: shadow,
                      }}
                      className="p-4.5 border space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div
                            style={{ fontSize: `${16 * tokens.fontScale}px` }}
                            className="font-display font-semibold tracking-tight"
                          >
                            Rune Platform Shell
                          </div>
                          <p
                            style={{
                              color: cv.muted,
                              fontSize: `${12.5 * tokens.fontScale}px`,
                            }}
                            className="mt-0.5"
                          >
                            Targeting{" "}
                            <span className="capitalize font-mono">
                              {previewPlatform}
                            </span>{" "}
                            with runtime Kit palette.
                          </p>
                        </div>
                        <span
                          style={{
                            backgroundColor: cv.accent,
                            color: inkContrast,
                            borderRadius: `${rSm}px`,
                          }}
                          className="px-2 py-0.5 text-[10.5px] font-semibold leading-none shrink-0"
                        >
                          v0.1.0
                        </span>
                      </div>

                      {/* Interactive Text Field */}
                      <div className="space-y-1">
                        <label
                          htmlFor={`tok-input-${mode}`}
                          style={{ color: cv.muted }}
                          className="block text-[11px] font-medium"
                        >
                          Text Input Field
                        </label>
                        <input
                          id={`tok-input-${mode}`}
                          type="text"
                          value={testInputVal}
                          onChange={(e) => setTestInputVal(e.target.value)}
                          style={{
                            backgroundColor: cv.canvas,
                            borderColor: cv.border,
                            color: cv.text,
                            borderRadius: `${rSm}px`,
                          }}
                          className="w-full h-8 px-2.5 text-xs border outline-none focus:ring-2"
                        />
                      </div>

                      {/* Interactive Actions & Toggles */}
                      <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            style={{
                              backgroundColor: cv.accent,
                              color: inkContrast,
                              borderRadius: `${rSm}px`,
                            }}
                            className="px-3.5 py-1.5 text-xs font-semibold hover:opacity-90 active:scale-95 transition-all shadow-xs"
                          >
                            Primary Action
                          </button>
                          <button
                            type="button"
                            style={{
                              backgroundColor: cv.canvas,
                              borderColor: cv.border,
                              color: cv.text,
                              borderRadius: `${rSm}px`,
                            }}
                            className="px-3 py-1.5 text-xs font-medium border hover:opacity-90 transition-all"
                          >
                            Outline
                          </button>
                        </div>

                        {/* Interactive Toggle Switch */}
                        <label
                          className="inline-flex items-center gap-2 cursor-pointer select-none text-xs"
                          style={{ color: cv.muted }}
                        >
                          <span>Live State</span>
                          <input
                            type="checkbox"
                            checked={testSwitchOn}
                            onChange={(e) => setTestSwitchOn(e.target.checked)}
                            className="sr-only"
                          />
                          <span
                            style={{
                              backgroundColor: testSwitchOn
                                ? cv.accent
                                : cv.border,
                              borderRadius: "9999px",
                            }}
                            className="relative w-8 h-4.5 inline-block transition-colors"
                          >
                            <span
                              style={{
                                transform: testSwitchOn
                                  ? "translateX(14px)"
                                  : "translateX(2px)",
                                borderRadius: "9999px",
                              }}
                              className="absolute top-0.5 w-3.5 h-3.5 bg-white transition-transform shadow-xs"
                            />
                          </span>
                        </label>
                      </div>

                      {/* Callout / Alert Preview Box */}
                      <div
                        style={{
                          backgroundColor: `${cv.accent}14`,
                          borderColor: `${cv.accent}35`,
                          borderRadius: `${rSm}px`,
                        }}
                        className="p-2.5 border flex items-center gap-2 text-xs"
                      >
                        <Sparkles
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: cv.accent }}
                        />
                        <span
                          style={{ color: cv.text }}
                          className="text-[11.5px] font-medium leading-relaxed"
                        >
                          Kit palette synchronized with native{" "}
                          <code className="font-mono">rune::Color</code>.
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Active Tab: Generated Rust Code */}
          {activeTab === "code" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  src/theme.rs · Ready to compile
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-medium transition-colors"
                  >
                    {copiedCode ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedCode ? "Copied" : "Copy theme.rs"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadThemeRust}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-[#D9480F] hover:bg-[#C2410C] text-white text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
              <CodeBlock
                code={generatedCode}
                language="rust"
                title="src/theme.rs"
                fileName="theme.rs"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
