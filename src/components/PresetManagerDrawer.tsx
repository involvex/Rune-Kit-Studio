import { type ChangeEvent, type DragEvent, type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  Archive,
  Bold,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Download,
  FileText,
  Italic,
  Link2,
  List,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getComponentById } from '../data/components';
import { CustomTokenState, PlatformTarget, ThemeMode } from '../types/rune';
import {
  countPresetsByTag,
  ExportPreset,
  filterAndSortPresets,
  formatProjectTypeLabel,
  getBatchZipFilename,
  MAX_PRESET_NOTES_LENGTH,
  PresetFilterTag,
  PresetSortMode,
  serializePresetJson,
  serializePresetLibraryJson,
  slugifyPresetName,
} from '../utils/exportPresets';
import { generateExportBundle } from '../utils/rustGenerator';
import { RichTextNotes } from './RichTextNotes';

interface PresetManagerDrawerProps {
  open: boolean;
  presets: ExportPreset[];
  theme: ThemeMode;
  tokens: CustomTokenState;
  onClose: () => void;
  onRestorePreset: (preset: ExportPreset) => void;
  onRenamePreset: (id: string, nextName: string) => { ok: true } | { ok: false; error: string };
  onUpdateNotes: (id: string, notes: string) => { ok: true } | { ok: false; error: string };
  onDeletePreset: (preset: ExportPreset) => void;
  onUndoDelete?: () => void;
  canUndoDelete?: boolean;
  onImportFile: (file: File) => Promise<{ ok: true; message: string } | { ok: false; error: string }>;
}

const TARGET_BADGE: Record<PlatformTarget, string> = {
  desktop: 'D',
  android: 'A',
  web: 'W',
};

const TARGET_LABEL: Record<PlatformTarget, string> = {
  desktop: 'Desktop',
  android: 'Android',
  web: 'Web (Wasm)',
};

const FILTER_TAGS: { id: PresetFilterTag; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'multi-platform', label: 'Multi-Platform' },
  { id: 'single-target', label: 'Single-Target' },
  { id: 'desktop', label: 'Desktop' },
  { id: 'android', label: 'Android' },
  { id: 'web', label: 'Web' },
];

function formatTargetsCompact(targets: PlatformTarget[]): string {
  return targets.map((t) => TARGET_BADGE[t]).join('/');
}

function formatTargetsFull(targets: PlatformTarget[]): string {
  return targets.map((t) => TARGET_LABEL[t]).join(', ');
}

function formatComponentPreview(componentIds: string[]): string {
  if (componentIds.length === 0) return 'None queued';
  const names = componentIds.map((id) => getComponentById(id)?.name ?? id);
  if (names.length <= 5) return names.join(', ');
  return `${names.slice(0, 5).join(', ')} +${names.length - 5} more`;
}

function formatSavedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function triggerJsonDownload(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    document.body.removeChild(area);
  }
}

export function PresetManagerDrawer({
  open,
  presets,
  theme,
  tokens,
  onClose,
  onRestorePreset,
  onRenamePreset,
  onUpdateNotes,
  onDeletePreset,
  onUndoDelete,
  canUndoDelete = false,
  onImportFile,
}: PresetManagerDrawerProps) {
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState<PresetFilterTag>('all');
  const [sortMode, setSortMode] = useState<PresetSortMode>('newest');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [notesEditingId, setNotesEditingId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [notesPreviewMode, setNotesPreviewMode] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number } | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string; allowUndo?: boolean } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const notesTextareaRef = useRef<HTMLTextAreaElement>(null);

  const tagCounts = useMemo(() => countPresetsByTag(presets), [presets]);
  const filteredPresets = useMemo(
    () => filterAndSortPresets(presets, { query: search, tag: activeTag, sort: sortMode }),
    [presets, search, activeTag, sortMode]
  );
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allFilteredSelected =
    filteredPresets.length > 0 && filteredPresets.every((p) => selectedIdSet.has(p.id));
  const selectedPresets = useMemo(
    () => presets.filter((p) => selectedIdSet.has(p.id)),
    [presets, selectedIdSet]
  );

  // Prune selection if presets are deleted
  useEffect(() => {
    const validIds = new Set(presets.map((p) => p.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [presets]);

  useEffect(() => {
    if (!open) {
      setEditingId(null);
      setRenameError(null);
      setNotesEditingId(null);
      setNotesError(null);
      setNotesPreviewMode(false);
      setHoveredId(null);
      setIsDragging(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingId) {
          e.preventDefault();
          setEditingId(null);
          setRenameError(null);
        } else if (notesEditingId) {
          e.preventDefault();
          setNotesEditingId(null);
          setNotesError(null);
          setNotesPreviewMode(false);
        } else {
          e.preventDefault();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, editingId, notesEditingId, onClose]);

  useEffect(() => {
    if (editingId) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [editingId]);

  useEffect(() => {
    if (notesEditingId && !notesPreviewMode) {
      notesTextareaRef.current?.focus();
    }
  }, [notesEditingId, notesPreviewMode]);

  if (!open) return null;

  const startNotesEdit = (preset: ExportPreset) => {
    setNotesEditingId(preset.id);
    setNotesDraft(preset.notes ?? '');
    setNotesPreviewMode(false);
    setNotesError(null);
    setFeedback(null);
  };

  const cancelNotesEdit = () => {
    setNotesEditingId(null);
    setNotesDraft('');
    setNotesPreviewMode(false);
    setNotesError(null);
  };

  const applyNotesFormat = (kind: 'bold' | 'italic' | 'code' | 'list' | 'link') => {
    const el = notesTextareaRef.current;
    const start = el ? el.selectionStart : notesDraft.length;
    const end = el ? el.selectionEnd : notesDraft.length;
    const selected = notesDraft.slice(start, end);
    let insertion = '';
    let cursorOffset = 0;

    if (kind === 'bold') {
      const inner = selected || 'bold text';
      insertion = `**${inner}**`;
      cursorOffset = insertion.length;
    } else if (kind === 'italic') {
      const inner = selected || 'italic text';
      insertion = `*${inner}*`;
      cursorOffset = insertion.length;
    } else if (kind === 'code') {
      const inner = selected || 'rune-kit';
      insertion = `\`${inner}\``;
      cursorOffset = insertion.length;
    } else if (kind === 'list') {
      const linePrefix = start > 0 && notesDraft[start - 1] !== '\n' ? '\n- ' : '- ';
      insertion = `${linePrefix}${selected || 'Note item'}`;
      cursorOffset = insertion.length;
    } else {
      const label = selected || 'Rune Docs';
      insertion = `[${label}](https://github.com/anomalyco/rune)`;
      cursorOffset = insertion.length;
    }

    const next = `${notesDraft.slice(0, start)}${insertion}${notesDraft.slice(end)}`.slice(
      0,
      MAX_PRESET_NOTES_LENGTH
    );
    setNotesDraft(next);
    setNotesPreviewMode(false);
    window.requestAnimationFrame(() => {
      if (notesTextareaRef.current) {
        notesTextareaRef.current.focus();
        const pos = Math.min(start + cursorOffset, next.length);
        notesTextareaRef.current.setSelectionRange(pos, pos);
      }
    });
  };

  const submitNotes = (e: FormEvent<HTMLFormElement>, preset: ExportPreset) => {
    e.preventDefault();
    const res = onUpdateNotes(preset.id, notesDraft);
    if (!res.ok) {
      setNotesError(res.error);
      return;
    }
    const hadText = Boolean(notesDraft.trim());
    setNotesEditingId(null);
    setNotesPreviewMode(false);
    setNotesError(null);
    setFeedback({
      type: 'success',
      message: hadText
        ? `Saved notes for "${preset.name}".`
        : `Cleared notes for "${preset.name}".`,
    });
  };

  const startRename = (preset: ExportPreset) => {
    setEditingId(preset.id);
    setEditingName(preset.name);
    setRenameError(null);
    setFeedback(null);
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditingName('');
    setRenameError(null);
  };

  const submitRename = (e: FormEvent<HTMLFormElement>, id: string) => {
    e.preventDefault();
    const res = onRenamePreset(id, editingName);
    if (!res.ok) {
      setRenameError(res.error);
      return;
    }
    const trimmed = editingName.trim();
    setEditingId(null);
    setRenameError(null);
    setFeedback({ type: 'success', message: `Renamed preset to "${trimmed}".` });
  };

  const handleDelete = (preset: ExportPreset) => {
    if (editingId === preset.id) cancelRename();
    if (expandedId === preset.id) setExpandedId(null);
    onDeletePreset(preset);
    setFeedback({
      type: 'success',
      message: `Deleted "${preset.name}".`,
      allowUndo: true,
    });
  };

  const handleCopyJson = async (preset: ExportPreset) => {
    await copyText(serializePresetJson(preset));
    setCopiedId(preset.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === preset.id ? null : prev));
    }, 1800);
  };

  const handleExportAll = () => {
    if (presets.length === 0) return;
    triggerJsonDownload('runekit-presets.json', serializePresetLibraryJson(presets));
    setFeedback({
      type: 'success',
      message: `Exported ${presets.length} preset${presets.length === 1 ? '' : 's'} to runekit-presets.json.`,
    });
  };

  const handleIncomingFile = async (file: File) => {
    const result = await onImportFile(file);
    if (result.ok) {
      setFeedback({ type: 'success', message: result.message });
    } else {
      setFeedback({ type: 'error', message: result.error });
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await handleIncomingFile(file);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const toggleSelectPreset = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredPresets.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const next = new Set(selectedIds);
      for (const preset of filteredPresets) next.add(preset.id);
      setSelectedIds(Array.from(next));
    }
  };

  const handleBatchExportZips = async () => {
    if (selectedPresets.length === 0 || batchProgress) return;
    const usedFilenames = new Set<string>();
    const total = selectedPresets.length;
    setBatchProgress({ current: 0, total });
    setFeedback(null);

    try {
      for (let i = 0; i < selectedPresets.length; i += 1) {
        const preset = selectedPresets[i];
        setBatchProgress({ current: i + 1, total });

        const files = generateExportBundle({
          projectName: preset.projectName,
          version: preset.version,
          kit: preset.kit,
          theme,
          targets: preset.targets,
          componentIds: preset.componentIds,
          includeGalleryExample: preset.includeGalleryExample,
          customTokens: tokens,
        });

        const zip = new JSZip();
        const root = zip.folder(preset.projectName) || zip;
        for (const file of files) {
          root.file(file.path, file.content);
        }

        const blob = await zip.generateAsync({
          type: 'blob',
          compression: 'DEFLATE',
          compressionOptions: { level: 6 },
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = getBatchZipFilename(preset, usedFilenames);
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);

        if (i < selectedPresets.length - 1) {
          await new Promise((resolve) => window.setTimeout(resolve, 120));
        }
      }

      setFeedback({
        type: 'success',
        message: `Downloaded ${total} separate zip bundle${total === 1 ? '' : 's'}.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'Could not generate all zip bundles. Please try again.',
      });
    } finally {
      setBatchProgress(null);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await handleIncomingFile(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preset-drawer-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close preset manager"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/40 dark:bg-black/60 backdrop-blur-[2px] cursor-default"
      />

      {/* Drawer Panel */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative z-10 w-full max-w-lg h-full bg-white dark:bg-[#111318] border-l shadow-2xl flex flex-col transition-colors ${
          isDragging
            ? 'border-[#D9480F] dark:border-[#FB923C]'
            : 'border-slate-200 dark:border-[#232730]'
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#232730] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <h2
                id="preset-drawer-title"
                className="font-display text-base font-semibold text-slate-900 dark:text-white"
              >
                Manage Presets
              </h2>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                {search.trim() || activeTag !== 'all'
                  ? `Showing ${filteredPresets.length} of ${presets.length}`
                  : `${presets.length} saved`}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Rename, inspect, delete, or import JSON files to restore your workspace.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {presets.length > 0 && (
              <button
                type="button"
                onClick={handleExportAll}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export All</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Manage Presets drawer"
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search + Import Toolbar */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-[#232730] bg-slate-50/70 dark:bg-[#14171D] space-y-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, keyword, or notes..."
                aria-label="Search saved presets by title, keyword, or notes"
                className="w-full h-9 pl-8 pr-8 text-[13px] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#171A21] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-[#D9480F]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear preset search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Import preset JSON file to restore workspace"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import &amp; Restore</span>
            </button>
          </div>

          {presets.length > 0 && (
            <>
              {/* Category Filtering Tags (Project Type & Target Platform) */}
              <div
                role="group"
                aria-label="Filter presets by project type or platform"
                className="flex items-center gap-1.5 flex-wrap"
              >
                {FILTER_TAGS.map((tag) => {
                  const active = activeTag === tag.id;
                  const count = tagCounts[tag.id];
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => setActiveTag(tag.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1 h-6 px-2 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-slate-900 border-slate-900 text-white dark:bg-white dark:border-white dark:text-slate-950'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-[#171A21] dark:border-[#2B303C] dark:text-slate-300 dark:hover:bg-white/10'
                      }`}
                    >
                      <span>{tag.label}</span>
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          active ? 'opacity-80' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAllFiltered}
                    aria-label={allFilteredSelected ? 'Deselect all visible presets' : 'Select all visible presets'}
                    className="w-3.5 h-3.5 accent-[#D9480F] rounded"
                  />
                  <span>
                    {selectedPresets.length > 0
                      ? `${selectedPresets.length} selected`
                      : 'Select all'}
                  </span>
                </label>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as PresetSortMode)}
                    aria-label="Sort saved presets"
                    className="h-7 px-2 text-[11px] font-medium rounded-md border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#171A21] text-slate-700 dark:text-slate-200 outline-none focus:border-[#D9480F]"
                  >
                    <option value="newest">Newest</option>
                    <option value="name">Name A–Z</option>
                    <option value="components">Most Components</option>
                  </select>

                  <button
                    type="button"
                    onClick={handleBatchExportZips}
                    disabled={selectedPresets.length === 0 || Boolean(batchProgress)}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#171A21] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:pointer-events-none"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>
                      {batchProgress
                        ? `Exporting ${batchProgress.current}/${batchProgress.total}...`
                        : `Export Zips${selectedPresets.length > 0 ? ` (${selectedPresets.length})` : ''}`}
                    </span>
                  </button>
                </div>
              </div>
            </>
          )}

          {isDragging && (
            <div className="px-3 py-2 rounded-lg border border-dashed border-[#D9480F] dark:border-[#FB923C] bg-[#D9480F]/5 dark:bg-[#FB923C]/10 text-xs font-medium text-[#C2410C] dark:text-[#FDBA74] text-center">
              Drop a .json preset file to import and restore workspace
            </div>
          )}

          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`flex items-center justify-between gap-2 text-xs font-medium ${
                feedback.type === 'error'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              <span className="min-w-0 truncate">{feedback.message}</span>
              {feedback.allowUndo && canUndoDelete && onUndoDelete && (
                <button
                  type="button"
                  onClick={() => {
                    onUndoDelete();
                    setFeedback({ type: 'success', message: 'Restored deleted preset.' });
                  }}
                  className="underline font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
                >
                  Undo
                </button>
              )}
            </div>
          )}
        </div>

        {/* Scrollable Preset List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-[#232730]">
          {presets.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center px-8 text-center">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No saved presets yet
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Save your current export bundle from the Export view, or import a previously saved <code className="font-mono">.json</code> preset file to restore your workspace right away.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import .json preset</span>
              </button>
            </div>
          ) : filteredPresets.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No presets match your current filter{search.trim() ? ` for “${search.trim()}”` : ''}.
              </p>
              {(activeTag !== 'all' || search.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTag('all');
                    setSearch('');
                  }}
                  className="text-xs font-medium text-[#C2410C] dark:text-[#FB923C] hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            filteredPresets.map((preset, index) => {
              const isEditing = editingId === preset.id;
              const isExpanded = expandedId === preset.id;
              const isCopied = copiedId === preset.id;
              const isHovered = hoveredId === preset.id;
              const flipTooltipUp = filteredPresets.length >= 3 && index >= filteredPresets.length - 1;
              const tooltipId = `preset-tooltip-${preset.id}`;
              const savedDate = formatSavedDate(preset.createdAt);
              const projectTypeLabel = formatProjectTypeLabel(preset);

              return (
                <article key={preset.id} className="px-5 py-4 space-y-3">
                  {/* Title / Inline Rename Form */}
                  {isEditing ? (
                    <form
                      onSubmit={(e) => submitRename(e, preset.id)}
                      className="space-y-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          ref={renameInputRef}
                          type="text"
                          value={editingName}
                          onChange={(e) => {
                            setEditingName(e.target.value);
                            if (renameError) setRenameError(null);
                          }}
                          maxLength={64}
                          aria-label="New preset name"
                          className="flex-1 min-w-0 h-8 px-2.5 text-sm font-medium rounded-md border border-[#D9480F] bg-white dark:bg-[#171A21] text-slate-900 dark:text-white outline-none"
                        />
                        <button
                          type="submit"
                          className="h-8 px-2.5 text-xs font-semibold rounded-md bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors whitespace-nowrap shrink-0"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={cancelRename}
                          className="h-8 px-2.5 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2B303C] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                        >
                          Cancel
                        </button>
                      </div>
                      {renameError && (
                        <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                          {renameError}
                        </p>
                      )}
                    </form>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={selectedIdSet.has(preset.id)}
                          onChange={() => toggleSelectPreset(preset.id)}
                          aria-label={`Select preset '${preset.name}' for batch export`}
                          className="mt-1 w-3.5 h-3.5 accent-[#D9480F] shrink-0 cursor-pointer"
                        />
                        <div
                          className="relative min-w-0 outline-none rounded-md -mx-1.5 px-1.5 py-0.5 focus-visible:ring-2 focus-visible:ring-[#D9480F]/50"
                          tabIndex={0}
                          aria-describedby={isHovered ? tooltipId : undefined}
                          onMouseEnter={() => setHoveredId(preset.id)}
                          onMouseLeave={() => setHoveredId((prev) => (prev === preset.id ? null : prev))}
                          onFocus={() => setHoveredId(preset.id)}
                          onBlur={() => setHoveredId((prev) => (prev === preset.id ? null : prev))}
                        >
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate cursor-default">
                            {preset.name}
                          </h3>
                          <p className="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums leading-relaxed">
                            <span>
                              {preset.projectName} · {preset.kit} · {formatTargetsCompact(preset.targets)} · {preset.componentIds.length} component{preset.componentIds.length === 1 ? '' : 's'} · v{preset.version}
                            </span>
                            <span className="block text-[10px] text-slate-400 dark:text-slate-500">
                              {projectTypeLabel}
                              {savedDate ? ` · Saved ${savedDate}` : ''}
                            </span>
                          </p>

                          {/* Hover / Focus Preview Tooltip */}
                          {isHovered && (
                            <div
                              id={tooltipId}
                              role="tooltip"
                              className={`pointer-events-none absolute left-0 z-30 w-80 max-w-[calc(100vw-4rem)] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#171A21] shadow-xl p-3 text-xs space-y-2 ${
                                flipTooltipUp ? 'bottom-full mb-2' : 'top-full mt-2'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-[#232730]">
                                <span className="font-semibold text-slate-900 dark:text-white truncate">
                                  {preset.name}
                                </span>
                                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                                  {projectTypeLabel}
                                </span>
                              </div>
                              <dl className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 text-[11px]">
                                <dt className="text-slate-500 dark:text-slate-400">Queue</dt>
                                <dd className="font-mono text-slate-800 dark:text-slate-200">
                                  {preset.componentIds.length} component{preset.componentIds.length === 1 ? '' : 's'}
                                  <span className="block font-sans text-[10px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                                    {formatComponentPreview(preset.componentIds)}
                                  </span>
                                </dd>
                                <dt className="text-slate-500 dark:text-slate-400">Targets</dt>
                                <dd className="font-medium text-slate-800 dark:text-slate-200">
                                  {formatTargetsFull(preset.targets)}
                                </dd>
                                <dt className="text-slate-500 dark:text-slate-400">Kit settings</dt>
                                <dd className="font-mono text-slate-800 dark:text-slate-200">
                                  {preset.kit} · v{preset.version}
                                  <span className="block font-sans text-[10px] text-slate-500 dark:text-slate-400">
                                    gallery.rs {preset.includeGalleryExample ? 'included' : 'omitted'}
                                  </span>
                                </dd>
                                {preset.notes && (
                                  <>
                                    <dt className="text-slate-500 dark:text-slate-400">Notes</dt>
                                    <dd className="font-sans text-[10px] text-slate-600 dark:text-slate-300 line-clamp-2">
                                      {preset.notes.replace(/[*`#]/g, '')}
                                    </dd>
                                  </>
                                )}
                              </dl>
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : preset.id)}
                        aria-expanded={isExpanded}
                        aria-label={`Inspect JSON for ${preset.name}`}
                        className="inline-flex items-center gap-0.5 text-[11px] font-mono text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white whitespace-nowrap shrink-0 pt-0.5"
                      >
                        {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        <span>JSON</span>
                      </button>
                    </div>
                  )}

                  {/* Rendered Rich-Text Notes */}
                  {notesEditingId !== preset.id && preset.notes && (
                    <div className="rounded-lg border border-slate-200/80 dark:border-[#232730] bg-slate-50/70 dark:bg-[#14171D] px-3 py-2">
                      <RichTextNotes content={preset.notes} compact />
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        onRestorePreset(preset);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        notesEditingId === preset.id ? cancelNotesEdit() : startNotesEdit(preset)
                      }
                      aria-expanded={notesEditingId === preset.id}
                      aria-label={`Edit notes for preset '${preset.name}'`}
                      className={`inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        notesEditingId === preset.id
                          ? 'border-[#D9480F]/60 bg-[#D9480F]/10 text-[#C2410C] dark:text-[#FB923C]'
                          : 'border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                      }`}
                    >
                      <FileText className="w-3 h-3" />
                      <span>{preset.notes ? 'Notes' : 'Add Note'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startRename(preset)}
                      aria-label={`Rename preset '${preset.name}'`}
                      className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Rename</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyJson(preset)}
                      className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                    >
                      {isCopied ? (
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerJsonDownload(
                          `${slugifyPresetName(preset.name)}.runekit.json`,
                          serializePresetJson(preset)
                        )
                      }
                      aria-label={`Download JSON for '${preset.name}'`}
                      className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3 h-3" />
                      <span>.json</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(preset)}
                      aria-label={`Delete preset '${preset.name}'`}
                      className="ml-auto inline-flex items-center gap-1 h-7 px-2 text-xs font-medium rounded-md text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>

                  {/* Inline Rich-Text Notes Editor */}
                  {notesEditingId === preset.id && (
                    <form
                      onSubmit={(e) => submitNotes(e, preset)}
                      className="rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50/70 dark:bg-[#14171D] overflow-hidden"
                    >
                      {/* Formatting Toolbar */}
                      <div className="px-2.5 py-1.5 border-b border-slate-200 dark:border-[#232730] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5">
                          {([
                            { kind: 'bold', label: 'Bold', Icon: Bold },
                            { kind: 'italic', label: 'Italic', Icon: Italic },
                            { kind: 'code', label: 'Inline code', Icon: Code2 },
                            { kind: 'list', label: 'Bullet list', Icon: List },
                            { kind: 'link', label: 'Insert link', Icon: Link2 },
                          ] as const).map(({ kind, label, Icon }) => (
                            <button
                              key={kind}
                              type="button"
                              onClick={() => applyNotesFormat(kind)}
                              title={label}
                              aria-label={label}
                              className="w-6 h-6 inline-flex items-center justify-center rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-1 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setNotesPreviewMode(false)}
                            className={`px-2 py-0.5 rounded font-medium ${
                              !notesPreviewMode
                                ? 'bg-white dark:bg-[#1F242E] text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            Write
                          </button>
                          <button
                            type="button"
                            onClick={() => setNotesPreviewMode(true)}
                            className={`px-2 py-0.5 rounded font-medium ${
                              notesPreviewMode
                                ? 'bg-white dark:bg-[#1F242E] text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            Preview
                          </button>
                        </div>
                      </div>

                      {notesPreviewMode ? (
                        <div className="min-h-[84px] px-3 py-2.5 bg-white dark:bg-[#171A21]">
                          {notesDraft.trim() ? (
                            <RichTextNotes content={notesDraft} />
                          ) : (
                            <p className="text-xs italic text-slate-400 dark:text-slate-500">
                              Nothing to preview yet.
                            </p>
                          )}
                        </div>
                      ) : (
                        <textarea
                          ref={notesTextareaRef}
                          value={notesDraft}
                          onChange={(e) => {
                            setNotesDraft(e.target.value);
                            if (notesError) setNotesError(null);
                          }}
                          rows={3}
                          maxLength={MAX_PRESET_NOTES_LENGTH}
                          aria-label={`Rich-text notes for ${preset.name}`}
                          placeholder="Add notes using **bold**, *italic*, `code`, - bullet lists, or [links](https://...)"
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#171A21] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none resize-y min-h-[84px]"
                        />
                      )}

                      <div className="px-2.5 py-2 border-t border-slate-200 dark:border-[#232730] flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {notesError ? (
                            <span role="alert" className="font-sans font-medium text-red-600 dark:text-red-400">
                              {notesError}
                            </span>
                          ) : (
                            `${notesDraft.length}/${MAX_PRESET_NOTES_LENGTH}`
                          )}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={cancelNotesEdit}
                            className="h-7 px-2.5 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2B303C] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="h-7 px-3 text-xs font-semibold rounded-md bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors"
                          >
                            Save Notes
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {/* Expandable Raw JSON Inspection */}
                  {isExpanded && (
                    <pre className="p-3 rounded-lg border border-slate-200 dark:border-[#232730] bg-slate-50 dark:bg-[#0D0F13] text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto max-h-56 leading-relaxed">
                      <code>{serializePresetJson(preset)}</code>
                    </pre>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
