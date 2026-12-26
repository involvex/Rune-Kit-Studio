import { getComponentById } from '../data/components';
import { KitPreset, PlatformTarget } from '../types/rune';
import { sanitizeCrateName } from './rustGenerator';

export const EXPORT_PRESETS_STORAGE_KEY = 'runekit-export-presets';

export interface ExportPreset {
  id: string;
  schemaVersion: 1;
  name: string;
  createdAt: string;
  projectName: string;
  version: string;
  kit: KitPreset;
  targets: PlatformTarget[];
  componentIds: string[];
  includeGalleryExample: boolean;
  notes?: string;
}

export interface CreatePresetInput {
  name: string;
  projectName: string;
  version: string;
  kit: KitPreset;
  targets: PlatformTarget[];
  componentIds: string[];
  includeGalleryExample: boolean;
  notes?: string;
}

export const MAX_PRESET_NOTES_LENGTH = 2000;

export type PresetResult<T> = { ok: true; value: T } | { ok: false; error: string };

const VALID_KITS = new Set<KitPreset>(['neutral', 'opencode', 'palette']);
const VALID_TARGETS = new Set<PlatformTarget>(['desktop', 'android', 'web']);

export function slugifyPresetName(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'export-preset';
}

export function createExportPreset(input: CreatePresetInput): PresetResult<ExportPreset> {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return { ok: false, error: 'Enter a preset name before saving.' };
  }
  if (trimmedName.length > 64) {
    return { ok: false, error: 'Preset name must be 64 characters or fewer.' };
  }

  const validTargets = Array.from(new Set(input.targets.filter((t) => VALID_TARGETS.has(t))));
  if (validTargets.length === 0) {
    return { ok: false, error: 'Select at least one target platform before saving.' };
  }

  const validComponents = Array.from(
    new Set(input.componentIds.filter((id) => Boolean(getComponentById(id))))
  );

  const safeKit: KitPreset = VALID_KITS.has(input.kit) ? input.kit : 'opencode';

  const id = `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const trimmedNotes = typeof input.notes === 'string' ? input.notes.trim().slice(0, MAX_PRESET_NOTES_LENGTH) : '';

  const preset: ExportPreset = {
    id,
    schemaVersion: 1,
    name: trimmedName,
    createdAt: new Date().toISOString(),
    projectName: sanitizeCrateName(input.projectName),
    version: input.version.trim() || '0.1.0',
    kit: safeKit,
    targets: validTargets,
    componentIds: validComponents,
    includeGalleryExample: Boolean(input.includeGalleryExample),
    ...(trimmedNotes ? { notes: trimmedNotes } : {}),
  };

  return { ok: true, value: preset };
}

export function serializePresetJson(preset: ExportPreset): string {
  return JSON.stringify(preset, null, 2) + '\n';
}

export function serializePresetLibraryJson(presets: ExportPreset[]): string {
  return JSON.stringify({ schemaVersion: 1, presets }, null, 2) + '\n';
}

function validateSinglePresetObject(raw: unknown): PresetResult<ExportPreset> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Preset entry must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.name !== 'string' || !obj.name.trim()) {
    return { ok: false, error: 'Preset JSON is missing a valid "name" field.' };
  }
  if (typeof obj.kit !== 'string' || !VALID_KITS.has(obj.kit as KitPreset)) {
    return { ok: false, error: `Preset "${obj.name}" has an invalid kit (expected neutral, opencode, or palette).` };
  }
  if (!Array.isArray(obj.targets)) {
    return { ok: false, error: `Preset "${obj.name}" must include a "targets" array.` };
  }
  const targets = Array.from(
    new Set(obj.targets.filter((t): t is PlatformTarget => typeof t === 'string' && VALID_TARGETS.has(t as PlatformTarget)))
  );
  if (targets.length === 0) {
    return { ok: false, error: `Preset "${obj.name}" must include at least one valid target (desktop, android, web).` };
  }
  if (!Array.isArray(obj.componentIds)) {
    return { ok: false, error: `Preset "${obj.name}" must include a "componentIds" array.` };
  }
  const componentIds = Array.from(
    new Set(obj.componentIds.filter((id): id is string => typeof id === 'string' && Boolean(getComponentById(id))))
  );

  const importedNotes =
    typeof obj.notes === 'string' ? obj.notes.trim().slice(0, MAX_PRESET_NOTES_LENGTH) : '';

  const preset: ExportPreset = {
    id:
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    schemaVersion: 1,
    name: obj.name.trim().slice(0, 64),
    createdAt:
      typeof obj.createdAt === 'string' && obj.createdAt.trim()
        ? obj.createdAt.trim()
        : new Date().toISOString(),
    projectName: sanitizeCrateName(typeof obj.projectName === 'string' ? obj.projectName : 'my-rune-app'),
    version: typeof obj.version === 'string' && obj.version.trim() ? obj.version.trim() : '0.1.0',
    kit: obj.kit as KitPreset,
    targets,
    componentIds,
    includeGalleryExample: Boolean(obj.includeGalleryExample ?? true),
    ...(importedNotes ? { notes: importedNotes } : {}),
  };

  return { ok: true, value: preset };
}

export function parsePresetJson(rawText: string): PresetResult<ExportPreset[]> {
  if (!rawText.trim()) {
    return { ok: false, error: 'Preset JSON file is empty.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Check commas, quotes, and brackets.' };
  }

  let items: unknown[];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as Record<string, unknown>).presets)
  ) {
    items = (parsed as Record<string, unknown>).presets as unknown[];
  } else {
    items = [parsed];
  }

  if (items.length === 0) {
    return { ok: false, error: 'JSON file contains no presets to import.' };
  }

  const results: ExportPreset[] = [];
  for (const item of items) {
    const validated = validateSinglePresetObject(item);
    if (!validated.ok) return validated;
    results.push(validated.value);
  }

  return { ok: true, value: results };
}

export function renameExportPreset(
  presets: ExportPreset[],
  id: string,
  nextName: string
): PresetResult<ExportPreset[]> {
  const trimmed = nextName.trim();
  if (!trimmed) {
    return { ok: false, error: 'Preset name cannot be empty.' };
  }
  if (trimmed.length > 64) {
    return { ok: false, error: 'Preset name must be 64 characters or fewer.' };
  }
  const index = presets.findIndex((p) => p.id === id);
  if (index === -1) {
    return { ok: false, error: 'Preset could not be found.' };
  }
  const updated = presets.map((p) => (p.id === id ? { ...p, name: trimmed } : p));
  return { ok: true, value: updated };
}

export function updatePresetNotes(
  presets: ExportPreset[],
  id: string,
  rawNotes: string
): PresetResult<ExportPreset[]> {
  const trimmed = rawNotes.trim();
  if (trimmed.length > MAX_PRESET_NOTES_LENGTH) {
    return {
      ok: false,
      error: `Notes must be ${MAX_PRESET_NOTES_LENGTH} characters or fewer.`,
    };
  }
  const exists = presets.some((p) => p.id === id);
  if (!exists) {
    return { ok: false, error: 'Preset could not be found.' };
  }
  const updated = presets.map((p) => {
    if (p.id !== id) return p;
    if (!trimmed) {
      const { notes: _omitted, ...rest } = p;
      return rest;
    }
    return { ...p, notes: trimmed };
  });
  return { ok: true, value: updated };
}

export function mergeImportedPresets(
  existing: ExportPreset[],
  imported: ExportPreset[]
): ExportPreset[] {
  const incomingIds = new Set(imported.map((p) => p.id));
  return [...imported, ...existing.filter((p) => !incomingIds.has(p.id))];
}

export function filterExportPresets(presets: ExportPreset[], query: string): ExportPreset[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return presets;
  return presets.filter((preset) => {
    const haystack = [
      preset.name,
      preset.projectName,
      preset.kit,
      preset.version,
      preset.notes ?? '',
      ...preset.targets,
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export type PresetProjectType = 'multi-platform' | 'single-target';
export type PresetFilterTag =
  | 'all'
  | 'multi-platform'
  | 'single-target'
  | PlatformTarget;
export type PresetSortMode = 'newest' | 'name' | 'components';

export function derivePresetProjectType(
  preset: Pick<ExportPreset, 'targets'>
): PresetProjectType {
  return preset.targets.length >= 2 ? 'multi-platform' : 'single-target';
}

export function formatProjectTypeLabel(preset: Pick<ExportPreset, 'targets'>): string {
  if (preset.targets.length >= 2) return 'Multi-Platform';
  const target = preset.targets[0];
  if (target === 'android') return 'Android App';
  if (target === 'web') return 'Web / Wasm';
  return 'Desktop App';
}

export function countPresetsByTag(presets: ExportPreset[]): Record<PresetFilterTag, number> {
  const counts: Record<PresetFilterTag, number> = {
    all: presets.length,
    'multi-platform': 0,
    'single-target': 0,
    desktop: 0,
    android: 0,
    web: 0,
  };
  for (const preset of presets) {
    const projectType = derivePresetProjectType(preset);
    counts[projectType] += 1;
    if (preset.targets.includes('desktop')) counts.desktop += 1;
    if (preset.targets.includes('android')) counts.android += 1;
    if (preset.targets.includes('web')) counts.web += 1;
  }
  return counts;
}

export function filterAndSortPresets(
  presets: ExportPreset[],
  options: { query?: string; tag?: PresetFilterTag; sort?: PresetSortMode }
): ExportPreset[] {
  const query = options.query ?? '';
  const tag = options.tag ?? 'all';
  const sort = options.sort ?? 'newest';

  let list = filterExportPresets(presets, query);

  if (tag === 'multi-platform' || tag === 'single-target') {
    list = list.filter((preset) => derivePresetProjectType(preset) === tag);
  } else if (tag === 'desktop' || tag === 'android' || tag === 'web') {
    list = list.filter((preset) => preset.targets.includes(tag));
  }

  const copy = [...list];
  if (sort === 'name') {
    copy.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === 'components') {
    copy.sort((a, b) => b.componentIds.length - a.componentIds.length || a.name.localeCompare(b.name));
  } else {
    copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return copy;
}

export function getBatchZipFilename(preset: Pick<ExportPreset, 'name'>, usedNames: Set<string>): string {
  const base = slugifyPresetName(preset.name);
  let candidate = `${base}.zip`;
  let counter = 2;
  while (usedNames.has(candidate)) {
    candidate = `${base}-${counter}.zip`;
    counter += 1;
  }
  usedNames.add(candidate);
  return candidate;
}

export function loadPresetsFromStorage(): ExportPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(EXPORT_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = parsePresetJson(raw);
    return parsed.ok ? parsed.value : [];
  } catch {
    return [];
  }
}

export function savePresetsToStorage(presets: ExportPreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      EXPORT_PRESETS_STORAGE_KEY,
      JSON.stringify({ schemaVersion: 1, presets })
    );
  } catch {
    // ignore storage quota errors
  }
}
