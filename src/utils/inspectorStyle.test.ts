import test from "node:test";
import assert from "node:assert/strict";
import {
  formatInspectorRustChain,
  getDefaultInspectorStyle,
  getElevationBoxShadow,
  injectInspectorIntoCode,
  sanitizeInspectorStyle,
} from "./inspectorStyle";

test("getDefaultInspectorStyle derives values from active Kit preset", () => {
  const neutral = getDefaultInspectorStyle("neutral");
  assert.equal(neutral.borderRadius, 8);
  assert.equal(neutral.elevation, "flat");

  const opencode = getDefaultInspectorStyle("opencode");
  assert.equal(opencode.borderRadius, 6);
  assert.equal(opencode.elevation, "subtle");

  const palette = getDefaultInspectorStyle("palette");
  assert.equal(palette.borderRadius, 10);
  assert.equal(palette.elevation, "medium");
});

test("sanitizeInspectorStyle clamps out-of-range padding, radius, and borderWidth", () => {
  const clean = sanitizeInspectorStyle({
    padding: 99,
    borderRadius: -5,
    elevation: "elevated",
    borderWidth: 8,
  });
  assert.equal(clean.padding, 48);
  assert.equal(clean.borderRadius, 0);
  assert.equal(clean.borderWidth, 3);
  assert.equal(clean.elevation, "elevated");
});

test("getElevationBoxShadow returns none for flat and shadows for elevated modes", () => {
  assert.equal(getElevationBoxShadow("flat", "light"), "none");
  assert.equal(getElevationBoxShadow("flat", "dark"), "none");
  assert.match(getElevationBoxShadow("subtle", "light"), /rgba/);
  assert.match(getElevationBoxShadow("elevated", "dark"), /rgba/);
});

test("formatInspectorRustChain emits idiomatic Rune modifiers", () => {
  const chain = formatInspectorRustChain({
    padding: 20,
    borderRadius: 12,
    elevation: "elevated",
    borderWidth: 2,
  });
  assert.equal(
    chain,
    ".p(20.0).radius(12.0).elevation(Elevation::elevated()).border_width(2.0)",
  );

  const defaultBorder = formatInspectorRustChain({
    padding: 24,
    borderRadius: 8,
    elevation: "flat",
    borderWidth: 1,
  });
  assert.equal(
    defaultBorder,
    ".p(24.0).radius(8.0).elevation(Elevation::flat())",
  );
});

test("injectInspectorIntoCode replaces existing inspector block without duplicating", () => {
  const base = "pub fn demo() {}";
  const first = injectInspectorIntoCode(base, {
    padding: 16,
    borderRadius: 6,
    elevation: "subtle",
    borderWidth: 1,
  });
  assert.match(first, /\.p\(16\.0\)/);

  const second = injectInspectorIntoCode(first, {
    padding: 32,
    borderRadius: 14,
    elevation: "elevated",
    borderWidth: 2,
  });
  assert.equal(
    (second.match(/Applied by Playground Inspector/g) || []).length,
    1,
  );
  assert.match(second, /\.p\(32\.0\)/);
  assert.match(second, /\.radius\(14\.0\)/);
  assert.match(second, /Elevation::elevated\(\)/);
});
