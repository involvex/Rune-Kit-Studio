import test from "node:test";
import assert from "node:assert/strict";
import { getComponentById } from "../data/components";
import {
  contrastRatio,
  evaluateA11yChecks,
  getKeyboardChecklist,
  relativeLuminance,
} from "./testingChecks";

test("relativeLuminance and contrastRatio match WCAG standards", () => {
  assert.equal(relativeLuminance("#000000"), 0);
  assert.equal(relativeLuminance("#FFFFFF"), 1);
  assert.equal(contrastRatio("#000000", "#FFFFFF"), 21);
  assert.equal(contrastRatio("#FFFFFF", "#FFFFFF"), 1);
  assert.ok(contrastRatio("#0F172A", "#FFFFFF") >= 15);
});

test("evaluateA11yChecks flags desktop-only component on compact mobile width", () => {
  const splitView = getComponentById("split-view")!;
  const checks = evaluateA11yChecks(
    splitView,
    "opencode",
    "dark",
    "#D9480F",
    360,
    1,
  );
  const touchCheck = checks.find((c) => c.id === "touch-target")!;
  assert.equal(touchCheck.status, "warn");

  const button = getComponentById("button")!;
  const btnChecks = evaluateA11yChecks(
    button,
    "opencode",
    "light",
    "#D9480F",
    360,
    1,
  );
  assert.equal(btnChecks.find((c) => c.id === "touch-target")!.status, "pass");
  assert.equal(btnChecks.find((c) => c.id === "body-contrast")!.status, "pass");
});

test("evaluateA11yChecks warns when large text scale meets narrow 360px viewport", () => {
  const button = getComponentById("button")!;
  const checks = evaluateA11yChecks(
    button,
    "neutral",
    "light",
    undefined,
    360,
    1.3,
  );
  assert.equal(checks.find((c) => c.id === "text-scaling")!.status, "warn");
});

test("getKeyboardChecklist returns tailored keys for role semantics", () => {
  const dialog = getComponentById("dialog")!;
  const dialogKeys = getKeyboardChecklist(dialog).map((k) => k.key);
  assert.ok(dialogKeys.includes("Escape"));
  assert.ok(dialogKeys.includes("Tab"));

  const tabs = getComponentById("tabs")!;
  const tabKeys = getKeyboardChecklist(tabs).map((k) => k.key);
  assert.ok(tabKeys.includes("ArrowRight"));
  assert.ok(tabKeys.includes("ArrowLeft"));

  const sw = getComponentById("switch")!;
  const swKeys = getKeyboardChecklist(sw).map((k) => k.key);
  assert.ok(swKeys.includes(" "));
});
