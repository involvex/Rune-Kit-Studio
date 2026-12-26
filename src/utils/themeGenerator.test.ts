import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateThemeContrast,
  generateRandomTheme,
  generateThemeFromSeed,
  hexToHsl,
  hexToRgb,
  hslToHex,
  parseThemeJson,
  rgbToHex,
  serializeThemeJson,
} from "./themeGenerator";

test("color math converts RGB, Hex, and HSL bidirectionally", () => {
  assert.deepEqual(hexToRgb("#FF0000"), [255, 0, 0]);
  assert.deepEqual(hexToRgb("#00FF00"), [0, 255, 0]);
  assert.deepEqual(hexToRgb("#0000FF"), [0, 0, 255]);
  assert.equal(rgbToHex(255, 0, 0), "#FF0000");
  assert.equal(rgbToHex(0, 255, 0), "#00FF00");

  const [h, s, l] = hexToHsl("#D9480F");
  assert.ok(h >= 10 && h <= 30);
  assert.ok(s > 60);
  assert.ok(l > 30 && l < 60);

  const roundtrip = hslToHex(17, 87, 45);
  const [h2] = hexToHsl(roundtrip);
  assert.ok(Math.abs(h - h2) <= 2);
});

test("generateThemeFromSeed produces harmonious tokens with light and dark palettes", () => {
  const seed = "#2563EB";
  const theme = generateThemeFromSeed(seed, {
    harmony: "complementary",
    kitBase: "palette",
    themeName: "electric_blue",
  });

  assert.equal(theme.kitBase, "palette");
  assert.ok(theme.accentHex.startsWith("#"));
  assert.ok(theme.surfaceLight?.startsWith("#"));
  assert.ok(theme.surfaceDark?.startsWith("#"));
  assert.ok(theme.canvasLight?.startsWith("#"));
  assert.ok(theme.canvasDark?.startsWith("#"));
  assert.ok(theme.textLight?.startsWith("#"));
  assert.ok(theme.textDark?.startsWith("#"));
  assert.equal(theme.themeName, "electric_blue");
});

test("generateRandomTheme returns valid tokens with non-empty colors", () => {
  const randomTheme = generateRandomTheme();
  assert.ok(randomTheme.accentHex.startsWith("#"));
  assert.ok(randomTheme.surfaceLight?.startsWith("#"));
  assert.ok(randomTheme.surfaceDark?.startsWith("#"));
  assert.ok(
    ["flat", "subtle", "elevated"].includes(randomTheme.elevationDepth),
  );
  assert.ok(
    ["snappy", "balanced", "relaxed"].includes(randomTheme.motionProfile),
  );
});

test("evaluateThemeContrast calculates readable contrast ratios for text and surfaces", () => {
  const theme = generateThemeFromSeed("#D9480F");
  const report = evaluateThemeContrast(theme);

  assert.ok(report.lightTextOnSurface.ratio > 4.5);
  assert.equal(report.lightTextOnSurface.passAA, true);
  assert.ok(report.darkTextOnSurface.ratio > 4.5);
  assert.equal(report.darkTextOnSurface.passAA, true);
});

test("serializeThemeJson and parseThemeJson round-trip theme configurations cleanly", () => {
  const original = generateThemeFromSeed("#059669", {
    harmony: "triadic",
    themeName: "emerald_custom",
    radiusScale: 1.2,
  });

  const json = serializeThemeJson(original, "Emerald Custom");
  const parsed = parseThemeJson(json);

  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.value.name, "Emerald Custom");
    assert.equal(parsed.value.accentHex, original.accentHex);
    assert.equal(parsed.value.radiusScale, 1.2);
    assert.equal(parsed.value.surfaceLight, original.surfaceLight);
    assert.equal(parsed.value.surfaceDark, original.surfaceDark);
  }

  assert.equal(parseThemeJson("").ok, false);
  assert.equal(parseThemeJson('{"broken').ok, false);
});
