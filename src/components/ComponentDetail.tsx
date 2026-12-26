import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Code2,
  Columns3,
  ExternalLink,
  Monitor,
  Plus,
  RotateCcw,
  Smartphone,
  Globe,
} from "lucide-react";
import { getDefaultProps } from "../data/components";
import {
  ComponentDoc,
  KitPreset,
  PlatformTarget,
  ThemeMode,
} from "../types/rune";
import {
  generateCargoToml,
  generateComponentSnippet,
  generateHeadlessCommand,
} from "../utils/rustGenerator";
import { CodeBlock } from "./CodeBlock";
import { ComponentPreview } from "./ComponentPreview";

interface ComponentDetailProps {
  component: ComponentDoc;
  kit: KitPreset;
  theme: ThemeMode;
  platform: PlatformTarget;
  accentHex: string;
  isQueued: boolean;
  onKitChange: (kit: KitPreset) => void;
  onPlatformChange: (platform: PlatformTarget) => void;
  onToggleExport: (id: string) => void;
  onOpenPlayground: (componentId: string, code: string) => void;
  onCompareThemes: (
    componentId: string,
    props: Record<string, string | boolean | number>,
  ) => void;
  onBackToAll: () => void;
}

type CodeTab = "rust" | "cargo" | "source" | "api" | "cli";

export function ComponentDetail({
  component,
  kit,
  theme,
  platform,
  accentHex,
  isQueued,
  onKitChange,
  onPlatformChange,
  onToggleExport,
  onOpenPlayground,
  onCompareThemes,
  onBackToAll,
}: ComponentDetailProps) {
  const [propValues, setPropValues] = useState<
    Record<string, string | boolean | number>
  >(() => getDefaultProps(component));
  const [activeStoryId, setActiveStoryId] = useState<string>(
    component.stories[0]?.id || "default",
  );
  const [codeTab, setCodeTab] = useState<CodeTab>("rust");

  useEffect(() => {
    setPropValues(getDefaultProps(component));
    setActiveStoryId(component.stories[0]?.id || "default");
  }, [component.id]);

  const activeStory =
    component.stories.find((s) => s.id === activeStoryId) ||
    component.stories[0];

  const handleStorySelect = (storyId: string) => {
    setActiveStoryId(storyId);
    const story = component.stories.find((s) => s.id === storyId);
    if (story) {
      setPropValues({ ...getDefaultProps(component), ...story.propsPatch });
    }
  };

  const handleResetProps = () => {
    setPropValues(getDefaultProps(component));
    setActiveStoryId(component.stories[0]?.id || "default");
  };

  const rustSnippet = generateComponentSnippet(
    component,
    propValues,
    platform,
    kit,
    theme,
    accentHex,
  );
  const cargoToml = generateCargoToml(
    "my-rune-app",
    "0.1.0",
    [platform],
    [component.id],
    kit,
  );
  const cliCmd = generateHeadlessCommand(
    component,
    theme,
    kit,
    activeStory?.sceneSuffix,
  );

  const githubUrl = `https://github.com/anomalyco/rune/blob/dev/${component.sourceFile}`;

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-7 sm:py-9 space-y-7">
      {/* Breadcrumb & Title Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#232730]">
        <div className="space-y-2 min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={onBackToAll}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Gallery</span>
            </button>
            <span aria-hidden="true">/</span>
            <span>{component.category}</span>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-slate-700 dark:text-slate-200">
              {component.name}
            </span>
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {component.name}
          </h1>

          <p className="text-[15px] text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            {component.description}
          </p>

          {/* Unboxed clean metadata row */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-500 dark:text-slate-400 pt-1">
            <span>{component.modulePath}</span>
            <span aria-hidden="true">·</span>
            <span>Role: {component.a11yRole}</span>
            {component.cargoFeature && (
              <>
                <span aria-hidden="true">·</span>
                <span>Feature: {component.cargoFeature}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#C2410C] dark:text-[#FB923C] hover:underline"
            >
              <span>{component.sourceFile}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenPlayground(component.id, rustSnippet)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#14171D] text-slate-800 dark:text-slate-100 hover:border-[#D9480F]/50 dark:hover:border-[#FB923C]/50 transition-colors whitespace-nowrap shrink-0"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Open in Playground</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleExport(component.id)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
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
            <span>{isQueued ? "In Export Bundle" : "Add to Export"}</span>
          </button>
        </div>
      </div>

      {/* Stage Control Bar: Platform + Kit Preset + Stories */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Story variant switcher */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#171A21] overflow-x-auto max-w-full">
          {component.stories.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() => handleStorySelect(story.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeStoryId === story.id
                  ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {story.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Platform switcher */}
          <div
            role="group"
            aria-label="Target platform"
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
                onClick={() => onPlatformChange(id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  platform === id
                    ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Kit Preset switcher */}
          <div
            role="group"
            aria-label="Kit preset"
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

          <button
            type="button"
            onClick={() => onCompareThemes(component.id, propValues)}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#14171D] text-slate-700 dark:text-slate-200 hover:border-[#D9480F]/50 dark:hover:border-[#FB923C]/50 transition-colors whitespace-nowrap shrink-0"
          >
            <Columns3 className="w-3.5 h-3.5" />
            <span>Compare Kits</span>
          </button>
        </div>
      </div>

      {/* Live Preview + Interactive Props Configurator */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] gap-5 items-stretch">
        <div className="flex flex-col justify-center rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-5 sm:p-6">
          <ComponentPreview
            componentId={component.id}
            props={propValues}
            kit={kit}
            theme={theme}
            platform={platform}
            accentHex={accentHex}
          />
          {activeStory && (
            <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
              {activeStory.description}
            </p>
          )}
        </div>

        {/* Props Inspector */}
        <aside className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-[#1E222B]">
            <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              Properties
            </h2>
            <button
              type="button"
              onClick={handleResetProps}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-4 flex-1">
            {component.propControls.map((ctrl) => {
              const val = propValues[ctrl.key];
              if (ctrl.type === "boolean") {
                return (
                  <label
                    key={ctrl.key}
                    className="flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="text-[13px] text-slate-700 dark:text-slate-300">
                      {ctrl.label}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(val)}
                      aria-label={ctrl.label}
                      onClick={() =>
                        setPropValues((prev) => ({
                          ...prev,
                          [ctrl.key]: !prev[ctrl.key],
                        }))
                      }
                      className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${
                        val
                          ? "bg-[#D9480F] dark:bg-[#EA580C]"
                          : "bg-slate-300 dark:bg-[#272B35]"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                          val ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </label>
                );
              }

              if (ctrl.type === "select" && ctrl.options) {
                return (
                  <div key={ctrl.key} className="space-y-1.5">
                    <label
                      htmlFor={`prop-${ctrl.key}`}
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                    >
                      {ctrl.label}
                    </label>
                    <select
                      id={`prop-${ctrl.key}`}
                      value={String(val ?? ctrl.defaultValue)}
                      onChange={(e) =>
                        setPropValues((prev) => ({
                          ...prev,
                          [ctrl.key]: e.target.value,
                        }))
                      }
                      className="w-full h-9 px-3 text-[13px] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-900 dark:text-slate-100 outline-none focus:border-[#D9480F]"
                    >
                      {ctrl.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (ctrl.type === "number") {
                return (
                  <div key={ctrl.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor={`prop-${ctrl.key}`}
                        className="font-medium text-slate-600 dark:text-slate-400"
                      >
                        {ctrl.label}
                      </label>
                      <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                        {String(val)}
                      </span>
                    </div>
                    <input
                      id={`prop-${ctrl.key}`}
                      type="range"
                      min={ctrl.min ?? 0}
                      max={ctrl.max ?? 100}
                      step={ctrl.step ?? 1}
                      value={Number(val ?? ctrl.defaultValue)}
                      onChange={(e) =>
                        setPropValues((prev) => ({
                          ...prev,
                          [ctrl.key]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#D9480F]"
                    />
                  </div>
                );
              }

              return (
                <div key={ctrl.key} className="space-y-1.5">
                  <label
                    htmlFor={`prop-${ctrl.key}`}
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    {ctrl.label}
                  </label>
                  <input
                    id={`prop-${ctrl.key}`}
                    type="text"
                    value={String(val ?? "")}
                    onChange={(e) =>
                      setPropValues((prev) => ({
                        ...prev,
                        [ctrl.key]: e.target.value,
                      }))
                    }
                    className="w-full h-9 px-3 text-[13px] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-900 dark:text-slate-100 outline-none focus:border-[#D9480F]"
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#1E222B] text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Accessibility:{" "}
            </span>
            {component.a11yNotes}
          </div>
        </aside>
      </div>

      {/* Code, Source & Documentation Tabs */}
      <section className="space-y-4">
        <div
          role="tablist"
          aria-label="Component code and documentation"
          className="flex items-center gap-6 border-b border-slate-200 dark:border-[#232730] overflow-x-auto"
        >
          {(
            [
              { id: "rust", label: "Generated Rust" },
              { id: "cargo", label: "Cargo.toml" },
              { id: "source", label: "Source Excerpt" },
              { id: "api", label: "API Reference" },
              { id: "cli", label: "Headless CLI" },
            ] as { id: CodeTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={codeTab === tab.id}
              onClick={() => setCodeTab(tab.id)}
              className={`pb-3 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                codeTab === tab.id
                  ? "border-[#D9480F] dark:border-[#FB923C] text-slate-900 dark:text-white"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {codeTab === "rust" && (
          <CodeBlock
            code={rustSnippet}
            language="rust"
            title={`src/components/${component.id.replace(/-/g, "_")}.rs (${platform})`}
            fileName={`${component.id.replace(/-/g, "_")}.rs`}
          />
        )}

        {codeTab === "cargo" && (
          <CodeBlock
            code={cargoToml}
            language="toml"
            title="Cargo.toml"
            fileName="Cargo.toml"
          />
        )}

        {codeTab === "source" && (
          <CodeBlock
            code={component.sourceExcerpt}
            language="rust"
            title={component.sourceFile}
            fileName={`${component.id}.rs`}
          />
        )}

        {codeTab === "cli" && (
          <div className="space-y-3">
            <CodeBlock
              code={cliCmd}
              language="bash"
              title="Render headless snapshot via examples/kit-gallery"
              showLineNumbers={false}
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Runs deterministic offscreen GPU rendering inside the{" "}
              <code className="font-mono text-slate-700 dark:text-slate-300">
                anomalyco/rune
              </code>{" "}
              workspace without opening a desktop window.
            </p>
          </div>
        )}

        {codeTab === "api" && (
          <div className="rounded-lg border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#0F1115] overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#232730] bg-slate-50 dark:bg-[#14171D] text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <th className="py-2.5 px-4 whitespace-nowrap">Method</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Signature</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Default</th>
                  <th className="py-2.5 px-4">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E222B]">
                {component.apiRows.map((row) => (
                  <tr
                    key={row.method}
                    className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs text-[#C2410C] dark:text-[#FB923C] whitespace-nowrap">
                      {row.method}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-sky-700 dark:text-sky-300 whitespace-nowrap">
                      {row.signature}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {row.defaultValue}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                      {row.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
