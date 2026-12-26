import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { PROJECT_TEMPLATES } from "../data/templates";
import { KitPreset, PlatformTarget, ProjectTemplate } from "../types/rune";
import { CodeBlock } from "./CodeBlock";

interface TemplatesViewProps {
  onLoadTemplate: (
    componentIds: string[],
    kit: KitPreset,
    platforms: PlatformTarget[],
  ) => void;
}

export function TemplatesView({ onLoadTemplate }: TemplatesViewProps) {
  const [selected, setSelected] = useState<ProjectTemplate>(
    PROJECT_TEMPLATES[0],
  );
  const [loadedId, setLoadedId] = useState<string | null>(null);

  const handleLoad = (tpl: ProjectTemplate) => {
    onLoadTemplate(tpl.componentIds, tpl.kitPreset, tpl.supportedPlatforms);
    setLoadedId(tpl.id);
    window.setTimeout(() => setLoadedId(null), 2000);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
      <div className="pb-6 border-b border-slate-200 dark:border-[#232730]">
        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
          rune_kit::shell · Ready-to-compile starters
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Application Templates
        </h1>
        <p className="mt-2 text-[15px] text-slate-600 dark:text-slate-400 max-w-2xl">
          Start from complete multi-component Rune layouts for Desktop, Android,
          and Web. Load any starter directly into your Export Project bundle.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
        <div className="space-y-3">
          {PROJECT_TEMPLATES.map((tpl) => {
            const active = selected.id === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSelected(tpl)}
                className={`w-full text-left p-4 rounded-xl border transition-colors ${
                  active
                    ? "border-[#D9480F]/60 dark:border-[#FB923C]/60 bg-white dark:bg-[#14171D]"
                    : "border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] hover:border-slate-300 dark:hover:border-[#343A47]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    {tpl.name}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                    {tpl.primaryPlatform}
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
                  {tpl.description}
                </p>
                <div className="mt-3 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {tpl.componentIds.length} components · kit: {tpl.kitPreset}
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-semibold text-xl text-slate-900 dark:text-white">
                {selected.name}
              </h2>
              <div className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400">
                Targets: {selected.supportedPlatforms.join(" · ")}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleLoad(selected)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors whitespace-nowrap shrink-0"
            >
              {loadedId === selected.id ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Loaded into Export</span>
                </>
              ) : (
                <>
                  <span>Use in Export</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          <CodeBlock
            code={selected.rustCode}
            language="rust"
            title={selected.codeFile}
            fileName={selected.codeFile.split("/").pop()}
          />
        </div>
      </div>
    </div>
  );
}
