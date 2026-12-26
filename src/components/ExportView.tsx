import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2, FolderCog, FolderOpen, Globe, Monitor, Smartphone, Trash2, X } from 'lucide-react';
import { getComponentById, RUNE_COMPONENTS } from '../data/components';
import { CustomTokenState, KitPreset, PlatformTarget, ThemeMode } from '../types/rune';
import {
  createExportPreset,
  ExportPreset,
  loadPresetsFromStorage,
  mergeImportedPresets,
  parsePresetJson,
  renameExportPreset,
  savePresetsToStorage,
} from '../utils/exportPresets';
import { generateExportBundle, sanitizeCrateName, summarizeArchive } from '../utils/rustGenerator';
import { CargoDependencyBuilder } from './CargoDependencyBuilder';
import { CodeBlock } from './CodeBlock';
import { ExportPresetsPanel } from './ExportPresetsPanel';
import { PresetManagerDrawer } from './PresetManagerDrawer';

interface ExportViewProps {
  componentIds: string[];
  kit: KitPreset;
  theme: ThemeMode;
  tokens: CustomTokenState;
  initialTargets: PlatformTarget[];
  onRemoveComponent: (id: string) => void;
  onAddAllComponents: () => void;
  onClearQueue: () => void;
  onReplaceQueue: (componentIds: string[]) => void;
  onKitChange: (kit: KitPreset) => void;
}

export function ExportView({
  componentIds,
  kit,
  theme,
  tokens,
  initialTargets,
  onRemoveComponent,
  onAddAllComponents,
  onClearQueue,
  onReplaceQueue,
  onKitChange,
}: ExportViewProps) {
  const [projectName, setProjectName] = useState('my-rune-app');
  const [version, setVersion] = useState('0.1.0');
  const [targets, setTargets] = useState<PlatformTarget[]>(
    initialTargets.length > 0 ? initialTargets : ['desktop', 'android', 'web']
  );
  const [includeGalleryExample, setIncludeGalleryExample] = useState(true);
  const [activeFilePath, setActiveFilePath] = useState<string>('Cargo.toml');
  const [downloading, setDownloading] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const [copiedTree, setCopiedTree] = useState(false);
  const [presets, setPresets] = useState<ExportPreset[]>(() => loadPresetsFromStorage());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastDeleted, setLastDeleted] = useState<{ preset: ExportPreset; index: number } | null>(null);
  const [restoreNotice, setRestoreNotice] = useState<string | null>(null);

  useEffect(() => {
    savePresetsToStorage(presets);
  }, [presets]);

  const safeName = sanitizeCrateName(projectName);

  const files = useMemo(
    () =>
      generateExportBundle({
        projectName,
        version,
        kit,
        theme,
        targets,
        componentIds,
        includeGalleryExample,
        customTokens: tokens,
      }),
    [projectName, version, kit, theme, targets, componentIds, includeGalleryExample, tokens]
  );

  const archiveSummary = useMemo(() => summarizeArchive(files), [files]);
  const activeFile = files.find((f) => f.path === activeFilePath) || files[0];

  const toggleTarget = (t: PlatformTarget) => {
    setTargets((prev) => {
      if (prev.includes(t)) {
        if (prev.length === 1) return prev; // Keep at least one target active
        return prev.filter((item) => item !== t);
      }
      return [...prev, t];
    });
  };

  const showRestoreNotice = (message: string) => {
    setRestoreNotice(message);
    window.setTimeout(() => {
      setRestoreNotice((prev) => (prev === message ? null : prev));
    }, 3600);
  };

  const handleLoadPreset = (preset: ExportPreset) => {
    setProjectName(preset.projectName);
    setVersion(preset.version);
    setTargets(preset.targets);
    setIncludeGalleryExample(preset.includeGalleryExample);
    onKitChange(preset.kit);
    onReplaceQueue(preset.componentIds);
    showRestoreNotice(
      `Restored "${preset.name}" (${preset.componentIds.length} component${preset.componentIds.length === 1 ? '' : 's'}, ${preset.kit}).`
    );
  };

  const handleSavePreset = (name: string): { ok: true; preset: ExportPreset } | { ok: false; error: string } => {
    const result = createExportPreset({
      name,
      projectName,
      version,
      kit,
      targets,
      componentIds,
      includeGalleryExample,
    });
    if (!result.ok) return result;
    setPresets((prev) => [result.value, ...prev]);
    return { ok: true, preset: result.value };
  };

  const handleRenamePreset = (
    id: string,
    nextName: string
  ): { ok: true } | { ok: false; error: string } => {
    const result = renameExportPreset(presets, id, nextName);
    if (!result.ok) return result;
    setPresets(result.value);
    return { ok: true };
  };

  const handleDeletePreset = (preset: ExportPreset) => {
    setPresets((prev) => {
      const idx = prev.findIndex((item) => item.id === preset.id);
      if (idx !== -1) {
        setLastDeleted({ preset, index: idx });
      }
      return prev.filter((item) => item.id !== preset.id);
    });
  };

  const handleUndoDelete = () => {
    if (!lastDeleted) return;
    setPresets((prev) => {
      if (prev.some((p) => p.id === lastDeleted.preset.id)) return prev;
      const next = [...prev];
      next.splice(Math.min(lastDeleted.index, next.length), 0, lastDeleted.preset);
      return next;
    });
    setLastDeleted(null);
  };

  const handleImportFile = async (
    file: File
  ): Promise<{ ok: true; message: string } | { ok: false; error: string }> => {
    let text: string;
    try {
      text = await file.text();
    } catch {
      return { ok: false, error: 'Could not read the selected JSON file.' };
    }

    const parsed = parsePresetJson(text);
    if (!parsed.ok) return parsed;

    setPresets((prev) => mergeImportedPresets(prev, parsed.value));
    const primary = parsed.value[0];
    handleLoadPreset(primary);

    const count = parsed.value.length;
    const message =
      count === 1
        ? `Imported and restored "${primary.name}" (${primary.componentIds.length} component${primary.componentIds.length === 1 ? '' : 's'}).`
        : `Imported ${count} presets and restored "${primary.name}".`;
    showRestoreNotice(message);
    return { ok: true, message };
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      const zip = new JSZip();
      const root = zip.folder(safeName) || zip;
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
      a.download = `${safeName}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      setExportDone(true);
      window.setTimeout(() => setExportDone(false), 2600);
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyTree = async () => {
    const tree = [`${safeName}/`, ...files.map((f) => `  ${f.path}`)].join('\n');
    try {
      await navigator.clipboard.writeText(tree);
    } catch {
      const area = document.createElement('textarea');
      area.value = tree;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopiedTree(true);
    window.setTimeout(() => setCopiedTree(false), 1800);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#232730]">
        <div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Scaffold matching anomalyco/rune structure
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Export Rust Project
          </h1>
          <p className="mt-2 text-[15px] text-slate-600 dark:text-slate-400 max-w-2xl">
            Generate a complete crate with <code className="font-mono text-slate-800 dark:text-slate-200">Cargo.toml</code>, <code className="font-mono text-slate-800 dark:text-slate-200">theme.rs</code>, component modules, and platform entry points ready to compile.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
          <div className="flex items-center gap-2 flex-wrap sm:justify-end">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#111318] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <FolderCog className="w-4 h-4" />
              <span>Manage Presets</span>
              {presets.length > 0 && (
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  ({presets.length})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={downloading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {exportDone ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              <span>
                {downloading
                  ? 'Packaging archive...'
                  : exportDone
                    ? `Packaged ${archiveSummary.fileCount} files`
                    : `Download ${safeName}.zip`}
              </span>
            </button>
          </div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {restoreNotice ? (
              <span className="font-sans text-emerald-600 dark:text-emerald-400 font-medium">
                {restoreNotice}
              </span>
            ) : (
              `${archiveSummary.fileCount} files · ${archiveSummary.formattedSize} · ${archiveSummary.platformTemplateCount} platform templates`
            )}
          </span>
        </div>
      </div>

      {/* Config Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-5 space-y-4">
          <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Crate Details
          </h2>
          <div className="space-y-1.5">
            <label htmlFor="export-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Project Name
            </label>
            <input
              id="export-name"
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="my-rune-app"
              className="w-full h-9 px-3 font-mono text-[13px] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-900 dark:text-slate-100 outline-none focus:border-[#D9480F]"
            />
            <span className="block text-[11px] font-mono text-slate-400">
              Package: {safeName}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="export-version" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Version
              </label>
              <input
                id="export-version"
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full h-9 px-3 font-mono text-[13px] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-900 dark:text-slate-100 outline-none focus:border-[#D9480F]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="export-kit" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Kit Preset
              </label>
              <select
                id="export-kit"
                value={kit}
                onChange={(e) => onKitChange(e.target.value as KitPreset)}
                className="w-full h-9 px-2.5 text-[13px] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-900 dark:text-slate-100 outline-none focus:border-[#D9480F]"
              >
                <option value="neutral">neutral</option>
                <option value="opencode">opencode</option>
                <option value="palette">palette</option>
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-5 space-y-4">
          <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Target Platforms
          </h2>
          <div className="space-y-2.5">
            {([
              { id: 'desktop', label: 'Desktop (macOS / Win / Linux)', sub: 'src/main.rs · rune::run', Icon: Monitor },
              { id: 'android', label: 'Android (NDK / Vulkan)', sub: 'android_main · cdylib', Icon: Smartphone },
              { id: 'web', label: 'Web (Wasm / WebGPU)', sub: 'wasm_bindgen · index.html', Icon: Globe },
            ] as const).map(({ id, label, sub, Icon }) => {
              const checked = targets.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleTarget(id)}
                  className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-lg border text-left transition-colors ${
                    checked
                      ? 'border-[#D9480F]/50 bg-[#D9480F]/5 dark:bg-[#FB923C]/10'
                      : 'border-slate-200 dark:border-[#232730] hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${checked ? 'text-[#C2410C] dark:text-[#FB923C]' : 'text-slate-400'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{label}</div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">{sub}</div>
                    </div>
                  </div>
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                      checked ? 'bg-[#D9480F] text-white' : 'border border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>

          <label className="flex items-center justify-between pt-1 cursor-pointer">
            <span className="text-xs text-slate-600 dark:text-slate-400">Include examples/gallery.rs</span>
            <input
              type="checkbox"
              checked={includeGalleryExample}
              onChange={(e) => setIncludeGalleryExample(e.target.checked)}
              className="accent-[#D9480F] w-4 h-4"
            />
          </label>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              Queued Components ({componentIds.length})
            </h2>
            <div className="flex items-center gap-2 text-xs">
              {componentIds.length < RUNE_COMPONENTS.length && (
                <button
                  type="button"
                  onClick={onAddAllComponents}
                  className="text-[#C2410C] dark:text-[#FB923C] hover:underline font-medium"
                >
                  Add all
                </button>
              )}
              {componentIds.length > 0 && (
                <button
                  type="button"
                  onClick={onClearQueue}
                  aria-label="Clear queued components"
                  className="text-slate-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {componentIds.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center py-6 text-xs text-slate-500 dark:text-slate-400">
              No components queued yet. Add any component from the gallery or click Add all.
            </div>
          ) : (
            <div className="flex-1 max-h-[180px] overflow-y-auto space-y-1.5 pr-1">
              {componentIds.map((id) => {
                const doc = getComponentById(id);
                if (!doc) return null;
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-slate-50 dark:bg-[#171A21] text-xs"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200">{doc.name}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveComponent(id)}
                      aria-label={`Remove ${doc.name}`}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Saved JSON Presets */}
      <ExportPresetsPanel
        currentConfig={{
          projectName,
          version,
          kit,
          targets,
          componentIds,
          includeGalleryExample,
        }}
        presets={presets}
        onSavePreset={handleSavePreset}
        onLoadPreset={handleLoadPreset}
        onDeletePreset={handleDeletePreset}
        onImportFile={handleImportFile}
        onOpenDrawer={() => setDrawerOpen(true)}
      />

      {/* Cargo.toml Dependency Builder */}
      <CargoDependencyBuilder
        componentIds={componentIds}
        targets={targets}
        onToggleTarget={toggleTarget}
      />

      {/* Generated File Tree + Live Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-5 items-start">
        <div className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-[#232730] bg-slate-50/80 dark:bg-[#14171D] flex items-center justify-between gap-2 text-xs font-mono text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2 min-w-0">
              <FolderOpen className="w-3.5 h-3.5 text-[#D9480F] dark:text-[#FB923C] shrink-0" />
              <span className="truncate">{safeName}/</span>
            </div>
            <button
              type="button"
              onClick={handleCopyTree}
              aria-label="Copy archive file tree"
              title="Copy file tree"
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors shrink-0"
            >
              {copiedTree ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedTree ? 'Copied' : archiveSummary.fileCount}</span>
            </button>
          </div>
          <div className="p-2 space-y-0.5 max-h-[460px] overflow-y-auto">
            {files.map((file) => {
              const active = activeFile.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setActiveFilePath(file.path)}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md font-mono text-xs text-left transition-colors ${
                    active
                      ? 'bg-[#D9480F]/10 dark:bg-[#FB923C]/15 text-[#C2410C] dark:text-[#FDBA74] font-medium'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 min-w-0">
          {activeFile && (
            <>
              <p className="text-xs text-slate-500 dark:text-slate-400">{activeFile.description}</p>
              <CodeBlock
                code={activeFile.content}
                language={activeFile.language}
                title={activeFile.path}
                fileName={activeFile.path.split('/').pop()}
              />
            </>
          )}
        </div>
      </div>

      <PresetManagerDrawer
        open={drawerOpen}
        presets={presets}
        onClose={() => setDrawerOpen(false)}
        onRestorePreset={handleLoadPreset}
        onRenamePreset={handleRenamePreset}
        onDeletePreset={handleDeletePreset}
        onUndoDelete={handleUndoDelete}
        canUndoDelete={Boolean(lastDeleted)}
        onImportFile={handleImportFile}
      />
    </div>
  );
}
