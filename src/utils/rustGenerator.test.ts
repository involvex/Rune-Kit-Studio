import test from "node:test";
import assert from "node:assert/strict";
import { getComponentById, RUNE_COMPONENTS } from "../data/components";
import { DEFAULT_CUSTOM_TOKENS } from "../data/tokens";
import {
  generateCargoToml,
  generateComponentSnippet,
  generateExportBundle,
  generateHeadlessCommand,
  generateThemeRust,
  sanitizeCrateName,
  summarizeArchive,
} from "./rustGenerator";

test("sanitizeCrateName normalizes invalid cargo names safely", () => {
  assert.equal(sanitizeCrateName("  My Rune App! "), "my-rune-app");
  assert.equal(sanitizeCrateName("123start"), "app-123start");
  assert.equal(sanitizeCrateName("   "), "my-rune-app");
});

test("generateComponentSnippet reflects props and target platform", () => {
  const button = getComponentById("button");
  assert.ok(button, "Button doc must exist");

  const androidCode = generateComponentSnippet(
    button,
    {
      label: "Deploy Build",
      variant: "contrast",
      size: "lg",
      loading: true,
      withIcon: true,
      disabled: false,
    },
    "android",
    "opencode",
    "dark",
  );

  assert.match(androidCode, /Button::new\("Deploy Build"\)/);
  assert.match(androidCode, /ButtonVariant::Contrast/);
  assert.match(androidCode, /ButtonSize::Lg/);
  assert.match(androidCode, /\.loading\(true\)/);
  assert.match(androidCode, /\.icon\(Icon::Check\)/);
  assert.match(androidCode, /android_main/);
  assert.match(androidCode, /Kit::opencode_dark\(\)/);

  const webCode = generateComponentSnippet(
    button,
    {
      label: "Open",
      variant: "ghost",
      size: "sm",
      loading: false,
      withIcon: false,
      disabled: false,
    },
    "web",
    "palette",
    "light",
  );
  assert.match(webCode, /wasm_bindgen/);
  assert.match(webCode, /rune::web::mount/);
  assert.match(webCode, /custom_kit\(ThemeMode::Light\)/);
});

test("generateHeadlessCommand emits exact kit-gallery CLI syntax", () => {
  const button = getComponentById("button")!;
  const cmd = generateHeadlessCommand(button, "dark", "opencode", "variants");
  assert.equal(
    cmd,
    "cargo run -p kit-gallery -- --scene ui-button--variants --snap target/button.png --theme dark --kit opencode --size 720x320",
  );
});

test("generateCargoToml includes required platform deps and cargo features", () => {
  const toml = generateCargoToml(
    "Acme Studio",
    "0.2.0",
    ["desktop", "android", "web"],
    ["button", "split-view", "data-table"],
    "opencode",
  );
  assert.match(toml, /name = "acme-studio"/);
  assert.match(toml, /version = "0\.2\.0"/);
  assert.match(toml, /crate-type = \["rlib", "cdylib"\]/);
  assert.match(toml, /features = \["shell", "table"\]/);
  assert.match(toml, /wasm-bindgen = "0\.2"/);
  assert.match(toml, /android-activity/);
  assert.match(toml, /\[\[bin\]\]/);
});

test("generateThemeRust applies custom palette, radius scale, and motion spring", () => {
  const rs = generateThemeRust(
    {
      ...DEFAULT_CUSTOM_TOKENS,
      kitBase: "palette",
      accentHex: "#059669",
      radiusScale: 1.25,
      elevationDepth: "elevated",
      motionProfile: "relaxed",
    },
    "palette",
  );
  assert.match(rs, /Color::hex\("#059669"\)/);
  assert.match(rs, /Elevation::elevated\(\)/);
  assert.match(rs, /duration_ms: 260/);
});

test("generateThemeRust respects custom palette slot overrides from theme generator", () => {
  const rs = generateThemeRust({
    ...DEFAULT_CUSTOM_TOKENS,
    kitBase: "palette",
    accentHex: "#7C3AED",
    canvasLight: "#FAF5FF",
    surfaceLight: "#FFFFFF",
    borderLight: "#E9D5FF",
    canvasDark: "#0B0813",
    surfaceDark: "#171129",
    borderDark: "#35265C",
  });

  assert.match(rs, /Color::hex\("#FAF5FF"\)/);
  assert.match(rs, /Color::hex\("#0B0813"\)/);
  assert.match(rs, /Color::hex\("#7C3AED"\)/);
});

test("generateExportBundle emits multi-platform repository structure matching selected components", () => {
  const files = generateExportBundle({
    projectName: "Nova Desk",
    version: "0.1.0",
    kit: "opencode",
    theme: "dark",
    targets: ["desktop", "web"],
    componentIds: ["button", "dialog", "split-view"],
    includeGalleryExample: true,
    customTokens: DEFAULT_CUSTOM_TOKENS,
  });

  const paths = files.map((f) => f.path);
  assert.ok(paths.includes("Cargo.toml"));
  assert.ok(paths.includes("src/theme.rs"));
  assert.ok(paths.includes("src/lib.rs"));
  assert.ok(paths.includes("src/main.rs"));
  assert.ok(paths.includes("src/components/mod.rs"));
  assert.ok(paths.includes("src/components/button.rs"));
  assert.ok(paths.includes("src/components/dialog.rs"));
  assert.ok(paths.includes("src/components/split_view.rs"));
  assert.ok(paths.includes("examples/gallery.rs"));
  assert.ok(paths.includes("index.html"));
  assert.ok(paths.includes("README.md"));

  // Android block should NOT be emitted when android target isn't selected
  const libFile = files.find((f) => f.path === "src/lib.rs")!;
  assert.doesNotMatch(libFile.content, /android_main/);
  assert.match(libFile.content, /wasm_bindgen/);
});

test("every registered component produces non-empty Rust snippet without crashing", () => {
  assert.ok(RUNE_COMPONENTS.length >= 18);
  for (const doc of RUNE_COMPONENTS) {
    const props = Object.fromEntries(
      doc.propControls.map((c) => [c.key, c.defaultValue]),
    );
    const out = generateComponentSnippet(
      doc,
      props,
      "desktop",
      "neutral",
      "light",
    );
    assert.ok(out.length > 40, `Snippet for ${doc.id} was too short`);
    assert.match(out, /use rune::prelude::\*;/);
  }
});

test("generateExportBundle emits platform templates and summarizeArchive reports exact totals", () => {
  const files = generateExportBundle({
    projectName: "Atlas Shell",
    version: "0.3.0",
    kit: "neutral",
    theme: "light",
    targets: ["desktop", "android", "web"],
    componentIds: ["button"],
    includeGalleryExample: true,
    customTokens: DEFAULT_CUSTOM_TOKENS,
  });

  const paths = files.map((f) => f.path);
  assert.ok(paths.includes(".cargo/config.toml"));
  assert.ok(paths.includes("scripts/build-desktop.sh"));
  assert.ok(paths.includes("android/AndroidManifest.xml"));
  assert.ok(paths.includes("android/build.gradle.kts"));
  assert.ok(paths.includes("scripts/build-android.sh"));
  assert.ok(paths.includes("index.html"));
  assert.ok(paths.includes("scripts/build-web.sh"));

  const manifest = files.find((f) => f.path === "android/AndroidManifest.xml")!;
  assert.match(manifest.content, /atlas_shell/);

  const summary = summarizeArchive(files);
  assert.equal(summary.fileCount, files.length);
  assert.ok(summary.totalBytes > 2000);
  assert.match(summary.formattedSize, /KB$/);
  assert.equal(summary.platformTemplateCount, 7);
});
