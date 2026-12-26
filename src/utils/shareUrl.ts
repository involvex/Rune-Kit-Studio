import { getComponentById } from "../data/components";
import { KitPreset, PlatformTarget } from "../types/rune";
import { sanitizeCrateName } from "./rustGenerator";

export interface ShareableExportConfig {
  projectName: string;
  version: string;
  kit: KitPreset;
  targets: PlatformTarget[];
  componentIds: string[];
  includeGalleryExample: boolean;
}

const VALID_KITS = new Set<KitPreset>(["neutral", "opencode", "palette"]);
const VALID_TARGETS = new Set<PlatformTarget>(["desktop", "android", "web"]);

export function buildShareQueryString(config: ShareableExportConfig): string {
  const params = new URLSearchParams();
  params.set("view", "export");
  params.set("name", sanitizeCrateName(config.projectName));
  params.set("v", config.version.trim() || "0.1.0");
  params.set("kit", VALID_KITS.has(config.kit) ? config.kit : "opencode");

  const safeTargets = Array.from(
    new Set(config.targets.filter((t) => VALID_TARGETS.has(t))),
  );
  params.set(
    "targets",
    (safeTargets.length > 0 ? safeTargets : ["desktop"]).join(","),
  );

  const safeComponents = Array.from(
    new Set(config.componentIds.filter((id) => Boolean(getComponentById(id)))),
  );
  params.set("components", safeComponents.join(","));
  params.set("gallery", config.includeGalleryExample ? "1" : "0");

  return `?${params.toString()}`;
}

export function buildShareUrl(
  baseUrl: string,
  config: ShareableExportConfig,
): string {
  const query = buildShareQueryString(config);
  try {
    const parsed = new URL(baseUrl);
    return `${parsed.origin}${parsed.pathname}${query}${parsed.hash}`;
  } catch {
    const cleanBase = baseUrl.split("?")[0].split("#")[0] || "/";
    return `${cleanBase}${query}`;
  }
}

export function parseShareQueryString(
  search: string,
): Partial<ShareableExportConfig> | null {
  const normalized = search.startsWith("?") ? search.slice(1) : search;
  if (!normalized.trim()) return null;

  const params = new URLSearchParams(normalized);
  const hasRelevantParam =
    params.get("view") === "export" ||
    params.has("kit") ||
    params.has("targets") ||
    params.has("components") ||
    params.has("name");

  if (!hasRelevantParam) return null;

  const result: Partial<ShareableExportConfig> = {};

  if (params.has("name")) {
    const rawName = params.get("name") ?? "";
    if (rawName.trim()) {
      result.projectName = sanitizeCrateName(rawName);
    }
  }

  if (params.has("v")) {
    const rawVersion = (params.get("v") ?? "").trim();
    if (rawVersion) {
      result.version = rawVersion;
    }
  }

  if (params.has("kit")) {
    const rawKit = (params.get("kit") ?? "").trim() as KitPreset;
    if (VALID_KITS.has(rawKit)) {
      result.kit = rawKit;
    }
  }

  if (params.has("targets")) {
    const parsedTargets = Array.from(
      new Set(
        (params.get("targets") ?? "")
          .split(",")
          .map((item) => item.trim() as PlatformTarget)
          .filter((item) => VALID_TARGETS.has(item)),
      ),
    );
    if (parsedTargets.length > 0) {
      result.targets = parsedTargets;
    }
  }

  if (params.has("components")) {
    const rawComponents = (params.get("components") ?? "").trim();
    result.componentIds = rawComponents
      ? Array.from(
          new Set(
            rawComponents
              .split(",")
              .map((id) => id.trim())
              .filter((id) => Boolean(getComponentById(id))),
          ),
        )
      : [];
  }

  if (params.has("gallery")) {
    const rawGallery = (params.get("gallery") ?? "").trim();
    if (rawGallery === "0" || rawGallery === "false") {
      result.includeGalleryExample = false;
    } else if (rawGallery === "1" || rawGallery === "true") {
      result.includeGalleryExample = true;
    }
  }

  return result;
}
