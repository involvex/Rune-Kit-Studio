import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Globe,
  Monitor,
  RefreshCw,
  Smartphone,
} from "lucide-react";
import { PlatformTarget } from "../types/rune";
import {
  buildCargoDependencies,
  DependencyFormat,
  DependencySource,
  deriveFeaturesFromComponents,
  RUNE_KIT_FEATURES,
} from "../utils/cargoBuilder";
import { CodeBlock } from "./CodeBlock";

interface CargoDependencyBuilderProps {
  componentIds: string[];
  targets: PlatformTarget[];
  onToggleTarget: (target: PlatformTarget) => void;
}

export function CargoDependencyBuilder({
  componentIds,
  targets,
  onToggleTarget,
}: CargoDependencyBuilderProps) {
  const autoFeatures = useMemo(
    () => deriveFeaturesFromComponents(componentIds),
    [componentIds],
  );

  const [source, setSource] = useState<DependencySource>("git");
  const [format, setFormat] = useState<DependencyFormat>("crate");
  const [gitBranch, setGitBranch] = useState("dev");
  const [localPathPrefix, setLocalPathPrefix] = useState("../rune");
  const [selectedFeatures, setSelectedFeatures] =
    useState<string[]>(autoFeatures);
  const [includeTargetHelpers, setIncludeTargetHelpers] = useState(true);
  const [includeDefaultFeatures, setIncludeDefaultFeatures] = useState(true);
  const [copiedQuick, setCopiedQuick] = useState(false);

  // Sync automatically whenever the user updates their export queue
  useEffect(() => {
    setSelectedFeatures(autoFeatures);
  }, [autoFeatures.join(",")]);

  const result = useMemo(
    () =>
      buildCargoDependencies({
        source,
        format,
        targets,
        features: selectedFeatures,
        gitBranch,
        localPathPrefix,
        includeTargetHelpers,
        includeDefaultFeatures,
      }),
    [
      source,
      format,
      targets,
      selectedFeatures,
      gitBranch,
      localPathPrefix,
      includeTargetHelpers,
      includeDefaultFeatures,
    ],
  );

  const toggleFeature = (feat: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat],
    );
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(result.toml);
    } catch {
      const area = document.createElement("textarea");
      area.value = result.toml;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    setCopiedQuick(true);
    window.setTimeout(() => setCopiedQuick(false), 1800);
  };

  const effectiveSourceDisabled = format === "workspace-root";

  return (
    <section
      aria-labelledby="cargo-builder-title"
      className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-[#232730] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2
            id="cargo-builder-title"
            className="font-display text-base font-semibold text-slate-900 dark:text-white"
          >
            Cargo.toml Dependency Builder
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Configure exact{" "}
            <code className="font-mono text-slate-700 dark:text-slate-300">
              rune-kit
            </code>{" "}
            workspace dependencies for Desktop, Android, and Web and copy
            directly into your manifest.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopySnippet}
          className={`inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            copiedQuick
              ? "bg-emerald-600 text-white"
              : "bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90"
          }`}
        >
          {copiedQuick ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>{copiedQuick ? "Copied TOML" : "Copy Dependencies"}</span>
        </button>
      </div>

      {/* Controls + Live Output Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-[#232730]">
        {/* Configuration Panel */}
        <div className="p-5 space-y-5">
          {/* Format Toggle */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Manifest Format
            </span>
            <div
              role="group"
              aria-label="Manifest format"
              className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]"
            >
              {(
                [
                  { id: "crate", label: "[dependencies]" },
                  { id: "workspace-root", label: "[workspace.deps]" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFormat(opt.id);
                    if (opt.id === "workspace-root" && source === "workspace") {
                      setSource("git");
                    }
                  }}
                  className={`py-1.5 px-2 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap ${
                    format === opt.id
                      ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Source Mode */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Dependency Source
            </span>
            <div
              role="group"
              aria-label="Dependency source"
              className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#171A21]"
            >
              {(
                [
                  { id: "git", label: "Git" },
                  { id: "path", label: "Local path" },
                  { id: "workspace", label: "Workspace" },
                ] as const
              ).map((opt) => {
                const disabled =
                  effectiveSourceDisabled && opt.id === "workspace";
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSource(opt.id)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                      source === opt.id
                        ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {source === "git" && (
              <div className="flex items-center gap-2 pt-1">
                <label
                  htmlFor="cargo-branch"
                  className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"
                >
                  Branch
                </label>
                <input
                  id="cargo-branch"
                  type="text"
                  value={gitBranch}
                  onChange={(e) => setGitBranch(e.target.value)}
                  placeholder="dev"
                  className="flex-1 h-8 px-2.5 font-mono text-xs rounded-md border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-900 dark:text-slate-100 outline-none focus:border-[#D9480F]"
                />
              </div>
            )}

            {source === "path" && (
              <div className="flex items-center gap-2 pt-1">
                <label
                  htmlFor="cargo-path"
                  className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"
                >
                  Repo path
                </label>
                <input
                  id="cargo-path"
                  type="text"
                  value={localPathPrefix}
                  onChange={(e) => setLocalPathPrefix(e.target.value)}
                  placeholder="../rune"
                  className="flex-1 h-8 px-2.5 font-mono text-xs rounded-md border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-900 dark:text-slate-100 outline-none focus:border-[#D9480F]"
                />
              </div>
            )}
          </div>

          {/* Target Platform Quick Toggles */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Target Platforms
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "desktop", label: "Desktop", Icon: Monitor },
                  { id: "android", label: "Android", Icon: Smartphone },
                  { id: "web", label: "Web", Icon: Globe },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = targets.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onToggleTarget(id)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      active
                        ? "border-[#D9480F]/50 bg-[#D9480F]/8 dark:bg-[#FB923C]/12 text-[#C2410C] dark:text-[#FDBA74]"
                        : "border-slate-200 dark:border-[#2B303C] text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feature Flags */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                rune-kit Features
              </span>
              <button
                type="button"
                onClick={() => setSelectedFeatures(autoFeatures)}
                className="inline-flex items-center gap-1 text-[11px] text-[#C2410C] dark:text-[#FB923C] hover:underline whitespace-nowrap"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sync from queue</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {RUNE_KIT_FEATURES.map((feat) => {
                const checked = selectedFeatures.includes(feat.id);
                const fromQueue = autoFeatures.includes(feat.id);
                return (
                  <button
                    key={feat.id}
                    type="button"
                    onClick={() => toggleFeature(feat.id)}
                    aria-pressed={checked}
                    title={feat.description}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border text-left transition-colors ${
                      checked
                        ? "border-[#D9480F]/50 bg-[#D9480F]/6 dark:bg-[#FB923C]/10"
                        : "border-slate-200 dark:border-[#232730] hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                    }`}
                  >
                    <span className="font-mono text-xs text-slate-900 dark:text-slate-100">
                      {feat.label}
                    </span>
                    <span className="text-[10.5px] font-mono text-slate-400">
                      {checked ? (fromQueue ? "auto" : "on") : "off"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Options */}
          <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-[#1E222B]">
            <label className="flex items-center justify-between gap-3 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
              <span>Include platform helper crates</span>
              <input
                type="checkbox"
                checked={includeTargetHelpers}
                onChange={(e) => setIncludeTargetHelpers(e.target.checked)}
                className="accent-[#D9480F] w-4 h-4 shrink-0"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
              <span>Enable default features</span>
              <input
                type="checkbox"
                checked={includeDefaultFeatures}
                onChange={(e) => setIncludeDefaultFeatures(e.target.checked)}
                className="accent-[#D9480F] w-4 h-4 shrink-0"
              />
            </label>
          </div>
        </div>

        {/* Live TOML Output */}
        <div className="p-5 flex flex-col justify-between gap-3 min-w-0 bg-slate-50/40 dark:bg-[#0D0F14]">
          <CodeBlock
            code={result.toml}
            language="toml"
            title={
              format === "workspace-root"
                ? "Cargo.toml (workspace root)"
                : "Cargo.toml (dependencies)"
            }
            fileName="Cargo.deps.toml"
            showLineNumbers={false}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            <span>Targets: {result.targetSections.join(" · ")}</span>
            <span>
              {result.depCount} dependencies · {selectedFeatures.length}{" "}
              {selectedFeatures.length === 1 ? "feature" : "features"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
