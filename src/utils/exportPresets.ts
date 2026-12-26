import { getComponentById } from "../data/components";
import { KitPreset, PlatformTarget } from "../types/rune";
import { sanitizeCrateName } from "./rustGenerator";

export const EXPORT_PRESETS_STORAGE_KEY = "runekit-export-presets";

export type PresetTagColor =
  "orange" | "blue" | "emerald" | "amber" | "violet" | "rose" | "slate";

export interface PresetTag {
  label: string;
  color: PresetTagColor;
}

export const PRESET_TAG_COLORS: {
  id: PresetTagColor;
  label: string;
  dotClass: string;
  badgeClass: string;
}[] = [
  {
    id: "orange",
    label: "Orange",
    dotClass: "bg-[#D9480F] dark:bg-[#FB923C]",
    badgeClass:
      "border-[#D9480F]/25 bg-[#D9480F]/8 text-[#B43B0B] dark:border-[#FB923C]/30 dark:bg-[#FB923C]/12 dark:text-[#FDBA74]",
  },
  {
    id: "blue",
    label: "Blue",
    dotClass: "bg-blue-600 dark:bg-blue-400",
    badgeClass:
      "border-blue-600/25 bg-blue-500/8 text-blue-700 dark:border-blue-400/30 dark:bg-blue-400/12 dark:text-blue-300",
  },
  {
    id: "emerald",
    label: "Emerald",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
    badgeClass:
      "border-emerald-600/25 bg-emerald-500/8 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/12 dark:text-emerald-300",
  },
  {
    id: "amber",
    label: "Amber",
    dotClass: "bg-amber-500 dark:bg-amber-400",
    badgeClass:
      "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/12 dark:text-amber-300",
  },
  {
    id: "violet",
    label: "Violet",
    dotClass: "bg-violet-600 dark:bg-violet-400",
    badgeClass:
      "border-violet-600/25 bg-violet-500/8 text-violet-700 dark:border-violet-400/30 dark:bg-violet-400/12 dark:text-violet-300",
  },
  {
    id: "rose",
    label: "Rose",
    dotClass: "bg-rose-600 dark:bg-rose-400",
    badgeClass:
      "border-rose-600/25 bg-rose-500/8 text-rose-700 dark:border-rose-400/30 dark:bg-rose-400/12 dark:text-rose-300",
  },
  {
    id: "slate",
    label: "Slate",
    dotClass: "bg-slate-500 dark:bg-slate-400",
    badgeClass:
      "border-slate-300 bg-slate-100 text-slate-700 dark:border-[#2B303C] dark:bg-white/5 dark:text-slate-300",
  },
];

export const MAX_PRESET_TAGS = 8;
export const MAX_PRESET_TAG_LENGTH = 28;
export const MAX_PRESET_NOTES_LENGTH = 2000;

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
  tags?: PresetTag[];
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
  tags?: PresetTag[];
}

export type PresetResult<T> =
  { ok: true; value: T } | { ok: false; error: string };

const VALID_KITS = new Set<KitPreset>(["neutral", "opencode", "palette"]);
const VALID_TARGETS = new Set<PlatformTarget>(["desktop", "android", "web"]);
const VALID_TAG_COLORS = new Set<PresetTagColor>([
  "orange",
  "blue",
  "emerald",
  "amber",
  "violet",
  "rose",
  "slate",
]);

export function getTagColorStyle(color: PresetTagColor) {
  return (
    PRESET_TAG_COLORS.find((item) => item.id === color) ?? PRESET_TAG_COLORS[6]
  );
}

export function sanitizePresetTags(raw: unknown): PresetTag[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: PresetTag[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    if (typeof obj.label !== "string") continue;
    const label = obj.label.trim().slice(0, MAX_PRESET_TAG_LENGTH);
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const color: PresetTagColor =
      typeof obj.color === "string" &&
      VALID_TAG_COLORS.has(obj.color as PresetTagColor)
        ? (obj.color as PresetTagColor)
        : "slate";
    result.push({ label, color });
    if (result.length >= MAX_PRESET_TAGS) break;
  }
  return result;
}

export function slugifyPresetName(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "export-preset";
}

export function createExportPreset(
  input: CreatePresetInput,
): PresetResult<ExportPreset> {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return { ok: false, error: "Enter a preset name before saving." };
  }
  if (trimmedName.length > 64) {
    return { ok: false, error: "Preset name must be 64 characters or fewer." };
  }

  const validTargets = Array.from(
    new Set(input.targets.filter((t) => VALID_TARGETS.has(t))),
  );
  if (validTargets.length === 0) {
    return {
      ok: false,
      error: "Select at least one target platform before saving.",
    };
  }

  const validComponents = Array.from(
    new Set(input.componentIds.filter((id) => Boolean(getComponentById(id)))),
  );

  const safeKit: KitPreset = VALID_KITS.has(input.kit) ? input.kit : "opencode";

  const id = `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const trimmedNotes =
    typeof input.notes === "string"
      ? input.notes.trim().slice(0, MAX_PRESET_NOTES_LENGTH)
      : "";
  const safeTags = sanitizePresetTags(input.tags);

  const preset: ExportPreset = {
    id,
    schemaVersion: 1,
    name: trimmedName,
    createdAt: new Date().toISOString(),
    projectName: sanitizeCrateName(input.projectName),
    version: input.version.trim() || "0.1.0",
    kit: safeKit,
    targets: validTargets,
    componentIds: validComponents,
    includeGalleryExample: Boolean(input.includeGalleryExample),
    ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    ...(safeTags.length > 0 ? { tags: safeTags } : {}),
  };

  return { ok: true, value: preset };
}

export function serializePresetJson(preset: ExportPreset): string {
  return JSON.stringify(preset, null, 2) + "\n";
}

export function serializePresetLibraryJson(presets: ExportPreset[]): string {
  return JSON.stringify({ schemaVersion: 1, presets }, null, 2) + "\n";
}

function validateSinglePresetObject(raw: unknown): PresetResult<ExportPreset> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Preset entry must be a JSON object." };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.name !== "string" || !obj.name.trim()) {
    return { ok: false, error: 'Preset JSON is missing a valid "name" field.' };
  }
  if (typeof obj.kit !== "string" || !VALID_KITS.has(obj.kit as KitPreset)) {
    return {
      ok: false,
      error: `Preset "${obj.name}" has an invalid kit (expected neutral, opencode, or palette).`,
    };
  }
  if (!Array.isArray(obj.targets)) {
    return {
      ok: false,
      error: `Preset "${obj.name}" must include a "targets" array.`,
    };
  }
  const targets = Array.from(
    new Set(
      obj.targets.filter(
        (t): t is PlatformTarget =>
          typeof t === "string" && VALID_TARGETS.has(t as PlatformTarget),
      ),
    ),
  );
  if (targets.length === 0) {
    return {
      ok: false,
      error: `Preset "${obj.name}" must include at least one valid target (desktop, android, web).`,
    };
  }
  if (!Array.isArray(obj.componentIds)) {
    return {
      ok: false,
      error: `Preset "${obj.name}" must include a "componentIds" array.`,
    };
  }
  const componentIds = Array.from(
    new Set(
      obj.componentIds.filter(
        (id): id is string =>
          typeof id === "string" && Boolean(getComponentById(id)),
      ),
    ),
  );

  const importedNotes =
    typeof obj.notes === "string"
      ? obj.notes.trim().slice(0, MAX_PRESET_NOTES_LENGTH)
      : "";
  const importedTags = sanitizePresetTags(obj.tags);

  const preset: ExportPreset = {
    id:
      typeof obj.id === "string" && obj.id.trim()
        ? obj.id.trim()
        : `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    schemaVersion: 1,
    name: obj.name.trim().slice(0, 64),
    createdAt:
      typeof obj.createdAt === "string" && obj.createdAt.trim()
        ? obj.createdAt.trim()
        : new Date().toISOString(),
    projectName: sanitizeCrateName(
      typeof obj.projectName === "string" ? obj.projectName : "my-rune-app",
    ),
    version:
      typeof obj.version === "string" && obj.version.trim()
        ? obj.version.trim()
        : "0.1.0",
    kit: obj.kit as KitPreset,
    targets,
    componentIds,
    includeGalleryExample: Boolean(obj.includeGalleryExample ?? true),
    ...(importedNotes ? { notes: importedNotes } : {}),
    ...(importedTags.length > 0 ? { tags: importedTags } : {}),
  };

  return { ok: true, value: preset };
}

export function parsePresetJson(rawText: string): PresetResult<ExportPreset[]> {
  if (!rawText.trim()) {
    return { ok: false, error: "Preset JSON file is empty." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: "Invalid JSON syntax. Check commas, quotes, and brackets.",
    };
  }

  let items: unknown[];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (
    parsed &&
    typeof parsed === "object" &&
    Array.isArray((parsed as Record<string, unknown>).presets)
  ) {
    items = (parsed as Record<string, unknown>).presets as unknown[];
  } else {
    items = [parsed];
  }

  if (items.length === 0) {
    return { ok: false, error: "JSON file contains no presets to import." };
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
  nextName: string,
): PresetResult<ExportPreset[]> {
  const trimmed = nextName.trim();
  if (!trimmed) {
    return { ok: false, error: "Preset name cannot be empty." };
  }
  if (trimmed.length > 64) {
    return { ok: false, error: "Preset name must be 64 characters or fewer." };
  }
  const index = presets.findIndex((p) => p.id === id);
  if (index === -1) {
    return { ok: false, error: "Preset could not be found." };
  }
  const updated = presets.map((p) =>
    p.id === id ? { ...p, name: trimmed } : p,
  );
  return { ok: true, value: updated };
}

export function updatePresetNotes(
  presets: ExportPreset[],
  id: string,
  rawNotes: string,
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
    return { ok: false, error: "Preset could not be found." };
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

export function addTagToPreset(
  presets: ExportPreset[],
  id: string,
  rawLabel: string,
  color: PresetTagColor,
): PresetResult<ExportPreset[]> {
  const label = rawLabel.trim();
  if (!label) {
    return { ok: false, error: "Enter a tag label before adding." };
  }
  if (label.length > MAX_PRESET_TAG_LENGTH) {
    return {
      ok: false,
      error: `Tag label must be ${MAX_PRESET_TAG_LENGTH} characters or fewer.`,
    };
  }
  const target = presets.find((p) => p.id === id);
  if (!target) {
    return { ok: false, error: "Preset could not be found." };
  }
  const existingTags = target.tags ?? [];
  if (existingTags.length >= MAX_PRESET_TAGS) {
    return {
      ok: false,
      error: `Maximum of ${MAX_PRESET_TAGS} tags per preset.`,
    };
  }
  if (existingTags.some((t) => t.label.toLowerCase() === label.toLowerCase())) {
    return { ok: false, error: `Tag "${label}" is already attached.` };
  }
  const safeColor: PresetTagColor = VALID_TAG_COLORS.has(color)
    ? color
    : "slate";
  const updated = presets.map((p) =>
    p.id === id
      ? { ...p, tags: [...existingTags, { label, color: safeColor }] }
      : p,
  );
  return { ok: true, value: updated };
}

export function removeTagFromPreset(
  presets: ExportPreset[],
  id: string,
  label: string,
): PresetResult<ExportPreset[]> {
  const target = presets.find((p) => p.id === id);
  if (!target) {
    return { ok: false, error: "Preset could not be found." };
  }
  const nextTags = (target.tags ?? []).filter(
    (t) => t.label.toLowerCase() !== label.trim().toLowerCase(),
  );
  const updated = presets.map((p) => {
    if (p.id !== id) return p;
    if (nextTags.length === 0) {
      const { tags: _omitted, ...rest } = p;
      return rest;
    }
    return { ...p, tags: nextTags };
  });
  return { ok: true, value: updated };
}

export function collectUniquePresetTags(
  presets: ExportPreset[],
): Array<{ label: string; color: PresetTagColor; count: number }> {
  const map = new Map<
    string,
    { label: string; color: PresetTagColor; count: number }
  >();
  for (const preset of presets) {
    for (const tag of preset.tags ?? []) {
      const key = tag.label.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { label: tag.label, color: tag.color, count: 1 });
      }
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label),
  );
}

export function mergeImportedPresets(
  existing: ExportPreset[],
  imported: ExportPreset[],
): ExportPreset[] {
  const incomingIds = new Set(imported.map((p) => p.id));
  return [...imported, ...existing.filter((p) => !incomingIds.has(p.id))];
}

const PLATFORM_SEARCH_ALIASES: Record<PlatformTarget, string> = {
  desktop: "desktop macos win windows linux",
  android: "android ndk vulkan mobile",
  web: "web wasm webgpu browser",
};

export function filterExportPresets(
  presets: ExportPreset[],
  query: string,
): ExportPreset[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return presets;
  return presets.filter((preset) => {
    const haystack = [
      preset.name,
      preset.projectName,
      preset.kit,
      preset.version,
      preset.notes ?? "",
      ...(preset.tags ?? []).map((t) => t.label),
      ...preset.targets.map(
        (target) => PLATFORM_SEARCH_ALIASES[target] ?? target,
      ),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export type PresetProjectType = "multi-platform" | "single-target";
export type PresetFilterTag =
  "all" | "multi-platform" | "single-target" | PlatformTarget;
export type PresetSortMode = "custom" | "newest" | "name" | "components";

export function derivePresetProjectType(
  preset: Pick<ExportPreset, "targets">,
): PresetProjectType {
  return preset.targets.length >= 2 ? "multi-platform" : "single-target";
}

export function formatProjectTypeLabel(
  preset: Pick<ExportPreset, "targets">,
): string {
  if (preset.targets.length >= 2) return "Multi-Platform";
  const target = preset.targets[0];
  if (target === "android") return "Android App";
  if (target === "web") return "Web / Wasm";
  return "Desktop App";
}

export function countPresetsByTag(
  presets: ExportPreset[],
): Record<PresetFilterTag, number> {
  const counts: Record<PresetFilterTag, number> = {
    all: presets.length,
    "multi-platform": 0,
    "single-target": 0,
    desktop: 0,
    android: 0,
    web: 0,
  };
  for (const preset of presets) {
    const projectType = derivePresetProjectType(preset);
    counts[projectType] += 1;
    if (preset.targets.includes("desktop")) counts.desktop += 1;
    if (preset.targets.includes("android")) counts.android += 1;
    if (preset.targets.includes("web")) counts.web += 1;
  }
  return counts;
}

export function filterAndSortPresets(
  presets: ExportPreset[],
  options: {
    query?: string;
    tag?: PresetFilterTag;
    customLabel?: string | null;
    sort?: PresetSortMode;
  },
): ExportPreset[] {
  const query = options.query ?? "";
  const tag = options.tag ?? "all";
  const customLabel = options.customLabel?.trim().toLowerCase() || null;
  const sort = options.sort ?? "newest";

  let list = filterExportPresets(presets, query);

  if (tag === "multi-platform" || tag === "single-target") {
    list = list.filter((preset) => derivePresetProjectType(preset) === tag);
  } else if (tag === "desktop" || tag === "android" || tag === "web") {
    list = list.filter((preset) => preset.targets.includes(tag));
  }

  if (customLabel) {
    list = list.filter((preset) =>
      (preset.tags ?? []).some((t) => t.label.toLowerCase() === customLabel),
    );
  }

  const copy = [...list];
  if (sort === "custom") {
    return copy;
  } else if (sort === "name") {
    copy.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === "components") {
    copy.sort(
      (a, b) =>
        b.componentIds.length - a.componentIds.length ||
        a.name.localeCompare(b.name),
    );
  } else {
    copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return copy;
}

export function reorderExportPresets(
  presets: ExportPreset[],
  sourceId: string,
  targetId: string,
  position: "before" | "after" = "before",
): ExportPreset[] {
  if (!sourceId || !targetId || sourceId === targetId) return presets;
  const sourceIndex = presets.findIndex((p) => p.id === sourceId);
  const targetIndex = presets.findIndex((p) => p.id === targetId);
  if (sourceIndex === -1 || targetIndex === -1) return presets;

  const next = [...presets];
  const [moved] = next.splice(sourceIndex, 1);
  const adjustedTargetIndex = next.findIndex((p) => p.id === targetId);
  const insertIndex =
    position === "after" ? adjustedTargetIndex + 1 : adjustedTargetIndex;
  next.splice(insertIndex, 0, moved);
  return next;
}

export interface PresetLibraryStats {
  totalPresets: number;
  totalComponentsQueued: number;
  topPlatforms: PlatformTarget[];
  topPlatformCount: number;
}

export function computePresetLibraryStats(
  presets: ExportPreset[],
): PresetLibraryStats {
  const totalPresets = presets.length;
  if (totalPresets === 0) {
    return {
      totalPresets: 0,
      totalComponentsQueued: 0,
      topPlatforms: [],
      topPlatformCount: 0,
    };
  }

  let totalComponentsQueued = 0;
  const targetCounts: Record<PlatformTarget, number> = {
    desktop: 0,
    android: 0,
    web: 0,
  };

  for (const preset of presets) {
    totalComponentsQueued += preset.componentIds.length;
    for (const target of preset.targets) {
      targetCounts[target] += 1;
    }
  }

  const maxCount = Math.max(
    targetCounts.desktop,
    targetCounts.android,
    targetCounts.web,
  );
  const topPlatforms: PlatformTarget[] = (
    ["desktop", "android", "web"] as const
  ).filter((target) => maxCount > 0 && targetCounts[target] === maxCount);

  return {
    totalPresets,
    totalComponentsQueued,
    topPlatforms,
    topPlatformCount: maxCount,
  };
}

export function getBatchZipFilename(
  preset: Pick<ExportPreset, "name">,
  usedNames: Set<string>,
): string {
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
  if (typeof window === "undefined") return [];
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
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      EXPORT_PRESETS_STORAGE_KEY,
      JSON.stringify({ schemaVersion: 1, presets }),
    );
  } catch {
    // ignore storage quota errors
  }
}
