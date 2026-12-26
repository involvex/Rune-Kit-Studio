import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Columns3,
  Copy,
  Globe,
  Monitor,
  Plus,
  RotateCcw,
  Search,
  Smartphone,
  X,
} from "lucide-react";
import {
  COMPONENT_CATEGORIES,
  getDefaultProps,
  RUNE_COMPONENTS,
} from "../data/components";
import {
  ComponentCategory,
  KitPreset,
  PlatformTarget,
  ThemeMode,
} from "../types/rune";
import {
  countByPlatform,
  filterAndSortComponents,
  hasActiveFilters,
  SortOption,
} from "../utils/componentFilter";
import { generateComponentSnippet } from "../utils/rustGenerator";
import { ComponentPreview } from "./ComponentPreview";

interface OverviewGridProps {
  search: string;
  category: ComponentCategory | "All";
  platformFilter: PlatformTarget | "all";
  kit: KitPreset;
  theme: ThemeMode;
  accentHex: string;
  exportQueue: string[];
  onSearchChange: (val: string) => void;
  onCategoryChange: (cat: ComponentCategory | "All") => void;
  onPlatformFilterChange: (plat: PlatformTarget | "all") => void;
  onResetFilters: () => void;
  onKitChange: (kit: KitPreset) => void;
  onSelectComponent: (id: string) => void;
  onToggleExport: (id: string) => void;
  onCompareThemes: (id: string) => void;
}

export function OverviewGrid({
  search,
  category,
  platformFilter,
  kit,
  theme,
  accentHex,
  exportQueue,
  onSearchChange,
  onCategoryChange,
  onPlatformFilterChange,
  onResetFilters,
  onKitChange,
  onSelectComponent,
  onToggleExport,
  onCompareThemes,
}: OverviewGridProps) {
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = filterAndSortComponents(RUNE_COMPONENTS, {
    query: search,
    category,
    platform: platformFilter,
    sortBy,
  });

  const platformCounts = countByPlatform(RUNE_COMPONENTS, search, category);
  const filtersActive = hasActiveFilters({
    query: search,
    category,
    platform: platformFilter,
  });

  const handleQuickCopy = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const doc = RUNE_COMPONENTS.find((c) => c.id === id);
    if (!doc) return;
    const code = generateComponentSnippet(
      doc,
      getDefaultProps(doc),
      "desktop",
      kit,
      theme,
      accentHex,
    );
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
    setCopiedId(id);
    window.setTimeout(
      () => setCopiedId((prev) => (prev === id ? null : prev)),
      1600,
    );
  };

  return (
    <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-7">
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
            Inspect live interactive previews, tune Kit tokens in light and dark
            mode, copy idiomatic Rust snippets, and export ready-to-compile
            crates for Desktop, Android, and Web.
          </p>
        </div>

        {/* Kit Preset selector matching kit-gallery --kit */}
        <div className="flex flex-col gap-1.5 shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Kit Theme Preset
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#171A21]">
              {(["neutral", "opencode", "palette"] as KitPreset[]).map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onKitChange(preset)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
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
              onClick={() => onCompareThemes(filtered[0]?.id || "button")}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#14171D] text-slate-700 dark:text-slate-200 hover:border-[#D9480F]/50 dark:hover:border-[#FB923C]/50 transition-colors whitespace-nowrap shrink-0"
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>Compare Kits</span>
            </button>
          </div>
        </div>
      </div>

      {/* Unified Instant Search, Platform & Sort Toolbar */}
      <div className="space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Instant search input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by name, module, or feature..."
              aria-label="Search gallery components"
              className="w-full h-9.5 pl-9 pr-8 text-[13px] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#14171D] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-[#D9480F] dark:focus:border-[#FB923C] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear gallery search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Platform Filter */}
            <div
              role="group"
              aria-label="Filter by platform"
              className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#171A21] overflow-x-auto max-w-full"
            >
              {(
                [
                  {
                    id: "all",
                    label: "All",
                    Icon: null,
                    count: platformCounts.all,
                  },
                  {
                    id: "desktop",
                    label: "Desktop",
                    Icon: Monitor,
                    count: platformCounts.desktop,
                  },
                  {
                    id: "android",
                    label: "Android",
                    Icon: Smartphone,
                    count: platformCounts.android,
                  },
                  {
                    id: "web",
                    label: "Web",
                    Icon: Globe,
                    count: platformCounts.web,
                  },
                ] as const
              ).map(({ id, label, Icon, count }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onPlatformFilterChange(id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    platformFilter === id
                      ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  <span>{label}</span>
                  <span className="font-mono text-[10.5px] opacity-60 tabular-nums">
                    {count}
                  </span>
                </button>
              ))}
            </div>

            {/* Sort order */}
            <select
              aria-label="Sort components"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-9 px-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#14171D] text-slate-700 dark:text-slate-200 outline-none focus:border-[#D9480F]"
            >
              <option value="default">Sort: Featured</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="category">Sort: Category</option>
            </select>
          </div>
        </div>

        {/* Category filter bar + live count + reset */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            {(["All", ...COMPONENT_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  category === cat
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {filtersActive && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#C2410C] dark:text-[#FB923C] hover:underline whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset filters</span>
              </button>
            )}
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {filtered.length} of {RUNE_COMPONENTS.length}
            </span>
          </div>
        </div>
      </div>

      {/* Component Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-dashed border-slate-300 dark:border-[#2B303C] space-y-3">
          <div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No matching components found
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              No results match your current search, platform ({platformFilter}),
              and category ({category}) filters.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90 transition-opacity"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset filters</span>
          </button>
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
                  <div
                    aria-hidden="true"
                    className="w-full flex items-center justify-center pointer-events-none"
                  >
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
                      {comp.platforms
                        .map((p) => p[0].toUpperCase())
                        .join(" / ")}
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
                        onClick={(e) => {
                          e.stopPropagation();
                          onCompareThemes(comp.id);
                        }}
                        aria-label={`Compare themes for ${comp.name}`}
                        title={`Compare kits on ${comp.name}`}
                        className="inline-flex items-center justify-center w-6 h-6 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-md transition-colors"
                      >
                        <Columns3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleQuickCopy(e, comp.id)}
                        aria-label={`Copy Rust snippet for ${comp.name}`}
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                          copied
                            ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10"
                            : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
                        }`}
                      >
                        {copied ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copied ? "Copied" : "Copy"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleExport(comp.id);
                        }}
                        aria-label={
                          queued
                            ? `Remove ${comp.name} from export`
                            : `Add ${comp.name} to export`
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                          queued
                            ? "text-[#C2410C] dark:text-[#FB923C] bg-[#D9480F]/10 dark:bg-[#FB923C]/15"
                            : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
                        }`}
                      >
                        {queued ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Plus className="w-3 h-3" />
                        )}
                        <span>{queued ? "Queued" : "Export"}</span>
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
