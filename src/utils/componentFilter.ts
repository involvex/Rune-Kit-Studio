import { ComponentCategory, ComponentDoc, PlatformTarget } from "../types/rune";

export type SortOption = "default" | "name" | "category";

export interface ComponentFilterCriteria {
  query: string;
  category: ComponentCategory | "All";
  platform: PlatformTarget | "all";
  sortBy?: SortOption;
}

export function filterAndSortComponents(
  components: ComponentDoc[],
  criteria: ComponentFilterCriteria,
): ComponentDoc[] {
  const tokens = criteria.query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const matched = components.filter((comp) => {
    if (criteria.category !== "All" && comp.category !== criteria.category) {
      return false;
    }
    if (
      criteria.platform !== "all" &&
      !comp.platforms.includes(criteria.platform)
    ) {
      return false;
    }
    if (tokens.length > 0) {
      const haystack = [
        comp.name,
        comp.id,
        comp.category,
        comp.modulePath,
        comp.summary,
        comp.description,
        comp.platforms.join(" "),
        comp.a11yRole,
        comp.cargoFeature ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return tokens.every((tok) => haystack.includes(tok));
    }
    return true;
  });

  if (criteria.sortBy === "name") {
    return [...matched].sort((a, b) => a.name.localeCompare(b.name));
  }
  if (criteria.sortBy === "category") {
    return [...matched].sort(
      (a, b) =>
        a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
    );
  }
  return matched;
}

export function countByPlatform(
  components: ComponentDoc[],
  query: string,
  category: ComponentCategory | "All",
): Record<PlatformTarget | "all", number> {
  return {
    all: filterAndSortComponents(components, {
      query,
      category,
      platform: "all",
    }).length,
    desktop: filterAndSortComponents(components, {
      query,
      category,
      platform: "desktop",
    }).length,
    android: filterAndSortComponents(components, {
      query,
      category,
      platform: "android",
    }).length,
    web: filterAndSortComponents(components, {
      query,
      category,
      platform: "web",
    }).length,
  };
}

export function hasActiveFilters(criteria: ComponentFilterCriteria): boolean {
  return (
    criteria.query.trim().length > 0 ||
    criteria.category !== "All" ||
    criteria.platform !== "all"
  );
}
