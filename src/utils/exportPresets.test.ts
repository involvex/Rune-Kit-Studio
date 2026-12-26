import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createExportPreset,
  parsePresetJson,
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
