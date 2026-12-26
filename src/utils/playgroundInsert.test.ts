import test from "node:test";
import assert from "node:assert/strict";
import { getComponentById, getDefaultProps } from "../data/components";
import {
  extractImportsAndBody,
  insertComponentIntoRustCode,
  mergeRuneKitImports,
} from "./playgroundInsert";
import { detectSyntaxDiagnostics } from "./rustParser";

test("extractImportsAndBody separates rune_kit symbols from Rust body", () => {
  const snippet = `use rune::prelude::*;
use rune_kit::{Button, ButtonVariant, Kit};

pub fn action_button(k: &Kit) -> El<AppState> {
    Button::new("Save").build(k)
}`;
  const parsed = extractImportsAndBody(snippet);
  assert.deepEqual(parsed.symbols, ["Button", "ButtonVariant", "Kit"]);
  assert.ok(parsed.body.startsWith("pub fn action_button"));
  assert.ok(!parsed.body.includes("use rune_kit"));
});

test("mergeRuneKitImports merges new symbols alphabetically without duplicates", () => {
  const initial = `use rune::prelude::*;
use rune_kit::{Button, Kit};

pub fn main() {}`;
  const merged = mergeRuneKitImports(initial, ["Badge", "Kit", "Tone"]);
  assert.deepEqual(merged.addedSymbols, ["Badge", "Tone"]);
  assert.ok(
    merged.code.includes("use rune_kit::{Badge, Button, Kit, Tone};"),
  );
});

test("insertComponentIntoRustCode preserves existing component, merges imports, and stays syntactically valid", () => {
  const button = getComponentById("button")!;
  const badge = getComponentById("badge")!;
  const ctx = { platform: "desktop" as const, kit: "opencode" as const, theme: "light" as const };

  const initialCode = `${button.buildSnippet(getDefaultProps(button), ctx)}

// Desktop entry (macOS / Windows / Linux via wgpu)
pub fn main() -> rune::Result<()> {
    rune::run(AppState::default(), |s, _cx| {
        let k = Kit::opencode_light();
        render_view(s, &k)
    })
}`;

  const result = insertComponentIntoRustCode(
    initialCode,
    badge,
    getDefaultProps(badge),
    ctx,
  );

  assert.equal(result.insertedComponentId, "badge");
  assert.ok(result.code.includes("Button::new("));
  assert.ok(result.code.includes("Badge::new("));
  assert.ok(result.code.includes("use rune_kit::{Badge, Button, ButtonSize, ButtonVariant, Kit, Tone};"));
  assert.ok(
    result.code.indexOf("Badge::new(") < result.code.indexOf("pub fn main()"),
  );
  assert.deepEqual(detectSyntaxDiagnostics(result.code), []);
});

test("insertComponentIntoRustCode deduplicates builder function names on repeated inserts", () => {
  const card = getComponentById("card")!;
  const ctx = { platform: "web" as const, kit: "neutral" as const, theme: "dark" as const };
  const initialCode = card.buildSnippet(getDefaultProps(card), ctx);

  const first = insertComponentIntoRustCode(
    initialCode,
    card,
    getDefaultProps(card),
    ctx,
  );
  assert.equal(first.functionName, "summary_card_2");
  assert.ok(first.code.includes("pub fn summary_card(k: &Kit)"));
  assert.ok(first.code.includes("pub fn summary_card_2(k: &Kit)"));
});
