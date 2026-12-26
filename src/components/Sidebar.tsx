import { useEffect, useRef } from "react";
import { LayoutGrid, Search, X } from "lucide-react";
import { COMPONENT_CATEGORIES, RUNE_COMPONENTS } from "../data/components";
import { ComponentCategory, ComponentDoc, PlatformTarget } from "../types/rune";
import { filterAndSortComponents } from "../utils/componentFilter";

interface SidebarProps {
  selectedId: string | null;
  search: string;
  category: ComponentCategory | "All";
  platformFilter: PlatformTarget | "all";
  onSearchChange: (val: string) => void;
  onPlatformFilterChange: (plat: PlatformTarget | "all") => void;
  onSelectComponent: (id: string | null) => void;
  exportQueue: string[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  selectedId,
  search,
  category,
  platformFilter,
  onSearchChange,
  onPlatformFilterChange,
  onSelectComponent,
  exportQueue,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = filterAndSortComponents(RUNE_COMPONENTS, {
    query: search,
    category,
    platform: platformFilter,
  });

  const grouped = COMPONENT_CATEGORIES.map((cat) => ({
    category: cat,
    items: filtered.filter((c) => c.category === cat),
  })).filter((g) => g.items.length > 0);

  const handleSelect = (id: string | null) => {
    onSelectComponent(id);
    onCloseMobile();
  };

  const renderNavBody = (
    items: { category: string; items: ComponentDoc[] }[],
  ) => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-slate-200 dark:border-[#232730] space-y-2.5">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 absolute left-3 text-slate-400 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter components..."
            aria-label="Filter components"
            className="w-full h-9 pl-8 pr-8 text-[13px] rounded-lg bg-slate-100 dark:bg-[#171A21] border border-transparent focus:border-[#D9480F]/60 dark:focus:border-[#FB923C]/60 focus:bg-white dark:focus:bg-[#12151B] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none transition-colors"
          />
          {search ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear component search"
              className="absolute right-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex absolute right-2.5 text-[10px] font-mono text-slate-400 border border-slate-200 dark:border-slate-700 rounded px-1">
              /
            </kbd>
          )}
        </div>

        {/* Compact platform quick-filter */}
        <div className="grid grid-cols-4 gap-0.5 p-0.5 rounded-md bg-slate-100 dark:bg-[#171A21]">
          {(["all", "desktop", "android", "web"] as const).map((plat) => (
            <button
              key={plat}
              type="button"
              onClick={() => onPlatformFilterChange(plat)}
              aria-label={`Sidebar filter ${plat}`}
              className={`py-1 text-[10.5px] font-medium rounded capitalize transition-colors ${
                platformFilter === plat
                  ? "bg-white dark:bg-[#0F1115] text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {plat === "all"
                ? "All"
                : plat === "desktop"
                  ? "Desk"
                  : plat === "android"
                    ? "Droid"
                    : "Web"}
            </button>
          ))}
        </div>
      </div>

      <nav
        aria-label="Component catalog"
        className="flex-1 overflow-y-auto p-3 space-y-5"
      >
        <button
          type="button"
          onClick={() => handleSelect(null)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
            selectedId === null
              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
              : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>All Components</span>
          </span>
          <span className="font-mono text-[11px] opacity-70 tabular-nums">
            {filtered.length}
          </span>
        </button>

        {items.length === 0 ? (
          <div className="px-3 py-6 text-xs text-slate-500 dark:text-slate-400 text-center">
            No matching components.
          </div>
        ) : (
          items.map((group) => (
            <div key={group.category} className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
                {group.category}
              </div>
              {group.items.map((item) => {
                const active = selectedId === item.id;
                const queued = exportQueue.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-md text-[13px] transition-colors ${
                      active
                        ? "bg-[#D9480F]/10 dark:bg-[#FB923C]/15 text-[#C2410C] dark:text-[#FDBA74] font-semibold"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
                    }`}
                  >
                    <span className="truncate">{item.name}</span>
                    {queued && (
                      <span className="text-[10px] font-mono text-[#C2410C] dark:text-[#FB923C] shrink-0">
                        added
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 border-r border-slate-200 dark:border-[#232730] bg-white dark:bg-[#0F1115] sticky top-14 h-[calc(100vh-3.5rem)]">
        {renderNavBody(grouped)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Close component menu"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full bg-white dark:bg-[#0F1115] border-r border-slate-200 dark:border-[#232730] shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#232730]">
              <span className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Components
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close drawer"
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="h-[calc(100%-3rem)]">{renderNavBody(grouped)}</div>
          </aside>
        </div>
      )}
    </>
  );
}
