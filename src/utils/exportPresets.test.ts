import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createExportPreset,
  filterExportPresets,
  getBatchZipFilename,
  mergeImportedPresets,
  parsePresetJson,
  renameExportPreset,
  serializePresetJson,
  serializePresetLibraryJson,
  slugifyPresetName,
} from './exportPresets';

test('slugifyPresetName creates safe filenames', () => {
  assert.equal(slugifyPresetName('  Mobile App Bundle! '), 'mobile-app-bundle');
  assert.equal(slugifyPresetName('   '), 'export-preset');
});

test('createExportPreset validates required name and sanitizes fields', () => {
  const empty = createExportPreset({
    name: '   ',
    projectName: 'Demo',
    version: '0.1.0',
    kit: 'opencode',
    targets: ['desktop'],
    componentIds: ['button'],
    includeGalleryExample: true,
  });
  assert.equal(empty.ok, false);

  const created = createExportPreset({
    name: '  Android Starter ',
    projectName: 'Field Ops!',
    version: '0.2.0',
    kit: 'palette',
    targets: ['android', 'android', 'web'],
    componentIds: ['button', 'dialog', 'unknown-widget', 'button'],
    includeGalleryExample: false,
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.equal(created.value.name, 'Android Starter');
    assert.equal(created.value.projectName, 'field-ops');
    assert.deepEqual(created.value.targets, ['android', 'web']);
    assert.deepEqual(created.value.componentIds, ['button', 'dialog']);
    assert.equal(created.value.includeGalleryExample, false);
  }
});

test('serializePresetJson and parsePresetJson round-trip single preset and library', () => {
  const created = createExportPreset({
    name: 'Desktop Core',
    projectName: 'studio-desk',
    version: '1.0.0',
    kit: 'neutral',
    targets: ['desktop'],
    componentIds: ['button', 'card', 'data-table'],
    includeGalleryExample: true,
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const singleJson = serializePresetJson(created.value);
  const parsedSingle = parsePresetJson(singleJson);
  assert.equal(parsedSingle.ok, true);
  if (parsedSingle.ok) {
    assert.equal(parsedSingle.value.length, 1);
    assert.equal(parsedSingle.value[0].name, 'Desktop Core');
    assert.deepEqual(parsedSingle.value[0].componentIds, ['button', 'card', 'data-table']);
  }

  const libJson = serializePresetLibraryJson([created.value]);
  const parsedLib = parsePresetJson(libJson);
  assert.equal(parsedLib.ok, true);
  if (parsedLib.ok) {
    assert.equal(parsedLib.value.length, 1);
    assert.equal(parsedLib.value[0].kit, 'neutral');
  }
});

test('parsePresetJson reports clear errors for invalid syntax and bad fields', () => {
  assert.equal(parsePresetJson('{broken').ok, false);
  assert.equal(parsePresetJson('[]').ok, false);
  assert.equal(
    parsePresetJson(JSON.stringify({ name: 'Bad Kit', kit: 'neon', targets: ['web'], componentIds: [] })).ok,
    false
  );
  assert.equal(
    parsePresetJson(JSON.stringify({ name: 'No Target', kit: 'opencode', targets: [], componentIds: [] })).ok,
    false
  );
});

test('renameExportPreset validates input and updates matching preset immutably', () => {
  const first = createExportPreset({
    name: 'Core Bundle',
    projectName: 'core-app',
    version: '0.1.0',
    kit: 'opencode',
    targets: ['desktop'],
    componentIds: ['button'],
    includeGalleryExample: true,
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;

  const list = [first.value];
  assert.equal(renameExportPreset(list, first.value.id, '   ').ok, false);
  assert.equal(renameExportPreset(list, first.value.id, 'a'.repeat(65)).ok, false);
  assert.equal(renameExportPreset(list, 'missing-id', 'Valid Name').ok, false);

  const renamed = renameExportPreset(list, first.value.id, '  Renamed Core  ');
  assert.equal(renamed.ok, true);
  if (renamed.ok) {
    assert.equal(renamed.value[0].name, 'Renamed Core');
    assert.equal(list[0].name, 'Core Bundle');
  }
});

test('mergeImportedPresets replaces matching ids and prepends new presets', () => {
  const p1 = {
    id: 'preset-1',
    schemaVersion: 1 as const,
    name: 'Old Name',
    createdAt: '2026-01-01T00:00:00.000Z',
    projectName: 'app-one',
    version: '0.1.0',
    kit: 'neutral' as const,
    targets: ['desktop' as const],
    componentIds: ['button'],
    includeGalleryExample: true,
  };
  const p2 = { ...p1, id: 'preset-2', name: 'Existing Two', projectName: 'app-two' };
  const p1Updated = { ...p1, name: 'Updated One', kit: 'palette' as const };
  const p3 = { ...p1, id: 'preset-3', name: 'Imported Three', projectName: 'mobile-kit', targets: ['android' as const] };

  const merged = mergeImportedPresets([p1, p2], [p3, p1Updated]);
  assert.deepEqual(
    merged.map((p) => p.id),
    ['preset-3', 'preset-1', 'preset-2']
  );
  assert.equal(merged[1].name, 'Updated One');
  assert.equal(merged[1].kit, 'palette');

  assert.deepEqual(
    filterExportPresets(merged, 'android mobile').map((p) => p.id),
    ['preset-3']
  );
  assert.equal(filterExportPresets(merged, '   ').length, 3);
});

test('getBatchZipFilename produces unique zip filenames for duplicate preset names', () => {
  const used = new Set<string>();
  assert.equal(getBatchZipFilename({ name: 'Mobile Core' }, used), 'mobile-core.zip');
  assert.equal(getBatchZipFilename({ name: 'Mobile Core' }, used), 'mobile-core-2.zip');
  assert.equal(getBatchZipFilename({ name: '  mobile core! ' }, used), 'mobile-core-3.zip');
  assert.equal(getBatchZipFilename({ name: 'Desktop App' }, used), 'desktop-app.zip');
});
