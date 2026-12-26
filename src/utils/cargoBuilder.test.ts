import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCargoDependencies,
  deriveFeaturesFromComponents,
} from "./cargoBuilder";

test("deriveFeaturesFromComponents extracts sorted unique cargo features", () => {
  const features = deriveFeaturesFromComponents([
    "button",
    "tree-view",
    "combobox",
    "data-table",
    "tree-view",
    "split-view",
  ]);
  assert.deepEqual(features, ["fuzzy", "shell", "table", "tree"]);
  assert.deepEqual(deriveFeaturesFromComponents(["button", "card"]), []);
});

test("buildCargoDependencies emits git crate manifest for all three targets", () => {
  const result = buildCargoDependencies({
    source: "git",
    format: "crate",
    targets: ["desktop", "android", "web"],
    features: ["table", "fuzzy"],
    gitBranch: "dev",
    includeTargetHelpers: true,
    includeDefaultFeatures: true,
  });

  assert.match(result.toml, /crate-type = \["rlib", "cdylib"\]/);
  assert.match(
    result.toml,
    /rune = \{ git = "https:\/\/github\.com\/anomalyco\/rune", branch = "dev" \}/,
  );
  assert.match(result.toml, /features = \["fuzzy", "table"\]/);
  assert.match(
    result.toml,
    /\[target\.'cfg\(target_os = "android"\)'\.dependencies\]/,
  );
  assert.match(result.toml, /android-activity/);
  assert.match(result.toml, /jni = "0\.21"/);
  assert.match(
    result.toml,
    /\[target\.'cfg\(target_arch = "wasm32"\)'\.dependencies\]/,
  );
  assert.match(result.toml, /wasm-bindgen = "0\.2"/);
  assert.match(result.toml, /wasm-bindgen-futures = "0\.4"/);
  assert.deepEqual(result.targetSections, ["Desktop", "Android", "Web"]);
  assert.ok(result.depCount >= 8);
});

test("buildCargoDependencies supports local path prefix and default-features = false", () => {
  const result = buildCargoDependencies({
    source: "path",
    format: "crate",
    targets: ["desktop"],
    features: ["shell"],
    localPathPrefix: "../../vendor/rune/",
    includeTargetHelpers: false,
    includeDefaultFeatures: false,
  });

  assert.match(result.toml, /path = "\.\.\/\.\.\/vendor\/rune\/crates\/rune"/);
  assert.match(
    result.toml,
    /path = "\.\.\/\.\.\/vendor\/rune\/crates\/rune-kit", default-features = false, features = \["shell"\]/,
  );
  assert.doesNotMatch(result.toml, /cdylib/);
  assert.doesNotMatch(result.toml, /wasm-bindgen/);
  assert.doesNotMatch(result.toml, /android-activity/);
});

test("buildCargoDependencies emits root workspace.dependencies format cleanly", () => {
  const result = buildCargoDependencies({
    source: "workspace",
    format: "workspace-root",
    targets: ["desktop", "web"],
    features: ["tree"],
    includeTargetHelpers: false,
  });

  assert.match(result.toml, /\[workspace\.dependencies\]/);
  assert.match(result.toml, /git = "https:\/\/github\.com\/anomalyco\/rune"/);
  assert.match(result.toml, /# rune\.workspace = true/);
  assert.match(result.toml, /wasm-bindgen = "0\.2"/);
  assert.doesNotMatch(result.toml, /android-activity/);
});

test("buildCargoDependencies emits workspace = true in member crate mode", () => {
  const result = buildCargoDependencies({
    source: "workspace",
    format: "crate",
    targets: ["android"],
    features: [],
    includeTargetHelpers: true,
  });

  assert.match(result.toml, /rune = \{ workspace = true \}/);
  assert.match(result.toml, /rune-kit = \{ workspace = true \}/);
  assert.match(result.toml, /android-activity = \{ workspace = true \}/);
  assert.match(result.toml, /jni = \{ workspace = true \}/);
});
