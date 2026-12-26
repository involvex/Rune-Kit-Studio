import test from "node:test";
import assert from "node:assert/strict";
import { parseRustToPreview } from "./rustParser";

test("parseRustToPreview parses Button label, variant, size, loading, disabled, icon, and platform", () => {
  const code = `
use rune::prelude::*;
use rune_kit::{Button, ButtonSize, ButtonVariant, Kit};

pub fn action_button(k: &Kit) -> El<AppState> {
    Button::new("Deploy Now")
        .variant(ButtonVariant::Danger)
        .size(ButtonSize::Lg)
        .icon(Icon::Check)
        .loading(true)
        .disabled(false)
        .build(k)
}

#[cfg(target_os = "android")]
pub fn android_main(app: rune::android::AndroidApp) {}
`;
  const result = parseRustToPreview(code, "button");
  assert.equal(result.componentId, "button");
  assert.equal(result.props.label, "Deploy Now");
  assert.equal(result.props.variant, "danger");
  assert.equal(result.props.size, "lg");
  assert.equal(result.props.withIcon, true);
  assert.equal(result.props.loading, true);
  assert.equal(result.props.disabled, false);
  assert.equal(result.detectedPlatform, "android");
  assert.equal(result.diagnostics.length, 0);
});

test("parseRustToPreview detects Badge, Callout, Card, and Progress properties dynamically", () => {
  const badge = parseRustToPreview(
    `Badge::new("Beta 2").tone(Tone::Warning).outlined(false).build(k)`,
  );
  assert.equal(badge.componentId, "badge");
  assert.equal(badge.props.label, "Beta 2");
  assert.equal(badge.props.tone, "warning");
  assert.equal(badge.props.outlined, false);

  const progress = parseRustToPreview(
    `Progress::new(0.84).show_label(true).indeterminate(false).build(k)`,
  );
  assert.equal(progress.componentId, "progress");
  assert.equal(progress.props.value, 84);
  assert.equal(progress.props.showLabel, true);

  const callout = parseRustToPreview(
    `Callout::new(CalloutTone::Danger).title("Build halted").body("Check NDK version.").build(k)`,
  );
  assert.equal(callout.componentId, "callout");
  assert.equal(callout.props.tone, "danger");
  assert.equal(callout.props.title, "Build halted");
  assert.equal(callout.props.body, "Check NDK version.");

  const field = parseRustToPreview(
    `Field::new("Crate").required(true).error(Some("Invalid name")).build(k)`,
  );
  assert.equal(field.componentId, "field");
  assert.equal(field.props.label, "Crate");
  assert.equal(field.props.error, "Invalid name");
});

test("parseRustToPreview reports syntax errors and unknown enum warnings without crashing", () => {
  const broken = parseRustToPreview(`
pub fn demo(k: &Kit) {
    Button::new("Unclosed
        .variant(ButtonVariant::NeonPink)
        .build(k)
`);
  assert.equal(broken.componentId, "button");
  assert.ok(broken.diagnostics.some((d) => d.severity === "error"));
  assert.ok(broken.diagnostics.some((d) => d.severity === "warning"));
  assert.equal(broken.props.variant, "contrast"); // falls back safely
});

test("parseRustToPreview detects web wasm_bindgen target", () => {
  const parsed = parseRustToPreview(`
#[wasm_bindgen(start)]
pub fn start_web() {
    Switch::new(false).label("Live reload").build(&k)
}
`);
  assert.equal(parsed.componentId, "switch");
  assert.equal(parsed.detectedPlatform, "web");
  assert.equal(parsed.props.checked, false);
  assert.equal(parsed.props.label, "Live reload");
});
