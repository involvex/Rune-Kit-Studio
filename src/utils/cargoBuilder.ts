import { getComponentById } from "../data/components";
import { PlatformTarget } from "../types/rune";

export type DependencySource = "git" | "path" | "workspace";
export type DependencyFormat = "crate" | "workspace-root";

export interface RuneKitFeatureInfo {
  id: "fuzzy" | "shell" | "table" | "tree";
  label: string;
  description: string;
}

export const RUNE_KIT_FEATURES: RuneKitFeatureInfo[] = [
  {
    id: "fuzzy",
    label: "fuzzy",
    description: "Enables fuzzy matching for Combobox filtering",
  },
  {
    id: "shell",
    label: "shell",
    description: "Enables SplitView and resizable pane layout primitives",
  },
  {
    id: "table",
    label: "table",
    description: "Enables sortable DataTable and column virtualizer",
  },
  {
    id: "tree",
    label: "tree",
    description: "Enables expandable TreeView directory widgets",
  },
];

export interface CargoBuilderOptions {
  source: DependencySource;
  format: DependencyFormat;
  targets: PlatformTarget[];
  features: string[];
  gitBranch?: string;
  localPathPrefix?: string;
  includeTargetHelpers?: boolean;
  includeDefaultFeatures?: boolean;
}

export interface CargoDependencyResult {
  toml: string;
  depCount: number;
  requiredByQueue: string[];
  targetSections: string[];
}

export function deriveFeaturesFromComponents(componentIds: string[]): string[] {
  const set = new Set<string>();
  for (const id of componentIds) {
    const doc = getComponentById(id);
    if (doc?.cargoFeature) {
      set.add(doc.cargoFeature);
    }
  }
  return Array.from(set).sort();
}

function normalizePathPrefix(raw?: string): string {
  const trimmed = (raw || "../rune").trim().replace(/\/+$/, "");
  return trimmed || "../rune";
}

function formatRuneKitSpec(
  source: DependencySource,
  features: string[],
  branch: string,
  pathPrefix: string,
  includeDefaultFeatures: boolean,
): string {
  const parts: string[] = [];

  if (source === "workspace") {
    parts.push("workspace = true");
  } else if (source === "path") {
    parts.push(`path = "${pathPrefix}/crates/rune-kit"`);
  } else {
    parts.push(`git = "https://github.com/anomalyco/rune"`);
    parts.push(`branch = "${branch}"`);
  }

  if (!includeDefaultFeatures) {
    parts.push("default-features = false");
  }

  if (features.length > 0) {
    const sorted = Array.from(new Set(features)).sort();
    parts.push(`features = [${sorted.map((f) => `"${f}"`).join(", ")}]`);
  }

  return `{ ${parts.join(", ")} }`;
}

function formatCoreRuneSpec(
  source: DependencySource,
  branch: string,
  pathPrefix: string,
): string {
  if (source === "workspace") {
    return "{ workspace = true }";
  }
  if (source === "path") {
    return `{ path = "${pathPrefix}/crates/rune" }`;
  }
  return `{ git = "https://github.com/anomalyco/rune", branch = "${branch}" }`;
}

export function buildCargoDependencies(
  options: CargoBuilderOptions,
): CargoDependencyResult {
  const targets =
    options.targets.length > 0
      ? options.targets
      : (["desktop"] as PlatformTarget[]);
  const branch = (options.gitBranch || "dev").trim() || "dev";
  const pathPrefix = normalizePathPrefix(options.localPathPrefix);
  const features = Array.from(new Set(options.features)).sort();
  const includeHelpers = options.includeTargetHelpers ?? true;
  const includeDefaultFeatures = options.includeDefaultFeatures ?? true;

  const isRootWorkspace = options.format === "workspace-root";
  const effectiveSource: DependencySource =
    isRootWorkspace && options.source === "workspace" ? "git" : options.source;

  const lines: string[] = [];
  const targetSections: string[] = [];
  let depCount = 2; // rune + rune-kit

  if (isRootWorkspace) {
    lines.push("[workspace]");
    lines.push('resolver = "2"');
    lines.push('members = ["apps/my-rune-app"]');
    lines.push("");
    lines.push("[workspace.dependencies]");
    lines.push(
      `rune = ${formatCoreRuneSpec(effectiveSource, branch, pathPrefix)}`,
    );
    lines.push(
      `rune-kit = ${formatRuneKitSpec(effectiveSource, features, branch, pathPrefix, includeDefaultFeatures)}`,
    );

    if (targets.includes("desktop")) {
      targetSections.push("Desktop");
      if (includeHelpers) {
        lines.push('wgpu = "24"');
        depCount += 1;
      }
    }
    if (targets.includes("android")) {
      targetSections.push("Android");
      lines.push(
        'android-activity = { version = "0.6", features = ["native-activity"] }',
      );
      depCount += 1;
      if (includeHelpers) {
        lines.push('jni = "0.21"');
        depCount += 1;
      }
    }
    if (targets.includes("web")) {
      targetSections.push("Web");
      lines.push('wasm-bindgen = "0.2"');
      lines.push('console_error_panic_hook = "0.1"');
      depCount += 2;
      if (includeHelpers) {
        lines.push('wasm-bindgen-futures = "0.4"');
        lines.push(
          'web-sys = { version = "0.3", features = ["Window", "Document", "HtmlCanvasElement"] }',
        );
        depCount += 2;
      }
    }

    lines.push("");
    lines.push("# In your member crate Cargo.toml:");
    lines.push("# [dependencies]");
    lines.push("# rune.workspace = true");
    lines.push("# rune-kit.workspace = true");
  } else {
    if (targets.includes("android") || targets.includes("web")) {
      lines.push("[lib]");
      lines.push('crate-type = ["rlib", "cdylib"]');
      lines.push("");
    }

    lines.push("[dependencies]");
    lines.push(
      `rune = ${formatCoreRuneSpec(effectiveSource, branch, pathPrefix)}`,
    );
    lines.push(
      `rune-kit = ${formatRuneKitSpec(effectiveSource, features, branch, pathPrefix, includeDefaultFeatures)}`,
    );

    if (targets.includes("desktop")) {
      targetSections.push("Desktop");
      lines.push("");
      lines.push(
        '[target.\'cfg(not(any(target_os = "android", target_arch = "wasm32")))\'.dependencies]',
      );
      if (includeHelpers) {
        lines.push('wgpu = "24"');
        depCount += 1;
      } else {
        lines.push("# Native wgpu backend is re-exported directly by rune");
      }
    }

    if (targets.includes("android")) {
      targetSections.push("Android");
      lines.push("");
      lines.push("[target.'cfg(target_os = \"android\")'.dependencies]");
      lines.push(
        effectiveSource === "workspace"
          ? "android-activity = { workspace = true }"
          : 'android-activity = { version = "0.6", features = ["native-activity"] }',
      );
      depCount += 1;
      if (includeHelpers) {
        lines.push(
          effectiveSource === "workspace"
            ? "jni = { workspace = true }"
            : 'jni = "0.21"',
        );
        depCount += 1;
      }
    }

    if (targets.includes("web")) {
      targetSections.push("Web");
      lines.push("");
      lines.push("[target.'cfg(target_arch = \"wasm32\")'.dependencies]");
      lines.push(
        effectiveSource === "workspace"
          ? "wasm-bindgen = { workspace = true }"
          : 'wasm-bindgen = "0.2"',
      );
      lines.push(
        effectiveSource === "workspace"
          ? "console_error_panic_hook = { workspace = true }"
          : 'console_error_panic_hook = "0.1"',
      );
      depCount += 2;
      if (includeHelpers) {
        lines.push(
          effectiveSource === "workspace"
            ? "wasm-bindgen-futures = { workspace = true }"
            : 'wasm-bindgen-futures = "0.4"',
        );
        lines.push(
          effectiveSource === "workspace"
            ? "web-sys = { workspace = true }"
            : 'web-sys = { version = "0.3", features = ["Window", "Document", "HtmlCanvasElement"] }',
        );
        depCount += 2;
      }
    }
  }

  return {
    toml: lines.join("\n").trimEnd() + "\n",
    depCount,
    requiredByQueue: features,
    targetSections,
  };
}
