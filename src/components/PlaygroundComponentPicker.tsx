import { useMemo, useState } from "react";
import { Check, Filter, Plus, Search, X } from "lucide-react";
import { COMPONENT_CATEGORIES, RUNE_COMPONENTS } from "../data/components";
import { ComponentCategory, ComponentDoc, PlatformTarget } from "../types/rune";
import { filterAndSortComponents } from "../utils/componentFilter";

interface PlaygroundComponentPickerProps {
  activeComponentId: string;
  platform: PlatformTarget;
  onInsertComponent: (component: ComponentDoc) => void;
  onLoadComponent: (component: ComponentDoc) => void;
  lastInsertedName: string | null;
}

export function PlaygroundComponentPicker({
  activeComponentId,
  platform,
  onInsertComponent,
  onLoadComponent,
  lastInsertedName,
}: PlaygroundComponentPickerProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ComponentCategory | "All">("All");
  const [platformOnly, setPlatformOnly] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const filtered = useMemo(
    () =>
      filterAndSortComponents(RUNE_COMPONENTS, {
        query,
        category,
        platform: platformOnly ? platform : "all",
        sortBy: query.trim() ? "default" : "name",
      }),
    [query, category, platformOnly, platform],
  );

  const hasFilter = query.trim().length > 0 || category !== "All" || platformOnly;

  const handleReset = () => {
    setQuery("");
    setCategory("All");
    setPlatformOnly(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && filtered.length > 0) {
      e.preventDefault();
      onInsertComponent(filtered[0]);
    } else if (e.key === "Escape" && query) {
      e.preventDefault();
      setQuery("");
    }
  };

  return (
    <section
      aria-label="Quick component search and insert"
      className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-3.5 sm:p-4 space-y-3"
    >
      {/* Search & Filter Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] flex items-center">
          <Search className="w-3.5 h-3.5 absolute left-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Quick search rune-kit components to insert or load..."
            aria-label="Quick search rune-kit components"
            className="w-full h-9 pl-8 pr-8 text-[13px] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-[#D9480F] dark:focus:border-[#FB923C] transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear quick search"
              className="absolute right-2.5 p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex items-center">
            <Filter className="w-3.5 h-3.5 absolute left-2.5 text-slate-400 pointer-events-none" />
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as ComponentCategory | "All")
              }
              aria-label="Filter quick search by category"
              className="h-9 pl-8 pr-7 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-800 dark:text-slate-200 outline-none focus:border-[#D9480F] dark:focus:border-[#FB923C]"
            >
              <option value="All">All Categories</option>
              {COMPONENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setPlatformOnly((prev) => !prev)}
            aria-pressed={platformOnly}
            className={`h-9 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 capitalize ${
              platformOnly
                ? "border-[#D9480F]/50 bg-[#D9480F]/10 text-[#C2410C] dark:border-[#FB923C]/50 dark:bg-[#FB923C]/15 dark:text-[#FDBA74]"
                : "border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600"
            }`}
          >
            {platformOnly ? `${platform} Only` : "All Targets"}
          </button>

          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap px-1">
            {filtered.length}{" "}
            {filtered.length === 1 ? "component" : "components"}
          </span>

          {filtered.length > 8 && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="h-8 px-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#0F1115] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {expanded ? "Compact view" : "Show all"}
            </button>
          )}

          {lastInsertedName && (
            <span
              role="status"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Inserted {lastInsertedName}</span>
            </span>
          )}
        </div>
      </div>

      {/* Matching Components Shelf */}
      {filtered.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-[#171A21] border border-dashed border-slate-200 dark:border-[#2B303C] text-xs text-slate-500 dark:text-slate-400">
          <span>
            No rune-kit components match your current search or filter.
          </span>
          {hasFilter && (
            <button
              type="button"
              onClick={handleReset}
              className="font-medium text-[#D9480F] dark:text-[#FB923C] hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 pr-1 ${
            expanded ? "max-h-[300px] overflow-y-auto" : "max-h-[104px] overflow-y-auto"
          }`}
        >
          {filtered.map((comp) => {
            const isActive = comp.id === activeComponentId;
            return (
              <div
                key={comp.id}
                className={`h-[48px] flex items-center justify-between gap-2 px-2.5 rounded-lg border text-left transition-colors ${
                  isActive
                    ? "border-[#D9480F]/40 bg-[#D9480F]/5 dark:border-[#FB923C]/40 dark:bg-[#FB923C]/10"
                    : "border-slate-200 dark:border-[#232730] bg-slate-50/70 dark:bg-[#161920] hover:border-slate-300 dark:hover:border-slate-600"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {comp.name}
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                    {comp.category}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onInsertComponent(comp)}
                    aria-label={`Insert ${comp.name} into editor`}
                    title={`Insert ${comp.name} builder and imports into editor`}
                    className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold rounded-md bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Insert</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoadComponent(comp)}
                    aria-label={`Load ${comp.name} snippet`}
                    title={`Replace editor with standalone ${comp.name} snippet`}
                    className="inline-flex items-center h-7 px-2 text-[11px] font-medium rounded-md border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#0F1115] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
                  >
                    Load
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
