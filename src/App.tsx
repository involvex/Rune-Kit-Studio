import { useEffect, useState } from "react";
import { Keyboard, Menu, Moon, Package, Sun } from "lucide-react";
import { ComponentDetail } from "./components/ComponentDetail";
import { ExportView } from "./components/ExportView";
import { OverviewGrid } from "./components/OverviewGrid";
import { PlaygroundView } from "./components/PlaygroundView";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { Sidebar } from "./components/Sidebar";
import { TemplatesView } from "./components/TemplatesView";
import { TestingView } from "./components/TestingView";
import { ThemeCompareModal } from "./components/ThemeCompareModal";
import { DependencyGraphView } from "./components/DependencyGraphView";
import { TokensView } from "./components/TokensView";
import { getComponentById, RUNE_COMPONENTS } from "./data/components";
import { DEFAULT_CUSTOM_TOKENS } from "./data/tokens";
import {
  ComponentCategory,
  CustomTokenState,
  KitPreset,
  NavSection,
  PlatformTarget,
  ThemeMode,
} from "./types/rune";
import { parseShareQueryString, ShareableExportConfig } from "./utils/shareUrl";

const STORAGE_THEME_KEY = "runekit-theme";
const STORAGE_QUEUE_KEY = "runekit-export-queue";
const STORAGE_KIT_KEY = "runekit-kit";
const STORAGE_TOKENS_KEY = "runekit-tokens";

function loadInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
    if (document.documentElement.classList.contains("dark")) return "dark";
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

function loadInitialQueue(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_QUEUE_KEY);
    if (!raw) return ["button", "card", "text-input", "dialog"];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed))
      return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    // ignore storage errors
  }
  return ["button", "card", "text-input", "dialog"];
}

function loadInitialKit(): KitPreset {
  try {
    const raw = window.localStorage.getItem(STORAGE_KIT_KEY);
    if (raw === "neutral" || raw === "opencode" || raw === "palette")
      return raw;
  } catch {
    // ignore
  }
  return "opencode";
}

function loadInitialTokens(): CustomTokenState {
  try {
    const raw = window.localStorage.getItem(STORAGE_TOKENS_KEY);
    if (raw) return { ...DEFAULT_CUSTOM_TOKENS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_CUSTOM_TOKENS;
}

function loadInitialShareConfig(): Partial<ShareableExportConfig> | null {
  if (typeof window === "undefined") return null;
  try {
    return parseShareQueryString(window.location.search);
  } catch {
    return null;
  }
}

export default function App() {
  const [sharedConfig] = useState<Partial<ShareableExportConfig> | null>(
    loadInitialShareConfig,
  );
  const [section, setSection] = useState<NavSection>(() =>
    sharedConfig ? "export" : "components",
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<
    ComponentCategory | "All"
  >("All");
  const [platformFilter, setPlatformFilter] = useState<PlatformTarget | "all">(
    "all",
  );
  const [playgroundInit, setPlaygroundInit] = useState<{
    componentId: string | null;
    code: string | null;
  }>({
    componentId: null,
    code: null,
  });
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [kit, setKit] = useState<KitPreset>(
    () => sharedConfig?.kit ?? loadInitialKit(),
  );
  const [platform, setPlatform] = useState<PlatformTarget>("desktop");
  const [exportTargets, setExportTargets] = useState<PlatformTarget[]>(
    () => sharedConfig?.targets ?? ["desktop", "android", "web"],
  );
  const [exportQueue, setExportQueue] = useState<string[]>(
    () => sharedConfig?.componentIds ?? loadInitialQueue(),
  );
  const [tokens, setTokens] = useState<CustomTokenState>(loadInitialTokens);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [compareState, setCompareState] = useState<{
    open: boolean;
    componentId: string;
    props: Record<string, string | boolean | number> | null;
  }>({ open: false, componentId: "button", props: null });

  // Sync theme class on <html> for Tailwind v4 @custom-variant dark
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_QUEUE_KEY,
        JSON.stringify(exportQueue),
      );
    } catch {
      // ignore
    }
  }, [exportQueue]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KIT_KEY, kit);
    } catch {
      // ignore
    }
  }, [kit]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_TOKENS_KEY, JSON.stringify(tokens));
    } catch {
      // ignore
    }
  }, [tokens]);

  // Global quick-access keyboard shortcuts (Cmd+/ or Ctrl+/, Alt+1..6, Shift+D)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.altKey && !e.metaKey && !e.ctrlKey) {
        const map: Record<string, NavSection> = {
          "1": "components",
          "2": "playground",
          "3": "testing",
          "4": "templates",
          "5": "tokens",
          "6": "export",
        };
        const target = map[e.key];
        if (target) {
          e.preventDefault();
          setSection(target);
          setShortcutsOpen(false);
          return;
        }
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      const inEditable =
        tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (
        !inEditable &&
        e.shiftKey &&
        (e.key === "D" || e.key === "d") &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        setTheme((prev) => (prev === "dark" ? "light" : "dark"));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleTheme = () =>
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  const toggleExportComponent = (id: string) => {
    setExportQueue((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleLoadTemplate = (
    componentIds: string[],
    templateKit: KitPreset,
    platforms: PlatformTarget[],
  ) => {
    setExportQueue(Array.from(new Set(componentIds)));
    setKit(templateKit);
    setExportTargets(platforms);
    setSection("export");
  };

  const handleSelectComponent = (id: string | null) => {
    setSelectedId(id);
    setSection("components");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleOpenPlayground = (componentId: string, code: string) => {
    setPlaygroundInit({ componentId, code });
    setSection("playground");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleResetFilters = () => {
    setSearch("");
    setCategoryFilter("All");
    setPlatformFilter("all");
  };

  const handleOpenCompare = (
    componentId: string,
    props?: Record<string, string | boolean | number>,
  ) => {
    setCompareState({ open: true, componentId, props: props ?? null });
  };

  const selectedDoc = selectedId ? getComponentById(selectedId) : undefined;

  const navLinks: { id: NavSection; label: string }[] = [
    { id: "components", label: "Components" },
    { id: "playground", label: "Playground" },
    { id: "testing", label: "Testing" },
    { id: "templates", label: "Templates" },
    { id: "tokens", label: "Theme" },
    { id: "graph", label: "Graph" },
    { id: "export", label: "Export" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] dark:bg-[#0B0D10] text-[#0F172A] dark:text-[#F1F5F9] transition-colors">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-14 flex items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 border-b border-slate-200 dark:border-[#232730] bg-white/95 dark:bg-[#0F1115]/95 backdrop-blur-sm">
        {/* Zone 1: Single-line Brand wordmark */}
        <div className="flex items-center gap-2 shrink-0">
          {section === "components" && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open component list"
              className="lg:hidden p-1.5 -ml-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSection("components");
              setSelectedId(null);
            }}
            className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            RuneKit Studio
          </button>
        </div>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-[13px] font-medium"
        >
          {navLinks.map((link) => {
            const active = section === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => setSection(link.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "border-[#D9480F] dark:border-[#FB923C] text-slate-900 dark:text-white"
                    : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Shortcuts, Theme toggle & Primary Export action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            aria-label="Open keyboard shortcuts"
            title="Keyboard shortcuts (Cmd+/ or Ctrl+/)"
            className="hidden sm:inline-flex w-9 h-9 items-center justify-center rounded-lg border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
          >
            <Keyboard className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSection("export")}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Package className="w-3.5 h-3.5" />
            <span>Export</span>
            {exportQueue.length > 0 && (
              <span className="font-mono text-[11px] tabular-nums opacity-90">
                ({exportQueue.length})
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Mobile secondary nav strip (single compact row) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden flex items-center gap-1 px-3 py-1.5 border-b border-slate-200 dark:border-[#232730] bg-white dark:bg-[#0F1115] overflow-x-auto"
      >
        {navLinks.map((link) => {
          const active = section === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => setSection(link.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                active
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>

      {/* Main Content Workspace */}
      <div className="flex-1 flex min-w-0">
        {section === "components" && (
          <Sidebar
            selectedId={selectedId}
            search={search}
            category={categoryFilter}
            platformFilter={platformFilter}
            onSearchChange={setSearch}
            onPlatformFilterChange={setPlatformFilter}
            onSelectComponent={handleSelectComponent}
            exportQueue={exportQueue}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />
        )}

        <main className="flex-1 min-w-0">
          {section === "components" && !selectedDoc && (
            <OverviewGrid
              search={search}
              category={categoryFilter}
              platformFilter={platformFilter}
              kit={kit}
              theme={theme}
              accentHex={tokens.accentHex}
              exportQueue={exportQueue}
              onSearchChange={setSearch}
              onCategoryChange={setCategoryFilter}
              onPlatformFilterChange={setPlatformFilter}
              onResetFilters={handleResetFilters}
              onKitChange={setKit}
              onSelectComponent={handleSelectComponent}
              onToggleExport={toggleExportComponent}
              onCompareThemes={(id) => handleOpenCompare(id)}
            />
          )}

          {section === "components" && selectedDoc && (
            <ComponentDetail
              component={selectedDoc}
              kit={kit}
              theme={theme}
              platform={platform}
              accentHex={tokens.accentHex}
              isQueued={exportQueue.includes(selectedDoc.id)}
              onKitChange={setKit}
              onPlatformChange={setPlatform}
              onToggleExport={toggleExportComponent}
              onOpenPlayground={handleOpenPlayground}
              onCompareThemes={(id, props) => handleOpenCompare(id, props)}
              onBackToAll={() => handleSelectComponent(null)}
            />
          )}

          {section === "playground" && (
            <PlaygroundView
              initialComponentId={playgroundInit.componentId}
              initialCode={playgroundInit.code}
              kit={kit}
              theme={theme}
              platform={platform}
              accentHex={tokens.accentHex}
              exportQueue={exportQueue}
              onKitChange={setKit}
              onPlatformChange={setPlatform}
              onToggleExport={toggleExportComponent}
            />
          )}

          {section === "testing" && (
            <TestingView
              kit={kit}
              theme={theme}
              accentHex={tokens.accentHex}
              onKitChange={setKit}
            />
          )}

          {section === "templates" && (
            <TemplatesView onLoadTemplate={handleLoadTemplate} />
          )}

          {section === "tokens" && (
            <TokensView
              tokens={tokens}
              theme={theme}
              onChange={setTokens}
              onApplyKit={setKit}
            />
          )}

          {section === "graph" && (
            <DependencyGraphView
              onSelectComponent={handleSelectComponent}
              onOpenPlayground={handleOpenPlayground}
            />
          )}

          {section === "export" && (
            <ExportView
              componentIds={exportQueue}
              kit={kit}
              theme={theme}
              tokens={tokens}
              initialTargets={exportTargets}
              initialProjectName={sharedConfig?.projectName}
              initialVersion={sharedConfig?.version}
              initialIncludeGallery={sharedConfig?.includeGalleryExample}
              initialPresetName={sharedConfig?.presetName}
              onRemoveComponent={(id) =>
                setExportQueue((prev) => prev.filter((item) => item !== id))
              }
              onAddAllComponents={() =>
                setExportQueue(RUNE_COMPONENTS.map((c) => c.id))
              }
              onClearQueue={() => setExportQueue([])}
              onReplaceQueue={(ids) => setExportQueue(ids)}
              onKitChange={setKit}
            />
          )}
        </main>
      </div>

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        onNavigate={(target) => {
          setSection(target);
          window.scrollTo({ top: 0, behavior: "auto" });
        }}
        onToggleTheme={toggleTheme}
      />

      <ThemeCompareModal
        open={compareState.open}
        componentId={compareState.componentId}
        initialProps={compareState.props}
        activeKit={kit}
        studioTheme={theme}
        platform={platform}
        accentHex={tokens.accentHex}
        onClose={() => setCompareState((prev) => ({ ...prev, open: false }))}
        onApplyKit={setKit}
      />
    </div>
  );
}
