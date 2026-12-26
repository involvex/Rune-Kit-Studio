import { useEffect } from "react";
import { X } from "lucide-react";
import { NavSection } from "../types/rune";

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (section: NavSection) => void;
  onToggleTheme: () => void;
}

interface ShortcutRow {
  label: string;
  description: string;
  keys: string[];
  action?: () => void;
}

export function ShortcutsModal({
  open,
  onClose,
  onNavigate,
  onToggleTheme,
}: ShortcutsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isMac =
    typeof navigator !== "undefined" &&
    /Mac|iPod|iPhone|iPad/i.test(navigator.platform);
  const modKey = isMac ? "⌘" : "Ctrl";
  const altKey = isMac ? "⌥" : "Alt";

  const navRows: ShortcutRow[] = [
    {
      label: "Component Gallery",
      description: "Browse and filter all 25 rune-kit widgets",
      keys: [altKey, "1"],
      action: () => {
        onNavigate("components");
        onClose();
      },
    },
    {
      label: "Interactive Playground",
      description: "Edit Rust code with live preview sync",
      keys: [altKey, "2"],
      action: () => {
        onNavigate("playground");
        onClose();
      },
    },
    {
      label: "Interactive Testing",
      description: "Run a11y, keyboard, and responsive checks",
      keys: [altKey, "3"],
      action: () => {
        onNavigate("testing");
        onClose();
      },
    },
    {
      label: "Templates",
      description: "Load multi-component app starters",
      keys: [altKey, "4"],
      action: () => {
        onNavigate("templates");
        onClose();
      },
    },
    {
      label: "Theme Generator",
      description: "Generate themes, customize Kit tokens, and export theme.rs",
      keys: [altKey, "5"],
      action: () => {
        onNavigate("tokens");
        onClose();
      },
    },
    {
      label: "Export Project",
      description: "Generate Cargo.toml and download .zip",
      keys: [altKey, "6"],
      action: () => {
        onNavigate("export");
        onClose();
      },
    },
  ];

  const utilityRows: ShortcutRow[] = [
    {
      label: "Toggle Shortcuts Modal",
      description: "Open or dismiss this quick-access panel",
      keys: [modKey, "/"],
    },
    {
      label: "Focus Component Search",
      description: "Jump directly into sidebar filter input",
      keys: ["/"],
    },
    {
      label: "Toggle Dark / Light Mode",
      description: "Switch studio theme polarity",
      keys: ["Shift", "D"],
      action: () => {
        onToggleTheme();
      },
    },
    {
      label: "Close Modal / Drawer",
      description: "Dismiss active overlay",
      keys: ["Esc"],
      action: onClose,
    },
  ];

  const renderKeycaps = (keys: string[]) => (
    <div className="flex items-center gap-1 shrink-0">
      {keys.map((k, idx) => (
        <kbd
          key={idx}
          className="min-w-[24px] h-6 px-1.5 inline-flex items-center justify-center rounded border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] font-mono text-[11px] font-medium text-slate-700 dark:text-slate-200"
        >
          {k}
        </kbd>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close keyboard shortcuts modal"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        className="relative z-10 w-full max-w-[540px] rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-[#232730]">
          <div>
            <h2
              id="shortcuts-modal-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-white"
            >
              Keyboard Shortcuts
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Click any view below or use its hotkey to jump instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              Navigation
            </div>
            <div className="divide-y divide-slate-100 dark:divide-[#1E222B]">
              {navRows.map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.action}
                  className="w-full flex items-center justify-between gap-4 px-2 py-2.5 text-left rounded-lg hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-slate-900 dark:text-white">
                      {row.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {row.description}
                    </div>
                  </div>
                  {renderKeycaps(row.keys)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              Studio Controls
            </div>
            <div className="divide-y divide-slate-100 dark:divide-[#1E222B]">
              {utilityRows.map((row) =>
                row.action ? (
                  <button
                    key={row.label}
                    type="button"
                    onClick={row.action}
                    className="w-full flex items-center justify-between gap-4 px-2 py-2.5 text-left rounded-lg hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-slate-900 dark:text-white">
                        {row.label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {row.description}
                      </div>
                    </div>
                    {renderKeycaps(row.keys)}
                  </button>
                ) : (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 px-2 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-slate-900 dark:text-white">
                        {row.label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {row.description}
                      </div>
                    </div>
                    {renderKeycaps(row.keys)}
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
