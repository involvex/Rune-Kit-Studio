import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Plus } from 'lucide-react';
import { COMPONENT_CATEGORIES, getDefaultProps, RUNE_COMPONENTS } from '../data/components';
import { ComponentCategory, KitPreset, ThemeMode } from '../types/rune';
import { generateComponentSnippet } from '../utils/rustGenerator';
import { ComponentPreview } from './ComponentPreview';

interface OverviewGridProps {
  search: string;
  kit: KitPreset;
  theme: ThemeMode;
  accentHex: string;
  exportQueue: string[];
  onKitChange: (kit: KitPreset) => void;
  onSelectComponent: (id: string) => void;
  onToggleExport: (id: string) => void;
}

export function OverviewGrid({
  search,
  kit,
  theme,
  accentHex,
  exportQueue,
  onKitChange,
  onSelectComponent,
  onToggleExport,
}: OverviewGridProps) {
  const [category, setCategory] = useState<ComponentCategory | 'All'>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const query = search.trim().toLowerCase();
  const filtered = RUNE_COMPONENTS.filter((c) => {
    const matchesCat = category === 'All' || c.category === category;
    const matchesQuery =
      !query ||
      c.name.toLowerCase().includes(query) ||
      c.summary.toLowerCase().includes(query) ||
      c.modulePath.toLowerCase().includes(query);
    return matchesCat && matchesQuery;
  });

  const handleQuickCopy = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const doc = RUNE_COMPONENTS.find((c) => c.id === id);
    if (!doc) return;
    const code = generateComponentSnippet(doc, getDefaultProps(doc), 'desktop', kit, theme, accentHex);
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const area = document.createElement('textarea');
      area.value = code;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  return (
    <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
      {/* Clean editorial intro — single focal point, zero pill clutter */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b border-slate-200 dark:border-[#232730]">
        <div className="max-w-2xl">
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            anomalyco/rune · crates/rune-kit · examples/kit-gallery
          </div>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            Component gallery for native Rust UI
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
            Inspect live interactive previews, tune Kit tokens in light and dark mode, copy idiomatic Rust snippets, and export ready-to-compile crates for Desktop, Android, and Web.
          </p>
        </div>

        {/* Kit Preset selector matching kit-gallery --kit */}
        <div className="flex flex-col gap-1.5 shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400">Kit Theme Preset</span>
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#171A21]">
            {(['neutral', 'opencode', 'palette'] as KitPreset[]).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onKitChange(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                  kit === preset
                    ? 'bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Category filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {(['All', ...COMPONENT_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
          {filtered.length} components
        </span>
      </div>

      {/* Component Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-dashed border-slate-300 dark:border-[#2B303C]">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No matching components found
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try clearing your search query or switching to the All category.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((comp) => {
            const queued = exportQueue.includes(comp.id);
            const copied = copiedId === comp.id;
            return (
              <article
                key={comp.id}
                className="group flex flex-col rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] hover:border-slate-300 dark:hover:border-[#343A47] transition-colors overflow-hidden"
              >
                {/* Live miniature preview stage */}
                <div className="relative preview-stage-grid h-[150px] px-5 flex items-center justify-center border-b border-slate-200 dark:border-[#232730] w-full">
                  <div aria-hidden="true" className="w-full flex items-center justify-center pointer-events-none">
                    <ComponentPreview
                      componentId={comp.id}
                      props={getDefaultProps(comp)}
                      kit={kit}
                      theme={theme}
                      accentHex={accentHex}
                      mini
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectComponent(comp.id)}
                    aria-label={`Open ${comp.name} documentation and preview`}
                    className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D9480F]"
                  />
                </div>

                {/* Metadata + actions */}
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectComponent(comp.id)}
                      className="text-left group-hover:text-[#C2410C] dark:group-hover:text-[#FB923C] transition-colors"
                    >
                      <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white group-hover:text-[#C2410C] dark:group-hover:text-[#FB923C] inline-flex items-center gap-1">
                        <span>{comp.name}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </h2>
                    </button>
                    <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0 pt-0.5">
                      {comp.platforms.map((p) => p[0].toUpperCase()).join(' / ')}
                    </span>
                  </div>

                  <p className="mt-1 text-[13px] leading-snug text-slate-600 dark:text-slate-400 line-clamp-2 flex-1">
                    {comp.summary}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#1E222B] flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {comp.modulePath}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleQuickCopy(e, comp.id)}
                        aria-label={`Copy Rust snippet for ${comp.name}`}
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                          copied
                            ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                        }`}
                      >
                        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleExport(comp.id);
                        }}
                        aria-label={queued ? `Remove ${comp.name} from export` : `Add ${comp.name} to export`}
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                          queued
                            ? 'text-[#C2410C] dark:text-[#FB923C] bg-[#D9480F]/10 dark:bg-[#FB923C]/15'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                        }`}
                      >
                        {queued ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        <span>{queued ? 'Queued' : 'Export'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
