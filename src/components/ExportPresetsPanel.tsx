import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { BookmarkPlus, Check, Copy, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { PlatformTarget } from '../types/rune';
import {
  createExportPreset,
  CreatePresetInput,
  ExportPreset,
  loadPresetsFromStorage,
  parsePresetJson,
  savePresetsToStorage,
  serializePresetJson,
  serializePresetLibraryJson,
  slugifyPresetName,
} from '../utils/exportPresets';

interface ExportPresetsPanelProps {
  currentConfig: Omit<CreatePresetInput, 'name'>;
  onLoadPreset: (preset: ExportPreset) => void;
}

type FeedbackState = { type: 'error' | 'success'; message: string } | null;

const TARGET_BADGE: Record<PlatformTarget, string> = {
  desktop: 'D',
  android: 'A',
  web: 'W',
};

function formatTargetsCompact(targets: PlatformTarget[]): string {
  return targets.map((t) => TARGET_BADGE[t]).join('/');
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

async function copyTextToClipboard(text: string): Promise<void> {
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

export function ExportPresetsPanel({ currentConfig, onLoadPreset }: ExportPresetsPanelProps) {
  const [presets, setPresets] = useState<ExportPreset[]>(() => loadPresetsFromStorage());
  const [presetName, setPresetName] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    savePresetsToStorage(presets);
  }, [presets]);

  const showSuccess = (message: string) => {
    setFeedback({ type: 'success', message });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.type === 'success' && prev.message === message ? null : prev));
    }, 2800);
  };

  const handleSavePreset = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = createExportPreset({
      name: presetName,
      ...currentConfig,
    });
    if (!result.ok) {
      setFeedback({ type: 'error', message: result.error });
      return;
    }
    setPresets((prev) => [result.value, ...prev]);
    setPresetName('');
    showSuccess(`Saved preset "${result.value.name}".`);
  };

  const handleLoad = (preset: ExportPreset) => {
    onLoadPreset(preset);
    setLoadedId(preset.id);
    window.setTimeout(() => {
      setLoadedId((prev) => (prev === preset.id ? null : prev));
    }, 1800);
    showSuccess(`Loaded "${preset.name}" into export builder.`);
  };

  const handleCopyJson = async (preset: ExportPreset) => {
    await copyTextToClipboard(serializePresetJson(preset));
    setCopiedId(preset.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === preset.id ? null : prev));
    }, 1800);
  };

  const handleDownloadPreset = (preset: ExportPreset) => {
    const fileName = `${slugifyPresetName(preset.name)}.runekit.json`;
    triggerJsonDownload(fileName, serializePresetJson(preset));
  };

  const handleExportAll = () => {
    if (presets.length === 0) return;
    triggerJsonDownload('runekit-presets.json', serializePresetLibraryJson(presets));
    showSuccess(`Exported ${presets.length} preset${presets.length === 1 ? '' : 's'} to runekit-presets.json.`);
  };

  const handleDelete = (id: string, name: string) => {
    setPresets((prev) => prev.filter((item) => item.id !== id));
    showSuccess(`Deleted preset "${name}".`);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    let text: string;
    try {
      text = await file.text();
    } catch {
      setFeedback({ type: 'error', message: 'Could not read the selected JSON file.' });
      return;
    }

    const parsed = parsePresetJson(text);
    if (!parsed.ok) {
      setFeedback({ type: 'error', message: parsed.error });
      return;
    }

    setPresets((prev) => {
      const incomingIds = new Set(parsed.value.map((p) => p.id));
      return [...parsed.value, ...prev.filter((p) => !incomingIds.has(p.id))];
    });
    const count = parsed.value.length;
    showSuccess(`Imported ${count} preset${count === 1 ? '' : 's'} from ${file.name}.`);
  };

  return (
    <section
      aria-labelledby="export-presets-title"
      className="rounded-xl border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#111318] overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-[#232730] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h2
              id="export-presets-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-white"
            >
              Saved JSON Presets
            </h2>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              {presets.length} saved
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Save your current crate, kit, platforms, and queued components as reusable <code className="font-mono text-slate-700 dark:text-slate-300">.json</code> presets.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Import preset JSON file"
          />
          <button
            type="button"
            onClick={handleImportClick}
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import .json</span>
          </button>
          {presets.length > 0 && (
            <button
              type="button"
              onClick={handleExportAll}
              className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2B303C] bg-slate-50 dark:bg-[#171A21] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export All</span>
            </button>
          )}
        </div>
      </div>

      {/* Save Form */}
      <form
        onSubmit={handleSavePreset}
        className="px-5 py-3.5 bg-slate-50/70 dark:bg-[#14171D] border-b border-slate-200 dark:border-[#232730] space-y-2.5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
          <div className="flex-1 min-w-0 space-y-1">
            <label
              htmlFor="preset-name-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Preset Name
            </label>
            <input
              id="preset-name-input"
              type="text"
              value={presetName}
              onChange={(e) => {
                setPresetName(e.target.value);
                if (feedback?.type === 'error') setFeedback(null);
              }}
              placeholder="e.g. Mobile Shell Bundle"
              maxLength={64}
              className="w-full h-9 px-3 text-[13px] rounded-lg border border-slate-200 dark:border-[#2B303C] bg-white dark:bg-[#171A21] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-[#D9480F]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold rounded-lg bg-[#D9480F] hover:bg-[#C2410C] text-white transition-colors whitespace-nowrap shrink-0"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Save Preset</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <span className="truncate">
            Snapshot: {currentConfig.projectName || 'my-rune-app'} · {currentConfig.kit} · {formatTargetsCompact(currentConfig.targets)} · {currentConfig.componentIds.length} component{currentConfig.componentIds.length === 1 ? '' : 's'}
          </span>
          {feedback && (
            <span
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`font-sans text-xs font-medium ${
                feedback.type === 'error'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {feedback.message}
            </span>
          )}
        </div>
      </form>

      {/* Presets List */}
      {presets.length === 0 ? (
        <div className="px-5 py-7 text-center text-xs text-slate-500 dark:text-slate-400">
          No saved presets yet. Save your current export configuration or import a <code className="font-mono text-slate-700 dark:text-slate-300">.json</code> preset file to reload bundles with one click.
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-[#232730]">
          {presets.map((preset) => {
            const isCopied = copiedId === preset.id;
            const isLoaded = loadedId === preset.id;
            return (
              <li
                key={preset.id}
                className="px-5 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {preset.name}
                  </div>
                  <div className="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                    {preset.projectName} · {preset.kit} · {formatTargetsCompact(preset.targets)} · {preset.componentIds.length} component{preset.componentIds.length === 1 ? '' : 's'} · v{preset.version}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 flex-wrap sm:flex-nowrap">
                  <button
                    type="button"
                    onClick={() => handleLoad(preset)}
                    className={`inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isLoaded
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 hover:opacity-90'
                    }`}
                  >
                    {isLoaded ? <Check className="w-3 h-3" /> : <RotateCcw className="w-3 h-3" />}
                    <span>{isLoaded ? 'Loaded' : 'Load'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyJson(preset)}
                    className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                  >
                    {isCopied ? (
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{isCopied ? 'Copied' : 'Copy JSON'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPreset(preset)}
                    className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2B303C] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download .json</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(preset.id, preset.name)}
                    aria-label={`Delete preset '${preset.name}'`}
                    title={`Delete preset '${preset.name}'`}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
