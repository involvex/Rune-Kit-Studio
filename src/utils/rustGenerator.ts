import { getComponentById, getDefaultProps } from "../data/components";
import { KIT_PRESETS } from "../data/tokens";
import {
  ComponentDoc,
  CustomTokenState,
  ExportOptions,
  GeneratedFile,
  KitPreset,
  PlatformTarget,
  ThemeMode,
} from "../types/rune";

export function sanitizeCrateName(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!cleaned) return "my-rune-app";
  if (/^[0-9]/.test(cleaned)) return `app-${cleaned}`;
  return cleaned;
}

export function crateModuleIdent(crateName: string): string {
  return sanitizeCrateName(crateName).replace(/-/g, "_");
}

export function componentFileStem(componentId: string): string {
  return componentId.replace(/-/g, "_");
}

export function generateHeadlessCommand(
  component: ComponentDoc,
  theme: ThemeMode,
  kit: KitPreset,
  storySuffix?: string,
): string {
  const suffix = storySuffix || component.stories[0]?.sceneSuffix || "default";
  const sceneId = `${component.scenePrefix}--${suffix}`;
  return `cargo run -p kit-gallery -- --scene ${sceneId} --snap target/${component.id}.png --theme ${theme} --kit ${kit} --size 720x320`;
}

export function generateComponentSnippet(
  component: ComponentDoc,
  props: Record<string, string | boolean | number>,
  platform: PlatformTarget,
  kit: KitPreset,
  theme: ThemeMode,
  accentHex?: string,
): string {
  const coreSnippet = component.buildSnippet(props, {
    platform,
    kit,
    theme,
    accentHex,
  });
  const kitCtor =
    kit === "neutral"
      ? `Kit::neutral_${theme}()`
      : kit === "opencode"
        ? `Kit::opencode_${theme}()`
        : `crate::theme::custom_kit(ThemeMode::${theme === "dark" ? "Dark" : "Light"})`;

  const targetWrapper =
    platform === "desktop"
      ? `// Desktop entry (macOS / Windows / Linux via wgpu)\npub fn main() -> rune::Result<()> {\n    rune::run(AppState::default(), |s, _cx| {\n        let k = ${kitCtor};\n        render_view(s, &k)\n    })\n}`
      : platform === "android"
        ? `// Android entry (CDYLIB via NDK & wgpu Vulkan)\n#[cfg(target_os = "android")]\n#[no_mangle]\npub fn android_main(app: rune::android::AndroidApp) {\n    rune::android::run(app, AppState::default(), |s, _cx| {\n        let k = ${kitCtor};\n        // Enforce 44dp minimum touch target inset padding\n        safe_area(render_view(s, &k))\n    });\n}`
        : `// Web (Wasm) entry (canvas mount via WebGPU / WebGL2)\n#[cfg(target_arch = "wasm32")]\n#[wasm_bindgen::prelude::wasm_bindgen(start)]\npub fn start_web() {\n    rune::web::mount("#rune-canvas", AppState::default(), |s, _cx| {\n        let k = ${kitCtor};\n        render_view(s, &k)\n    });\n}`;

  return `${coreSnippet}\n\n${targetWrapper}`;
}

export function generateCargoToml(
  projectName: string,
  version: string,
  targets: PlatformTarget[],
  componentIds: string[],
  kit: KitPreset,
): string {
  const pkgName = sanitizeCrateName(projectName);
  const libName = crateModuleIdent(pkgName);
  const safeVersion = version.trim() || "0.1.0";
  const effectiveTargets =
    targets.length > 0 ? targets : (["desktop"] as PlatformTarget[]);

  const featureSet = new Set<string>();
  for (const id of componentIds) {
    const doc = getComponentById(id);
    if (doc?.cargoFeature) featureSet.add(doc.cargoFeature);
  }
  const featuresList = Array.from(featureSet).sort();
  const runeKitDep =
    featuresList.length > 0
      ? `rune-kit = { git = "https://github.com/anomalyco/rune", branch = "dev", features = [${featuresList.map((f) => `"${f}"`).join(", ")}] }`
      : `rune-kit = { git = "https://github.com/anomalyco/rune", branch = "dev" }`;

  const crateTypes: string[] = ['"rlib"'];
  if (
    effectiveTargets.includes("android") ||
    effectiveTargets.includes("web")
  ) {
    crateTypes.push('"cdylib"');
  }

  const lines = [
    `[package]`,
    `name = "${pkgName}"`,
    `version = "${safeVersion}"`,
    `edition = "2021"`,
    `description = "Cross-platform UI app generated with RuneKit Studio (${kit} kit)"`,
    ``,
    `[lib]`,
    `name = "${libName}"`,
    `crate-type = [${crateTypes.join(", ")}]`,
    ``,
  ];

  if (effectiveTargets.includes("desktop")) {
    lines.push(`[[bin]]`, `name = "${pkgName}"`, `path = "src/main.rs"`, ``);
  }

  lines.push(
    `[dependencies]`,
    `rune = { git = "https://github.com/anomalyco/rune", branch = "dev" }`,
    runeKitDep,
    ``,
  );

  if (effectiveTargets.includes("web")) {
    lines.push(
      `[target.'cfg(target_arch = "wasm32")'.dependencies]`,
      `wasm-bindgen = "0.2"`,
      `console_error_panic_hook = "0.1"`,
      ``,
    );
  }

  if (effectiveTargets.includes("android")) {
    lines.push(
      `[target.'cfg(target_os = "android")'.dependencies]`,
      `android-activity = { version = "0.6", features = ["native-activity"] }`,
      ``,
    );
  }

  return lines.join("\n").trimEnd() + "\n";
}

export function generateThemeRust(
  tokens: CustomTokenState,
  kitPreset?: KitPreset,
): string {
  const baseKey = kitPreset || tokens.kitBase;
  const preset = KIT_PRESETS[baseKey];
  const rSm = Math.max(0, Math.round(preset.radiusSm * tokens.radiusScale));
  const rMd = Math.max(0, Math.round(preset.radiusMd * tokens.radiusScale));
  const rLg = Math.max(0, Math.round(preset.radiusLg * tokens.radiusScale));
  const spring =
    tokens.motionProfile === "snappy"
      ? "Spring::new(480.0, 38.0)"
      : tokens.motionProfile === "balanced"
        ? "Spring::new(380.0, 32.0)"
        : "Spring::new(260.0, 24.0)";
  const shadow =
    tokens.elevationDepth === "flat"
      ? "Elevation::flat()"
      : tokens.elevationDepth === "subtle"
        ? "Elevation::subtle()"
        : "Elevation::elevated()";

  const lightAccent =
    baseKey === "palette" || tokens.surfaceLight
      ? tokens.accentHex
      : preset.accentLight;
  const darkAccent =
    baseKey === "palette" || tokens.surfaceDark
      ? tokens.accentHex
      : preset.accentDark;

  const lightCanvas = tokens.canvasLight || preset.canvasLight;
  const lightSurface = tokens.surfaceLight || preset.surfaceLight;
  const lightBorder = tokens.borderLight || preset.borderLight;
  const lightText = tokens.textLight || preset.textLight;
  const lightMuted = tokens.mutedLight || preset.mutedLight;

  const darkCanvas = tokens.canvasDark || preset.canvasDark;
  const darkSurface = tokens.surfaceDark || preset.surfaceDark;
  const darkBorder = tokens.borderDark || preset.borderDark;
  const darkText = tokens.textDark || preset.textDark;
  const darkMuted = tokens.mutedDark || preset.mutedDark;

  return `use rune::Color;
use rune_kit::{Elevation, Kit, Motion, Palette, Radius, Spring, TypeScale};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ThemeMode {
    Light,
    Dark,
}

/// Builds the configured \`${baseKey}\` design-system Kit for runtime theme switching.
pub fn custom_kit(mode: ThemeMode) -> Kit {
    let palette = match mode {
        ThemeMode::Light => Palette {
            canvas: Color::hex("${lightCanvas}"),
            surface: Color::hex("${lightSurface}"),
            border: Color::hex("${lightBorder}"),
            text: Color::hex("${lightText}"),
            text_muted: Color::hex("${lightMuted}"),
            accent: Color::hex("${lightAccent}"),
        },
        ThemeMode::Dark => Palette {
            canvas: Color::hex("${darkCanvas}"),
            surface: Color::hex("${darkSurface}"),
            border: Color::hex("${darkBorder}"),
            text: Color::hex("${darkText}"),
            text_muted: Color::hex("${darkMuted}"),
            accent: Color::hex("${darkAccent}"),
        },
    };

    Kit {
        palette,
        radius: Radius {
            sm: ${rSm}.0,
            md: ${rMd}.0,
            lg: ${rLg}.0,
        },
        elevation: ${shadow},
        motion: Motion {
            spring: ${spring},
            duration_ms: ${tokens.motionProfile === "snappy" ? 140 : tokens.motionProfile === "balanced" ? 190 : 260},
        },
        type_scale: TypeScale::scaled(${tokens.fontScale.toFixed(2)}),
    }
}
`;
}

export function generateExportBundle(options: ExportOptions): GeneratedFile[] {
  const pkgName = sanitizeCrateName(options.projectName);
  const modIdent = crateModuleIdent(pkgName);
  const targets =
    options.targets.length > 0
      ? options.targets
      : (["desktop"] as PlatformTarget[]);
  const uniqueIds = Array.from(new Set(options.componentIds));
  const selectedDocs = uniqueIds
    .map((id) => getComponentById(id))
    .filter((d): d is ComponentDoc => Boolean(d));

  const files: GeneratedFile[] = [];

  files.push({
    path: "Cargo.toml",
    language: "toml",
    description:
      "Workspace crate manifest configured for selected targets and rune-kit features.",
    content: generateCargoToml(
      pkgName,
      options.version,
      targets,
      uniqueIds,
      options.kit,
    ),
  });

  files.push({
    path: "src/theme.rs",
    language: "rust",
    description:
      "Semantic Kit design token implementation for light and dark themes.",
    content: generateThemeRust(options.customTokens, options.kit),
  });

  // Individual component modules
  const modExports: string[] = [];
  const viewChildren: string[] = [];

  for (const doc of selectedDocs) {
    const stem = componentFileStem(doc.id);
    modExports.push(`pub mod ${stem};`);
    const defaults = getDefaultProps(doc);
    const snippet = doc.buildSnippet(defaults, {
      platform: targets[0],
      kit: options.kit,
      theme: options.theme,
      accentHex: options.customTokens.accentHex,
    });
    files.push({
      path: `src/components/${stem}.rs`,
      language: "rust",
      description: `Generated ${doc.name} module matching ${doc.sourceFile}.`,
      content: `// Generated by RuneKit Studio for anomalyco/rune (${doc.modulePath})\n\nuse crate::AppState;\n\n${snippet}\n`,
    });
    viewChildren.push(
      `        .child(col().gap(8.0)\n            .child(text("${doc.name}").bold())\n            .child(text("${doc.summary}").color(k.palette.text_muted)))`,
    );
  }

  files.push({
    path: "src/components/mod.rs",
    language: "rust",
    description:
      "Module registry re-exporting all generated rune-kit components.",
    content:
      modExports.length > 0
        ? modExports.join("\n") + "\n"
        : `// Add components from RuneKit Studio to generate modules here.\n`,
  });

  // Shared src/lib.rs with optional Android & Web entrypoints
  const androidBlock = targets.includes("android")
    ? `
#[cfg(target_os = "android")]
#[no_mangle]
pub fn android_main(app: rune::android::AndroidApp) {
    rune::android::run(app, AppState::default(), view);
}
`
    : "";

  const webBlock = targets.includes("web")
    ? `
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen(start)]
pub fn start_web() {
    console_error_panic_hook::set_once();
    rune::web::mount("#rune-canvas", AppState::default(), view);
}
`
    : "";

  files.push({
    path: "src/lib.rs",
    language: "rust",
    description:
      "Shared reactive State, pure view() function, and mobile/web entrypoints.",
    content: `pub mod components;
pub mod theme;

use rune::prelude::*;
use rune_kit::{Button, ButtonVariant};
use theme::{custom_kit, ThemeMode};

#[derive(Default)]
pub struct AppState {
    pub dark_mode: bool,
    pub crate_name: String,
    pub notes: String,
    pub package_name: String,
    pub package_error: Option<String>,
    pub enable_cli: bool,
    pub gpu_accel: bool,
    pub target: String,
    pub query: String,
    pub active_tab: usize,
    pub export_open: bool,
}

impl AppState {
    pub fn commit_changes(&mut self) {}
    pub fn open_logs(&mut self) {}
    pub fn run_export(&mut self) { self.export_open = false; }
    pub fn dismiss_toast(&mut self, _id: u64) {}
    pub fn toggle_theme(&mut self) { self.dark_mode = !self.dark_mode; }
}

pub fn view(s: &AppState, _cx: &mut Cx<AppState>) -> El<AppState> {
    let mode = if s.dark_mode { ThemeMode::Dark } else { ThemeMode::Light };
    let k = custom_kit(mode);

    col().gap(20.0).p(28.0).bg(k.palette.canvas).grow(1.0)
        .child(
            row().justify_between().items_center()
                .child(text("${pkgName}").size(22.0).bold().color(k.palette.text))
                .child(
                    Button::new(if s.dark_mode { "Light mode" } else { "Dark mode" })
                        .variant(ButtonVariant::Secondary)
                        .on_press(|s: &mut AppState| s.toggle_theme())
                        .build(&k)
                )
        )
${
  viewChildren.length > 0
    ? viewChildren.join("\n")
    : `        .child(text("Ready to build with Rune UI.").color(k.palette.text_muted))`
}
}
${androidBlock}${webBlock}`,
  });

  if (targets.includes("desktop")) {
    files.push({
      path: "src/main.rs",
      language: "rust",
      description:
        "Native desktop entry point supporting headless --snap CLI automatically.",
      content: `use ${modIdent}::{view, AppState};

fn main() -> rune::Result<()> {
    let mut state = AppState::default();
    state.dark_mode = ${options.theme === "dark"};
    rune::run(state, view)
}
`,
    });

    files.push({
      path: ".cargo/config.toml",
      language: "toml",
      description:
        "Cargo workspace aliases and wgpu build defaults for native desktop targets.",
      content: `[alias]
run-desktop = "run --bin ${pkgName}"
snap = "run --example gallery -- --snap target/preview.png --theme ${options.theme}"

[env]
RUST_LOG = "info,${modIdent}=debug"
`,
    });

    files.push({
      path: "scripts/build-desktop.sh",
      language: "bash",
      description:
        "Shell script to build the native desktop binary and verify headless snapshot rendering.",
      content: `#!/usr/bin/env bash
set -euo pipefail

cargo build --release --bin ${pkgName}
${options.includeGalleryExample ? `cargo run --example gallery -- --snap target/preview.png --theme ${options.theme}\n` : ""}`,
    });
  }

  if (options.includeGalleryExample) {
    const first = selectedDocs[0];
    files.push({
      path: "examples/gallery.rs",
      language: "rust",
      description:
        "Headless-ready component showcase matching anomalyco/rune/examples/kit-gallery.",
      content: `use ${modIdent}::{view, AppState};

fn main() -> rune::Result<()> {
    // Run headlessly:
    // cargo run --example gallery -- --snap target/preview.png --theme ${options.theme}${first ? ` --scene ${first.scenePrefix}--default` : ""}
    rune::run(AppState::default(), view)
}
`,
    });
  }

  if (targets.includes("android")) {
    files.push({
      path: "android/AndroidManifest.xml",
      language: "html",
      description:
        "Android NativeActivity manifest wired to your compiled cdylib library.",
      content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="dev.runekit.${modIdent}">
    <uses-feature android:glEsVersion="0x00030000" android:required="true" />
    <application
        android:label="${pkgName}"
        android:hasCode="false">
        <activity
            android:name="android.app.NativeActivity"
            android:configChanges="orientation|keyboardHidden|screenSize"
            android:exported="true">
            <meta-data
                android:name="android.app.lib_name"
                android:value="${modIdent}" />
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`,
    });

    files.push({
      path: "android/build.gradle.kts",
      language: "markdown",
      description:
        "Gradle template referencing cargo-ndk arm64-v8a native libraries.",
      content: `plugins {
    id("com.android.application") version "8.7.0"
}

android {
    namespace = "dev.runekit.${modIdent}"
    compileSdk = 35

    defaultConfig {
        applicationId = "dev.runekit.${modIdent}"
        minSdk = 26
        targetSdk = 35
        versionName = "${options.version || "0.1.0"}"
        ndk {
            abiFilters += listOf("arm64-v8a", "x86_64")
        }
    }

    sourceSets["main"].jniLibs.srcDirs("src/main/jniLibs")
}
`,
    });

    files.push({
      path: "scripts/build-android.sh",
      language: "bash",
      description:
        "Builds the Android Vulkan cdylib into android/src/main/jniLibs.",
      content: `#!/usr/bin/env bash
set -euo pipefail

cargo ndk -t arm64-v8a -o android/src/main/jniLibs build --release
`,
    });
  }

  if (targets.includes("web")) {
    files.push({
      path: "index.html",
      language: "html",
      description:
        "WebAssembly host document mounting the Rune WebGPU/WebGL2 canvas.",
      content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${pkgName} — Rune UI</title>
    <style>
      html, body, #rune-canvas { margin: 0; width: 100%; height: 100%; overflow: hidden; }
    </style>
  </head>
  <body>
    <canvas id="rune-canvas"></canvas>
    <script type="module">
      import init from './pkg/${modIdent}.js';
      init();
    </script>
  </body>
</html>
`,
    });

    files.push({
      path: "scripts/build-web.sh",
      language: "bash",
      description:
        "Compiles the crate to WebAssembly via wasm-pack for static hosting.",
      content: `#!/usr/bin/env bash
set -euo pipefail

wasm-pack build --target web --out-dir pkg --release
`,
    });
  }

  const runCmds: string[] = [];
  if (targets.includes("desktop")) {
    runCmds.push(`# Run Desktop (native wgpu)\ncargo run`);
    if (options.includeGalleryExample) {
      runCmds.push(
        `# Render headless PNG snapshot\ncargo run --example gallery -- --snap target/gallery.png --theme ${options.theme}`,
      );
    }
  }
  if (targets.includes("web")) {
    runCmds.push(
      `# Build WebAssembly bundle\nwasm-pack build --target web --out-dir pkg`,
    );
  }
  if (targets.includes("android")) {
    runCmds.push(
      `# Build Android native library\ncargo ndk -t arm64-v8a build --release`,
    );
  }

  files.push({
    path: "README.md",
    language: "markdown",
    description: "Project setup and cross-platform build instructions.",
    content: `# ${pkgName}

Generated with **RuneKit Studio** for [\`anomalyco/rune\`](https://github.com/anomalyco/rune) (\`rune-kit\`).

## Targets
${targets.map((t) => `- ${t === "desktop" ? "Desktop (macOS / Windows / Linux)" : t === "android" ? "Android (NDK / wgpu Vulkan)" : "Web (Wasm / WebGPU)"}`).join("\n")}

## Included Components (${selectedDocs.length})
${selectedDocs.map((d) => `- \`${d.name}\` (\`${d.modulePath}\`)`).join("\n") || "- None yet"}

## Quick Start

\`\`\`bash
${runCmds.join("\n\n")}
\`\`\`
`,
  });

  return files;
}

export interface ArchiveSummary {
  fileCount: number;
  totalBytes: number;
  formattedSize: string;
  platformTemplateCount: number;
}

export function summarizeArchive(files: GeneratedFile[]): ArchiveSummary {
  const encoder = new TextEncoder();
  const totalBytes = files.reduce(
    (sum, f) => sum + encoder.encode(f.content).length,
    0,
  );
  const formattedSize =
    totalBytes < 1024
      ? `${totalBytes} B`
      : `${(totalBytes / 1024).toFixed(1)} KB`;
  const platformTemplateCount = files.filter(
    (f) =>
      f.path.startsWith("android/") ||
      f.path.startsWith("scripts/") ||
      f.path === ".cargo/config.toml" ||
      f.path === "index.html",
  ).length;
  return {
    fileCount: files.length,
    totalBytes,
    formattedSize,
    platformTemplateCount,
  };
}
