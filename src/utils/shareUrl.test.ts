import test from "node:test";
import assert from "node:assert/strict";
import {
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
