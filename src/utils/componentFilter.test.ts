import test from "node:test";
import assert from "node:assert/strict";
import { RUNE_COMPONENTS } from "../data/components";
import {
  countByPlatform,
  filterAndSortComponents,
  hasActiveFilters,
} from "./componentFilter";

test("filterAndSortComponents filters accurately by platform", () => {
  const android = filterAndSortComponents(RUNE_COMPONENTS, {
    query: "",
    category: "All",
    platform: "android",
  });
  assert.ok(android.length > 0);
  assert.ok(android.every((c) => c.platforms.includes("android")));
  assert.ok(!android.some((c) => c.id === "split-view"));
  assert.ok(!android.some((c) => c.id === "data-table"));
});

test("filterAndSortComponents filters by combined category, platform, and multi-token search", () => {
  const res = filterAndSortComponents(RUNE_COMPONENTS, {
    query: "toggle spring",
    category: "Inputs & Forms",
    platform: "android",
  });
  assert.equal(res.length, 1);
  assert.equal(res[0].id, "switch");
});

test("filterAndSortComponents sorts alphabetically by name", () => {
  const sorted = filterAndSortComponents(RUNE_COMPONENTS, {
    query: "",
    category: "Actions & Display",
    platform: "all",
    sortBy: "name",
  });
  assert.ok(sorted.length >= 2);
  for (let i = 1; i < sorted.length; i++) {
    assert.ok(sorted[i - 1].name.localeCompare(sorted[i].name) <= 0);
  }
});

test("countByPlatform returns exact counts respecting active search and category", () => {
  const counts = countByPlatform(RUNE_COMPONENTS, "", "Layout & Shell");
  assert.equal(counts.all, 3);
  assert.equal(counts.desktop, 3);
  assert.equal(counts.web, 3);
  assert.equal(counts.android, 0);
});

test("hasActiveFilters detects query, category, or platform filtering", () => {
  assert.equal(
    hasActiveFilters({ query: "", category: "All", platform: "all" }),
    false,
  );
  assert.equal(
    hasActiveFilters({ query: "btn", category: "All", platform: "all" }),
    true,
  );
  assert.equal(
    hasActiveFilters({
      query: "",
      category: "Inputs & Forms",
      platform: "all",
    }),
    true,
  );
  assert.equal(
    hasActiveFilters({ query: "", category: "All", platform: "web" }),
    true,
  );
});
