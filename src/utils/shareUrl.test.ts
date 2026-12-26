import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPresetShareQueryString,
  buildPresetShareUrl,
  buildShareQueryString,
  buildShareUrl,
  parseShareQueryString,
} from "./shareUrl";

test("buildShareQueryString and parseShareQueryString round-trip export config", () => {
  const qs = buildShareQueryString({
    projectName: "Field Ops!",
    version: "1.2.0",
    kit: "palette",
    targets: ["android", "web", "android"],
    componentIds: ["button", "card", "unknown-item", "dialog", "button"],
    includeGalleryExample: false,
  });

  assert.ok(qs.startsWith("?"));
  const parsed = parseShareQueryString(qs);
  assert.deepEqual(parsed, {
    projectName: "field-ops",
    version: "1.2.0",
    kit: "palette",
    targets: ["android", "web"],
    componentIds: ["button", "card", "dialog"],
    includeGalleryExample: false,
  });
});

test("buildShareUrl replaces existing query params cleanly while keeping origin and path", () => {
  const url = buildShareUrl("https://runekit.dev/studio?old=1#top", {
    projectName: "desktop-app",
    version: "0.3.0",
    kit: "neutral",
    targets: ["desktop"],
    componentIds: [],
    includeGalleryExample: true,
  });

  assert.ok(url.startsWith("https://runekit.dev/studio?view=export&"));
  assert.ok(!url.includes("old=1"));
  assert.ok(url.endsWith("#top"));
  const parsed = parseShareQueryString(new URL(url).search);
  assert.deepEqual(parsed?.componentIds, []);
  assert.equal(parsed?.includeGalleryExample, true);
});

test("parseShareQueryString returns null when no relevant params exist and drops invalid values", () => {
  assert.equal(parseShareQueryString(""), null);
  assert.equal(parseShareQueryString("?foo=bar"), null);

  const parsed = parseShareQueryString(
    "?view=export&kit=invalid&targets=ios,desktop&components=button,nope",
  );
  assert.deepEqual(parsed, {
    targets: ["desktop"],
    componentIds: ["button"],
  });
});

test("buildPresetShareQueryString and buildPresetShareUrl serialize saved preset into shareable URL", () => {
  const dummyPreset = {
    id: "preset-test-123",
    schemaVersion: 1 as const,
    name: "Enterprise Admin Console",
    createdAt: "2026-12-26T00:00:00.000Z",
    projectName: "enterprise-admin",
    version: "2.1.0",
    kit: "opencode" as const,
    targets: ["desktop" as const, "web" as const],
    componentIds: ["button", "card", "dialog"],
    includeGalleryExample: true,
  };

  const qs = buildPresetShareQueryString(dummyPreset);
  assert.ok(qs.startsWith("?view=export&"));
  assert.ok(qs.includes("preset=Enterprise+Admin+Console"));
  assert.ok(qs.includes("name=enterprise-admin"));
  assert.ok(qs.includes("v=2.1.0"));
  assert.ok(qs.includes("kit=opencode"));
  assert.ok(qs.includes("targets=desktop%2Cweb"));
  assert.ok(qs.includes("components=button%2Ccard%2Cdialog"));
  assert.ok(qs.includes("gallery=1"));

  const fullUrl = buildPresetShareUrl(
    "http://localhost:3000/studio",
    dummyPreset,
  );
  assert.ok(fullUrl.startsWith("http://localhost:3000/studio?view=export&"));
  assert.ok(fullUrl.includes("preset=Enterprise+Admin+Console"));

  const parsed = parseShareQueryString(new URL(fullUrl).search);
  assert.deepEqual(parsed, {
    presetName: "Enterprise Admin Console",
    projectName: "enterprise-admin",
    version: "2.1.0",
    kit: "opencode",
    targets: ["desktop", "web"],
    componentIds: ["button", "card", "dialog"],
    includeGalleryExample: true,
  });
});
