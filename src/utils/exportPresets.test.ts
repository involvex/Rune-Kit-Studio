import test from "node:test";
import assert from "node:assert/strict";
import {
  addTagToPreset,
  collectUniquePresetTags,
  computePresetLibraryStats,
  countPresetsByTag,
  createExportPreset,
  derivePresetProjectType,
  filterAndSortPresets,
  filterExportPresets,
  getBatchZipFilename,
  MAX_PRESET_NOTES_LENGTH,
  MAX_PRESET_TAGS,
  mergeImportedPresets,
  parsePresetJson,
  removeTagFromPreset,
  renameExportPreset,
  reorderExportPresets,
  sanitizePresetTags,
  serializePresetJson,
  serializePresetLibraryJson,
  slugifyPresetName,
  updatePresetNotes,
} from "./exportPresets";

test("slugifyPresetName creates safe filenames", () => {
  assert.equal(slugifyPresetName("  Mobile App Bundle! "), "mobile-app-bundle");
  assert.equal(slugifyPresetName("   "), "export-preset");
});

test("createExportPreset validates required name and sanitizes fields", () => {
  const empty = createExportPreset({
    name: "   ",
    projectName: "Demo",
    version: "0.1.0",
    kit: "opencode",
    targets: ["desktop"],
    componentIds: ["button"],
    includeGalleryExample: true,
  });
  assert.equal(empty.ok, false);

  const created = createExportPreset({
    name: "  Android Starter ",
    projectName: "Field Ops!",
    version: "0.2.0",
    kit: "palette",
    targets: ["android", "android", "web"],
    componentIds: ["button", "dialog", "unknown-widget", "button"],
    includeGalleryExample: false,
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.equal(created.value.name, "Android Starter");
    assert.equal(created.value.projectName, "field-ops");
    assert.deepEqual(created.value.targets, ["android", "web"]);
    assert.deepEqual(created.value.componentIds, ["button", "dialog"]);
    assert.equal(created.value.includeGalleryExample, false);
  }
});

test("serializePresetJson and parsePresetJson round-trip single preset and library", () => {
  const created = createExportPreset({
    name: "Desktop Core",
    projectName: "studio-desk",
    version: "1.0.0",
    kit: "neutral",
    targets: ["desktop"],
    componentIds: ["button", "card", "data-table"],
    includeGalleryExample: true,
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const singleJson = serializePresetJson(created.value);
  const parsedSingle = parsePresetJson(singleJson);
  assert.equal(parsedSingle.ok, true);
  if (parsedSingle.ok) {
    assert.equal(parsedSingle.value.length, 1);
    assert.equal(parsedSingle.value[0].name, "Desktop Core");
    assert.deepEqual(parsedSingle.value[0].componentIds, [
      "button",
      "card",
      "data-table",
    ]);
  }

  const libJson = serializePresetLibraryJson([created.value]);
  const parsedLib = parsePresetJson(libJson);
  assert.equal(parsedLib.ok, true);
  if (parsedLib.ok) {
    assert.equal(parsedLib.value.length, 1);
    assert.equal(parsedLib.value[0].kit, "neutral");
  }
});

test("parsePresetJson reports clear errors for invalid syntax and bad fields", () => {
  assert.equal(parsePresetJson("{broken").ok, false);
  assert.equal(parsePresetJson("[]").ok, false);
  assert.equal(
    parsePresetJson(
      JSON.stringify({
        name: "Bad Kit",
        kit: "neon",
        targets: ["web"],
        componentIds: [],
      }),
    ).ok,
    false,
  );
  assert.equal(
    parsePresetJson(
      JSON.stringify({
        name: "No Target",
        kit: "opencode",
        targets: [],
        componentIds: [],
      }),
    ).ok,
    false,
  );
});

test("renameExportPreset validates input and updates matching preset immutably", () => {
  const first = createExportPreset({
    name: "Core Bundle",
    projectName: "core-app",
    version: "0.1.0",
    kit: "opencode",
    targets: ["desktop"],
    componentIds: ["button"],
    includeGalleryExample: true,
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;

  const list = [first.value];
  assert.equal(renameExportPreset(list, first.value.id, "   ").ok, false);
  assert.equal(
    renameExportPreset(list, first.value.id, "a".repeat(65)).ok,
    false,
  );
  assert.equal(renameExportPreset(list, "missing-id", "Valid Name").ok, false);

  const renamed = renameExportPreset(list, first.value.id, "  Renamed Core  ");
  assert.equal(renamed.ok, true);
  if (renamed.ok) {
    assert.equal(renamed.value[0].name, "Renamed Core");
    assert.equal(list[0].name, "Core Bundle");
  }
});

test("mergeImportedPresets replaces matching ids and prepends new presets", () => {
  const p1 = {
    id: "preset-1",
    schemaVersion: 1 as const,
    name: "Old Name",
    createdAt: "2026-01-01T00:00:00.000Z",
    projectName: "app-one",
    version: "0.1.0",
    kit: "neutral" as const,
    targets: ["desktop" as const],
    componentIds: ["button"],
    includeGalleryExample: true,
  };
  const p2 = {
    ...p1,
    id: "preset-2",
    name: "Existing Two",
    projectName: "app-two",
  };
  const p1Updated = { ...p1, name: "Updated One", kit: "palette" as const };
  const p3 = {
    ...p1,
    id: "preset-3",
    name: "Imported Three",
    projectName: "mobile-kit",
    targets: ["android" as const],
  };

  const merged = mergeImportedPresets([p1, p2], [p3, p1Updated]);
  assert.deepEqual(
    merged.map((p) => p.id),
    ["preset-3", "preset-1", "preset-2"],
  );
  assert.equal(merged[1].name, "Updated One");
  assert.equal(merged[1].kit, "palette");

  assert.deepEqual(
    filterExportPresets(merged, "android mobile").map((p) => p.id),
    ["preset-3"],
  );
  assert.equal(filterExportPresets(merged, "   ").length, 3);
});

test("getBatchZipFilename produces unique zip filenames for duplicate preset names", () => {
  const used = new Set<string>();
  assert.equal(
    getBatchZipFilename({ name: "Mobile Core" }, used),
    "mobile-core.zip",
  );
  assert.equal(
    getBatchZipFilename({ name: "Mobile Core" }, used),
    "mobile-core-2.zip",
  );
  assert.equal(
    getBatchZipFilename({ name: "  mobile core! " }, used),
    "mobile-core-3.zip",
  );
  assert.equal(
    getBatchZipFilename({ name: "Desktop App" }, used),
    "desktop-app.zip",
  );
});

test("countPresetsByTag and filterAndSortPresets filter by project type, target, and sort mode", () => {
  const base = {
    schemaVersion: 1 as const,
    version: "0.1.0",
    includeGalleryExample: true,
  };
  const list = [
    {
      ...base,
      id: "a",
      name: "Zebra Suite",
      createdAt: "2026-01-01T00:00:00.000Z",
      projectName: "zebra-suite",
      kit: "opencode" as const,
      targets: ["desktop" as const, "web" as const],
      componentIds: ["button", "card", "dialog"],
    },
    {
      ...base,
      id: "b",
      name: "Alpha Mobile",
      createdAt: "2026-03-01T00:00:00.000Z",
      projectName: "alpha-mobile",
      kit: "palette" as const,
      targets: ["android" as const],
      componentIds: ["button"],
    },
    {
      ...base,
      id: "c",
      name: "Middle Desk",
      createdAt: "2026-02-01T00:00:00.000Z",
      projectName: "middle-desk",
      kit: "neutral" as const,
      targets: ["desktop" as const],
      componentIds: ["button", "card"],
    },
  ];

  assert.equal(derivePresetProjectType(list[0]), "multi-platform");
  assert.equal(derivePresetProjectType(list[1]), "single-target");

  assert.deepEqual(countPresetsByTag(list), {
    all: 3,
    "multi-platform": 1,
    "single-target": 2,
    desktop: 2,
    android: 1,
    web: 1,
  });

  assert.deepEqual(
    filterAndSortPresets(list, { tag: "multi-platform" }).map((p) => p.id),
    ["a"],
  );
  assert.deepEqual(
    filterAndSortPresets(list, { tag: "desktop", sort: "components" }).map(
      (p) => p.id,
    ),
    ["a", "c"],
  );
  assert.deepEqual(
    filterAndSortPresets(list, { tag: "all", sort: "name" }).map((p) => p.id),
    ["b", "c", "a"],
  );
  assert.deepEqual(
    filterAndSortPresets(list, { tag: "all", sort: "newest" }).map((p) => p.id),
    ["b", "c", "a"],
  );
});

test("updatePresetNotes persists, clears, validates length, and enables keyword search", () => {
  const created = createExportPreset({
    name: "Auth Shell",
    projectName: "auth-shell",
    version: "0.5.0",
    kit: "opencode",
    targets: ["desktop", "web"],
    componentIds: ["button", "text-input"],
    includeGalleryExample: true,
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const list = [created.value];
  const tooLong = updatePresetNotes(
    list,
    created.value.id,
    "x".repeat(MAX_PRESET_NOTES_LENGTH + 1),
  );
  assert.equal(tooLong.ok, false);

  const missing = updatePresetNotes(list, "missing", "Hello");
  assert.equal(missing.ok, false);

  const updated = updatePresetNotes(
    list,
    created.value.id,
    "  Uses **SSO** flow and `rune-kit` inputs.\n- Verified WCAG AA  ",
  );
  assert.equal(updated.ok, true);
  if (!updated.ok) return;

  assert.equal(updated.value[0].notes?.includes("**SSO**"), true);
  assert.equal(filterExportPresets(updated.value, "sso wcag").length, 1);

  const roundTrip = parsePresetJson(serializePresetJson(updated.value[0]));
  assert.equal(roundTrip.ok, true);
  if (roundTrip.ok) {
    assert.equal(roundTrip.value[0].notes, updated.value[0].notes);
  }

  const cleared = updatePresetNotes(updated.value, created.value.id, "   ");
  assert.equal(cleared.ok, true);
  if (cleared.ok) {
    assert.equal(cleared.value[0].notes, undefined);
  }
});

test("custom color-coded tags support add, validation, remove, aggregation, round-trip, and filtering", () => {
  const created = createExportPreset({
    name: "Release Kit",
    projectName: "release-kit",
    version: "1.0.0",
    kit: "palette",
    targets: ["desktop", "android"],
    componentIds: ["button", "card"],
    includeGalleryExample: true,
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  assert.equal(
    addTagToPreset([created.value], created.value.id, "   ", "blue").ok,
    false,
  );

  const added1 = addTagToPreset(
    [created.value],
    created.value.id,
    "Q2 Milestone",
    "orange",
  );
  assert.equal(added1.ok, true);
  if (!added1.ok) return;

  // Duplicate case-insensitive rejected
  assert.equal(
    addTagToPreset(added1.value, created.value.id, "q2 milestone", "blue").ok,
    false,
  );

  const added2 = addTagToPreset(
    added1.value,
    created.value.id,
    "Design Team",
    "violet",
  );
  assert.equal(added2.ok, true);
  if (!added2.ok) return;

  // Search & customLabel filtering
  assert.equal(filterExportPresets(added2.value, "milestone").length, 1);
  assert.equal(
    filterAndSortPresets(added2.value, { customLabel: "Design Team" }).length,
    1,
  );
  assert.equal(
    filterAndSortPresets(added2.value, { customLabel: "Other Team" }).length,
    0,
  );

  // Aggregation
  assert.deepEqual(collectUniquePresetTags(added2.value), [
    { label: "Design Team", color: "violet", count: 1 },
    { label: "Q2 Milestone", color: "orange", count: 1 },
  ]);

  // JSON round-trip preserves tags & sanitizes bad colors
  const parsed = parsePresetJson(serializePresetJson(added2.value[0]));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.deepEqual(parsed.value[0].tags, [
      { label: "Q2 Milestone", color: "orange" },
      { label: "Design Team", color: "violet" },
    ]);
  }
  assert.deepEqual(
    sanitizePresetTags([
      { label: "Core", color: "neon" },
      { label: "core", color: "blue" },
      { label: "  ", color: "rose" },
    ]),
    [{ label: "Core", color: "slate" }],
  );

  // Max tag limit
  let full = [created.value];
  for (let i = 0; i < MAX_PRESET_TAGS; i += 1) {
    const res = addTagToPreset(full, created.value.id, `T${i}`, "blue");
    assert.equal(res.ok, true);
    if (res.ok) full = res.value;
  }
  assert.equal(
    addTagToPreset(full, created.value.id, "Overflow", "emerald").ok,
    false,
  );

  // Remove omits key when empty
  const rem1 = removeTagFromPreset(
    added2.value,
    created.value.id,
    "q2 milestone",
  );
  assert.equal(rem1.ok, true);
  if (!rem1.ok) return;
  const rem2 = removeTagFromPreset(rem1.value, created.value.id, "Design Team");
  assert.equal(rem2.ok, true);
  if (rem2.ok) {
    assert.equal(rem2.value[0].tags, undefined);
  }
});

test("reorderExportPresets moves items before/after immutably and custom sort preserves order", () => {
  const base = {
    schemaVersion: 1 as const,
    version: "0.1.0",
    kit: "opencode" as const,
    componentIds: ["button"],
    includeGalleryExample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  const list = [
    {
      ...base,
      id: "p1",
      name: "First",
      projectName: "first",
      targets: ["desktop" as const],
    },
    {
      ...base,
      id: "p2",
      name: "Second",
      projectName: "second",
      targets: ["android" as const],
    },
    {
      ...base,
      id: "p3",
      name: "Third",
      projectName: "third",
      targets: ["web" as const],
    },
    {
      ...base,
      id: "p4",
      name: "Fourth",
      projectName: "fourth",
      targets: ["desktop" as const],
    },
  ];

  // Same id or missing id returns original reference
  assert.equal(reorderExportPresets(list, "p1", "p1", "after"), list);
  assert.equal(reorderExportPresets(list, "missing", "p1", "before"), list);
  assert.equal(reorderExportPresets(list, "p1", "missing", "before"), list);

  // Move p3 before p1
  const movedUp = reorderExportPresets(list, "p3", "p1", "before");
  assert.deepEqual(
    movedUp.map((p) => p.id),
    ["p3", "p1", "p2", "p4"],
  );
  // Original untouched
  assert.deepEqual(
    list.map((p) => p.id),
    ["p1", "p2", "p3", "p4"],
  );

  // Move p1 after p4
  const movedDown = reorderExportPresets(movedUp, "p1", "p4", "after");
  assert.deepEqual(
    movedDown.map((p) => p.id),
    ["p3", "p2", "p4", "p1"],
  );

  // Custom sort preserves manual order (even when filtered to desktop)
  assert.deepEqual(
    filterAndSortPresets(movedDown, { sort: "custom" }).map((p) => p.id),
    ["p3", "p2", "p4", "p1"],
  );
  assert.deepEqual(
    filterAndSortPresets(movedDown, { tag: "desktop", sort: "custom" }).map(
      (p) => p.id,
    ),
    ["p4", "p1"],
  );
});

test("computePresetLibraryStats computes totals, top platform, ties, and empty state", () => {
  assert.deepEqual(computePresetLibraryStats([]), {
    totalPresets: 0,
    totalComponentsQueued: 0,
    topPlatforms: [],
    topPlatformCount: 0,
  });

  const base = {
    schemaVersion: 1 as const,
    version: "0.1.0",
    kit: "opencode" as const,
    includeGalleryExample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  };

  const singleWinner = [
    {
      ...base,
      id: "1",
      name: "A",
      projectName: "a",
      targets: ["desktop" as const, "web" as const],
      componentIds: ["button", "card", "dialog"],
    },
    {
      ...base,
      id: "2",
      name: "B",
      projectName: "b",
      targets: ["web" as const],
      componentIds: ["button", "badge"],
    },
    {
      ...base,
      id: "3",
      name: "C",
      projectName: "c",
      targets: ["android" as const, "web" as const],
      componentIds: ["button"],
    },
  ];
  assert.deepEqual(computePresetLibraryStats(singleWinner), {
    totalPresets: 3,
    totalComponentsQueued: 6,
    topPlatforms: ["web"],
    topPlatformCount: 3,
  });

  const tied = [
    {
      ...base,
      id: "1",
      name: "A",
      projectName: "a",
      targets: ["desktop" as const],
      componentIds: ["button", "card"],
    },
    {
      ...base,
      id: "2",
      name: "B",
      projectName: "b",
      targets: ["android" as const],
      componentIds: ["button", "card", "dialog"],
    },
  ];
  assert.deepEqual(computePresetLibraryStats(tied), {
    totalPresets: 2,
    totalComponentsQueued: 5,
    topPlatforms: ["desktop", "android"],
    topPlatformCount: 1,
  });
});

test("filterExportPresets matches preset names and platform target aliases", () => {
  const base = {
    schemaVersion: 1 as const,
    version: "0.1.0",
    kit: "opencode" as const,
    componentIds: ["button"],
    includeGalleryExample: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  const list = [
    {
      ...base,
      id: "d",
      name: "Studio Shell",
      projectName: "studio-shell",
      targets: ["desktop" as const],
    },
    {
      ...base,
      id: "a",
      name: "Field Companion",
      projectName: "field-app",
      targets: ["android" as const],
    },
    {
      ...base,
      id: "w",
      name: "Analytics Portal",
      projectName: "analytics",
      targets: ["web" as const],
    },
  ];

  assert.deepEqual(
    filterExportPresets(list, "wasm").map((p) => p.id),
    ["w"],
  );
  assert.deepEqual(
    filterExportPresets(list, "macos studio").map((p) => p.id),
    ["d"],
  );
  assert.deepEqual(
    filterExportPresets(list, "ndk").map((p) => p.id),
    ["a"],
  );
  assert.deepEqual(
    filterExportPresets(list, "mobile").map((p) => p.id),
    ["a"],
  );
  assert.deepEqual(
    filterExportPresets(list, "portal desktop").map((p) => p.id),
    [],
  );
});
