import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  Check,
  Copy,
  Download,
  Globe,
  Monitor,
  Plus,
  RotateCcw,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";
import JSZip from "jszip";
import {
  getComponentById,
  getDefaultProps,
  RUNE_COMPONENTS,
} from "../data/components";
import { DEFAULT_CUSTOM_TOKENS } from "../data/tokens";
import {
  ComponentDoc,
  KitPreset,
  PlatformTarget,
  ThemeMode,
} from "../types/rune";
import { TokenKind, tokenizeCode } from "../utils/highlightRust";
import {
  generateComponentSnippet,
  generateExportBundle,
} from "../utils/rustGenerator";
import {
  getDefaultInspectorStyle,
  injectInspectorIntoCode,
  InspectorStyleState,
} from "../utils/inspectorStyle";
import { insertComponentIntoRustCode } from "../utils/playgroundInsert";
import { parseRustToPreview } from "../utils/rustParser";
import { ComponentInspectorPanel } from "./ComponentInspectorPanel";
import { ComponentPreview } from "./ComponentPreview";
import { PlaygroundComponentPicker } from "./PlaygroundComponentPicker";

interface PlaygroundViewProps {
  initialComponentId?: string | null;
  initialCode?: string | null;
  kit: KitPreset;
  theme: ThemeMode;
  platform: PlatformTarget;
  accentHex: string;
  exportQueue: string[];
  onKitChange: (kit: KitPreset) => void;
  onPlatformChange: (platform: PlatformTarget) => void;
  onToggleExport: (id: string) => void;
}

const TOKEN_CLASSES: Record<TokenKind, string> = {
  plain: "text-slate-800 dark:text-slate-200",
  keyword: "text-[#C2410C] dark:text-[#FB923C] font-medium",
  type: "text-[#0369A1] dark:text-[#7DD3FC]",
  string: "text-[#15803D] dark:text-[#86EFAC]",
  comment: "text-slate-400 dark:text-slate-500 italic",
  number: "text-[#B45309] dark:text-[#FCD34D]",
  macro: "text-[#7C3AED] dark:text-[#C4B5FD]",
  attr: "text-[#0F766E] dark:text-[#5EEAD4]",
};

const QUICK_EXAMPLES: {
  id: string;
  label: string;
  platform: PlatformTarget;
  code: string;
}[] = [
  {
    id: "button-danger",
    label: "Danger Button",
    platform: "desktop",
    code: `use rune::prelude::*;
use rune_kit::{Button, ButtonSize, ButtonVariant, Kit};

pub fn action_button(k: &Kit) -> El<AppState> {
    Button::new("Delete Workspace")
        .variant(ButtonVariant::Danger)
        .size(ButtonSize::Lg)
        .icon(Icon::Check)
        .loading(false)
        .disabled(false)
        .on_press(|s: &mut AppState| s.commit_changes())
        .build(k)
}`,
  },
  {
    id: "callout-warn",
    label: "Android Warning",
    platform: "android",
    code: `use rune::prelude::*;
use rune_kit::{Callout, CalloutTone, Kit};

pub fn notice_banner(k: &Kit) -> El<AppState> {
    Callout::new(CalloutTone::Warning)
        .title("Android NDK 26 recommended")
        .body("Set ANDROID_NDK_HOME before running rune bundle --target android.")
        .build(k)
}

#[cfg(target_os = "android")]
pub fn android_main(app: rune::android::AndroidApp) {
    rune::android::run(app, AppState::default(), |s, _cx| {
        let k = Kit::opencode_dark();
        safe_area(notice_banner(&k))
    });
}`,
  },
  {
    id: "progress-web",
    label: "Web Build Meter",
    platform: "web",
    code: `use rune::prelude::*;
use rune_kit::{Kit, Progress};

pub fn build_progress(k: &Kit) -> El<AppState> {
    Progress::new(0.84)
        .show_label(true)
        .indeterminate(false)
        .build(k)
}

#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen(start)]
pub fn start_web() {
    rune::web::mount("#rune-canvas", AppState::default(), |s, _cx| {
        let k = Kit::opencode_light();
        build_progress(&k)
    });
}`,
  },
  {
    id: "field-error",
    label: "Validation Field",
    platform: "desktop",
    code: `use rune::prelude::*;
use rune_kit::{Field, Kit, TextInput};

pub fn package_field(s: &AppState, k: &Kit) -> El<AppState> {
    Field::new("Crate Identifier")
        .required(true)
        .helper("Lowercase ASCII letters, digits, and hyphens.")
        .error(Some("Spaces are not allowed in Cargo crate names."))
        .control(TextInput::new(&s.package_name).invalid(true).build(k))
        .build(k)
}`,
  },
];

export function PlaygroundView({
  initialComponentId,
  initialCode,
  kit,
  theme,
  platform,
  accentHex,
  exportQueue,
  onKitChange,
  onPlatformChange,
  onToggleExport,
}: PlaygroundViewProps) {
  const startId =
    initialComponentId && getComponentById(initialComponentId)
      ? initialComponentId
      : "button";
  const [selectedId, setSelectedId] = useState<string>(startId);
  const [code, setCode] = useState<string>(() => {
    if (initialCode) return initialCode;
    const doc = getComponentById(startId)!;
    return generateComponentSnippet(
      doc,
      getDefaultProps(doc),
      platform,
      kit,
      theme,
      accentHex,
    );
  });
  const [copied, setCopied] = useState(false);
  const [inspectorStyle, setInspectorStyle] = useState<InspectorStyleState>(
    () => getDefaultInspectorStyle(kit),
  );
  const [inspectorApplied, setInspectorApplied] = useState(false);

  const snippetContextRef = useRef({ platform, kit, theme, accentHex });
  snippetContextRef.current = { platform, kit, theme, accentHex };

  // Sync if user jumped in from a specific ComponentDetail page
  useEffect(() => {
    if (initialComponentId && getComponentById(initialComponentId)) {
      setSelectedId(initialComponentId);
      if (initialCode) {
        setCode(initialCode);
      } else {
        const doc = getComponentById(initialComponentId)!;
        const ctx = snippetContextRef.current;
        setCode(
          generateComponentSnippet(
            doc,
            getDefaultProps(doc),
            ctx.platform,
            ctx.kit,
            ctx.theme,
            ctx.accentHex,
          ),
        );
      }
    }
  }, [initialComponentId, initialCode]);

  const parsed = useMemo(
    () => parseRustToPreview(code, selectedId),
    [code, selectedId],
  );
  const effectivePlatform = parsed.detectedPlatform || platform;
  const activeDoc =
    getComponentById(parsed.componentId) || getComponentById(selectedId)!;
  const isQueued = exportQueue.includes(activeDoc.id);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessMessage, setAiSuccessMessage] = useState<string | null>(null);
  const [cliCopied, setCliCopied] = useState(false);
  const [bundleZipping, setBundleZipping] = useState(false);
  const [lastInsertedName, setLastInsertedName] = useState<string | null>(null);
  const editorCursorRef = useRef<number | undefined>(undefined);

  const cleanAiRustOutput = (raw: string): string => {
    let cleaned = raw.trim();
    if (cleaned.startsWith("```rust")) {
      cleaned = cleaned.slice(7);
    } else if (cleaned.startsWith("```")) {
      cleaned = cleaned.slice(3);
    }
    if (cleaned.endsWith("```")) {
      cleaned = cleaned.slice(0, -3);
    }
    return cleaned.trim();
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    setAiSuccessMessage(null);
    try {
      const res = await fetch("/api/gemini/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `Create a Rune Rust component layout using rune and rune_kit for: ${aiPrompt.trim()}. Ensure it uses valid imports (use rune::prelude::*; use rune_kit::{...}) and a pub fn component builder returning El<AppState>.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate AI layout.");
      }
      const cleaned = cleanAiRustOutput(data.output);
      if (!cleaned) {
        throw new Error("AI returned empty code.");
      }
      setCode(cleaned);
      setAiSuccessMessage("Generated custom Rune layout successfully!");
      setAiPrompt("");
      window.setTimeout(() => setAiSuccessMessage(null), 3000);
    } catch (err: unknown) {
      setAiError(
        err instanceof Error ? err.message : "Failed to generate AI layout.",
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleDownloadBundleZip = async () => {
    setBundleZipping(true);
    try {
      const zip = new JSZip();
      const queueIds = exportQueue.length > 0 ? exportQueue : [activeDoc.id];
      const bundleFiles = generateExportBundle({
        projectName: "rune_component_bundle",
        version: "0.1.0",
        kit,
        theme,
        targets: [platform],
        componentIds: queueIds,
        includeGalleryExample: false,
        customTokens: { ...DEFAULT_CUSTOM_TOKENS, accentHex },
      });
      const root = zip.folder("rune_component_bundle") || zip;
      for (const file of bundleFiles) {
        root.file(file.path, file.content);
      }
      const blob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "rune_component_bundle.zip";
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setBundleZipping(false);
    }
  };

  const cliCommand = `rune add ${exportQueue.length > 0 ? exportQueue.join(" ") : activeDoc.id} --kit ${kit} --output ./src/components/`;

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(cliCommand);
    } catch {
      const area = document.createElement("textarea");
      area.value = cliCommand;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    setCliCopied(true);
    window.setTimeout(() => setCliCopied(false), 1800);
  };

  const highlightRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lines = code.split("\n");
  const errorCount = parsed.diagnostics.filter(
    (d) => d.severity === "error",
  ).length;

  const handleComponentSelect = (nextId: string) => {
    const doc = getComponentById(nextId);
    if (!doc) return;
    setSelectedId(nextId);
    setCode(
      generateComponentSnippet(
        doc,
        getDefaultProps(doc),
        platform,
        kit,
        theme,
        accentHex,
      ),
    );
  };

  const handleInsertComponent = (doc: ComponentDoc) => {
    const result = insertComponentIntoRustCode(
      code,
      doc,
      getDefaultProps(doc),
      { platform, kit, theme, accentHex },
      editorCursorRef.current,
    );
    setCode(result.code);
    setSelectedId(doc.id);
    setLastInsertedName(doc.name);
    window.setTimeout(() => {
      setLastInsertedName((prev) => (prev === doc.name ? null : prev));
    }, 2400);
  };

  const handlePlatformSwitch = (nextPlatform: PlatformTarget) => {
    onPlatformChange(nextPlatform);
    const doc =
      getComponentById(parsed.componentId) || getComponentById(selectedId);
    if (doc) {
      setCode(
        generateComponentSnippet(
          doc,
          parsed.props,
          nextPlatform,
          kit,
          theme,
          accentHex,
        ),
      );
    }
  };

  const handleReset = () => {
    const doc = getComponentById(selectedId)!;
    setCode(
      generateComponentSnippet(
        doc,
        getDefaultProps(doc),
        platform,
        kit,
        theme,
        accentHex,
      ),
    );
  };

  const handleApplyInspector = () => {
    setCode((prev) => injectInspectorIntoCode(prev, inspectorStyle));
    setInspectorApplied(true);
    window.setTimeout(() => setInspectorApplied(false), 1800);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const area = document.createElement("textarea");
      area.value = code;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeDoc.id.replace(/-/g, "_")}_playground.rs`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleEditorScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = scrollTop;
      highlightRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = code.slice(0, start) + "    " + code.slice(end);
      setCode(updated);
      window.requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-7 sm:py-9 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#232730]">
        <div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Live Rust Builder · Instant Preview Sync
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Interactive Playground
          </h1>
          <p className="mt-2 text-[15px] text-slate-600 dark:text-slate-400 max-w-2xl">
            Edit{" "}
            <code className="font-mono text-slate-800 dark:text-slate-200">
              rune-kit
            </code>{" "}
            Rust code directly and watch the component preview update as you
            type.
          </p>
        </div>

        {/* Preset Quick Examples */}
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => {
                setCode(ex.code);
                onPlatformChange(ex.platform);
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#14171D] text-slate-700 dark:text-slate-300 hover:border-[#D9480F]/50 dark:hover:border-[#FB923C]/50 transition-colors whitespace-nowrap shrink-0"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      {/* AI Assistant Banner / Toggle */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[#D9480F]/30 bg-gradient-to-r from-[#D9480F]/10 via-[#D9480F]/5 to-transparent dark:border-[#FB923C]/30 dark:from-[#FB923C]/10 dark:via-[#FB923C]/5">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-[#D9480F] dark:text-[#FB923C] shrink-0" />
          <div>
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              AI Prompt Assistant (Gemini)
            </span>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Generate custom Rune component layouts and Rust structures
              instantly from natural language prompts.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAiOpen(!aiOpen)}
          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{aiOpen ? "Hide Assistant" : "Ask AI"}</span>
        </button>
      </div>

      {aiOpen && (
        <form
          onSubmit={handleGenerateAi}
          className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Describe the Rune UI layout or Rust structure you want to
              generate:
            </label>
            {aiSuccessMessage && (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {aiSuccessMessage}
              </span>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => {
                setAiPrompt(e.target.value);
                if (aiError) setAiError(null);
              }}
              placeholder="e.g. A user profile card with avatar, badge, and follow button in palette theme"
              className="flex-1 h-9 px-3 text-[13px] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-[#D9480F]"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiPrompt.trim()}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLoading ? "Generating..." : "Generate with AI"}</span>
            </button>
          </div>
          {aiError && (
            <p
              role="alert"
              className="text-xs font-medium text-red-600 dark:text-red-400"
            >
              {aiError}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-slate-500">
            <span className="font-medium">Try prompts:</span>
            {[
              "Settings toggle switch card",
              "Admin dashboard metric banner",
              "Multi-step progress wizard",
            ].map((presetPrompt) => (
              <button
                key={presetPrompt}
                type="button"
                onClick={() => setAiPrompt(presetPrompt)}
                className="px-2 py-0.5 rounded border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-700 dark:text-slate-300 hover:border-[#D9480F]"
              >
                {presetPrompt}
              </button>
            ))}
          </div>
        </form>
      )}

      {/* Quick-Search & Component Insert Bar */}
      <PlaygroundComponentPicker
        activeComponentId={activeDoc.id}
        platform={effectivePlatform}
        onInsertComponent={handleInsertComponent}
        onLoadComponent={(comp) => handleComponentSelect(comp.id)}
        lastInsertedName={lastInsertedName}
      />

      {/* Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="pg-component"
              className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap"
            >
              Component
            </label>
            <select
              id="pg-component"
              value={selectedId}
              onChange={(e) => handleComponentSelect(e.target.value)}
              className="h-9 px-3 text-[13px] font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#14171D] text-slate-900 dark:text-slate-100 outline-none focus:border-[#D9480F]"
            >
              {RUNE_COMPONENTS.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {comp.name} ({comp.category})
                </option>
              ))}
            </select>
          </div>

          <div
            role="group"
            aria-label="Playground target platform"
            className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#171A21]"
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
                onClick={() => handlePlatformSwitch(id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  effectivePlatform === id
                    ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Playground kit preset"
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

        <button
          type="button"
          onClick={() => onToggleExport(activeDoc.id)}
          className={`inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            isQueued
              ? "bg-[#D9480F]/12 text-[#C2410C] dark:bg-[#FB923C]/15 dark:text-[#FDBA74] border border-[#D9480F]/30"
              : "bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90"
          }`}
        >
          {isQueued ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Plus className="w-3.5 h-3.5" />
          )}
          <span>
            {isQueued
              ? `${activeDoc.name} Queued`
              : `Add ${activeDoc.name} to Export`}
          </span>
        </button>
      </div>

      {/* Main Split Editor + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-stretch">
        {/* Editable Rust Code Panel */}
        <div className="flex flex-col rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#0F1115] overflow-hidden min-h-[460px]">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 dark:border-[#232730] bg-slate-50/80 dark:bg-[#14171D]">
            <span className="font-mono text-xs text-slate-600 dark:text-slate-300 truncate">
              playground/{activeDoc.id.replace(/-/g, "_")}.rs
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset playground code"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 rounded-md transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                aria-label="Save Rust playground file"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 rounded-md transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                aria-label={copied ? "Copied Rust code" : "Copy Rust code"}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  copied
                    ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10"
                    : "text-slate-700 dark:text-slate-200 bg-white dark:bg-[#1C2029] border border-slate-200 dark:border-[#2B303C]"
                }`}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          {/* Synchronized Syntax-Highlighted Code Editor */}
          <div className="relative flex-1 flex font-mono text-[12.5px] leading-[1.65] overflow-hidden bg-white dark:bg-[#0F1115]">
            {/* Line number gutter */}
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-10 shrink-0 py-4 pr-3 text-right select-none overflow-hidden text-slate-300 dark:text-slate-600 border-r border-slate-100 dark:border-[#1E222B] bg-slate-50/40 dark:bg-[#0C0E12] tabular-nums"
            >
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>

            <div className="relative flex-1 overflow-hidden">
              {/* Highlighted underlay */}
              <div
                ref={highlightRef}
                aria-hidden="true"
                className="absolute inset-0 p-4 overflow-hidden pointer-events-none whitespace-pre font-mono text-[12.5px] leading-[1.65]"
              >
                {lines.map((line, idx) => {
                  const tokens = tokenizeCode(line, "rust");
                  return (
                    <div key={idx} className="min-h-[1.65em]">
                      {tokens.length === 0
                        ? " "
                        : tokens.map((t, ti) => (
                            <span key={ti} className={TOKEN_CLASSES[t.kind]}>
                              {t.value}
                            </span>
                          ))}
                    </div>
                  );
                })}
              </div>

              {/* Transparent editable textarea layered cleanly over underlay */}
              <textarea
                aria-label="Editable Rust code editor"
                value={code}
                onChange={(e) => {
                  editorCursorRef.current = e.currentTarget.selectionStart;
                  setCode(e.target.value);
                }}
                onClick={(e) => {
                  editorCursorRef.current = e.currentTarget.selectionStart;
                }}
                onKeyUp={(e) => {
                  editorCursorRef.current = e.currentTarget.selectionStart;
                }}
                onSelect={(e) => {
                  editorCursorRef.current = e.currentTarget.selectionStart;
                }}
                onScroll={handleEditorScroll}
                onKeyDown={handleEditorKeyDown}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                wrap="off"
                className="relative z-10 w-full h-full min-h-[380px] p-4 bg-transparent text-transparent caret-[#D9480F] dark:caret-[#FB923C] resize-none outline-none overflow-auto whitespace-pre font-mono text-[12.5px] leading-[1.65]"
              />
            </div>
          </div>

          {/* Diagnostics Footer */}
          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-[#232730] bg-slate-50/70 dark:bg-[#14171D] text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-slate-600 dark:text-slate-400">
              Detected:{" "}
              <strong className="text-slate-900 dark:text-white">
                {parsed.componentName}
              </strong>
              {" · "}
              {parsed.parsedKeys.length}{" "}
              {parsed.parsedKeys.length === 1 ? "prop" : "props"} synced
            </span>
            <span
              className={
                errorCount > 0
                  ? "text-red-600 dark:text-red-400 font-medium"
                  : "text-emerald-700 dark:text-emerald-400 font-medium"
              }
            >
              {errorCount > 0
                ? `${errorCount} syntax ${errorCount === 1 ? "issue" : "issues"}`
                : parsed.diagnostics.length > 0
                  ? `${parsed.diagnostics.length} warning`
                  : "No syntax issues"}
            </span>
          </div>
        </div>

        {/* Live Dynamic Preview Panel */}
        <div className="flex flex-col gap-4">
          <div className="flex-1 flex flex-col justify-center rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-5 sm:p-6">
            <ComponentPreview
              componentId={parsed.componentId}
              props={parsed.props}
              kit={kit}
              theme={theme}
              platform={effectivePlatform}
              accentHex={accentHex}
              inspectorStyle={inspectorStyle}
            />
          </div>

          <ComponentInspectorPanel
            value={inspectorStyle}
            onChange={setInspectorStyle}
            onReset={() => setInspectorStyle(getDefaultInspectorStyle(kit))}
            onApplyToCode={handleApplyInspector}
            appliedRecently={inspectorApplied}
          />

          {/* Inline Syntax Diagnostics */}
          {parsed.diagnostics.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-4 space-y-2">
              {parsed.diagnostics.map((diag, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2 text-xs ${
                    diag.severity === "error"
                      ? "text-red-700 dark:text-red-400"
                      : "text-amber-700 dark:text-amber-400"
                  }`}
                >
                  {diag.severity === "error" ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>
                    {diag.line ? `Line ${diag.line}: ` : ""}
                    {diag.message}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Parsed Properties Readout */}
          <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="font-display font-semibold text-xs text-slate-900 dark:text-white">
                Parsed Properties
              </h2>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {activeDoc.modulePath}
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-[#1E222B]">
              {Object.entries(parsed.props).map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between py-1.5 text-xs gap-4"
                >
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {key}
                  </span>
                  <span className="font-mono text-slate-900 dark:text-slate-100 truncate">
                    {JSON.stringify(value)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Custom CLI & Zip Export Card */}
          <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#D9480F] dark:text-[#FB923C]" />
                <h3 className="font-display font-semibold text-xs text-slate-900 dark:text-white">
                  CLI &amp; Zip Export
                </h3>
              </div>
              <button
                type="button"
                onClick={handleDownloadBundleZip}
                disabled={bundleZipping}
                className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium rounded-md bg-[#D9480F] hover:bg-[#C2410C] text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Archive className="w-3 h-3" />
                <span>
                  {bundleZipping ? "Packaging..." : "Download Zip Bundle"}
                </span>
              </button>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                <span>Rune CLI command</span>
                <button
                  type="button"
                  onClick={handleCopyCli}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  {cliCopied ? "Copied Command" : "Copy CLI"}
                </button>
              </div>
              <div className="px-3 py-2 rounded-lg bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto whitespace-nowrap">
                <code>{cliCommand}</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
