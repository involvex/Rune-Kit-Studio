export type PlatformTarget = "desktop" | "android" | "web";
export type KitPreset = "neutral" | "opencode" | "palette";
export type ThemeMode = "light" | "dark";
export type NavSection =
  | "components"
  | "playground"
  | "testing"
  | "templates"
  | "tokens"
  | "export"
  | "graph";

export type ComponentCategory =
  | "Actions & Display"
  | "Inputs & Forms"
  | "Feedback & Status"
  | "Overlays & Navigation"
  | "Layout & Shell";

export type PropControlType = "select" | "boolean" | "text" | "number";

export interface PropControl {
  key: string;
  label: string;
  type: PropControlType;
  defaultValue: string | boolean | number;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  step?: number;
  description?: string;
}

export interface ApiRow {
  method: string;
  signature: string;
  defaultValue: string;
  description: string;
}

export interface StoryVariant {
  id: string;
  label: string;
  sceneSuffix: string;
  description: string;
  propsPatch: Record<string, string | boolean | number>;
}

export interface ComponentDoc {
  id: string;
  name: string;
  modulePath: string;
  sourceFile: string;
  category: ComponentCategory;
  scenePrefix: string;
  summary: string;
  description: string;
  platforms: PlatformTarget[];
  cargoFeature?: string;
  a11yRole: string;
  a11yNotes: string;
  propControls: PropControl[];
  apiRows: ApiRow[];
  stories: StoryVariant[];
  sourceExcerpt: string;
  buildSnippet: (
    props: Record<string, string | boolean | number>,
    ctx: SnippetContext,
  ) => string;
}

export interface SnippetContext {
  platform: PlatformTarget;
  kit: KitPreset;
  theme: ThemeMode;
  accentHex?: string;
}

export interface KitTokenSet {
  id: KitPreset;
  label: string;
  description: string;
  accentLight: string;
  accentDark: string;
  surfaceLight: string;
  surfaceDark: string;
  canvasLight: string;
  canvasDark: string;
  borderLight: string;
  borderDark: string;
  textLight: string;
  textDark: string;
  mutedLight: string;
  mutedDark: string;
  radiusSm: number;
  radiusMd: number;
  radiusLg: number;
  shadowStyle: "flat" | "soft" | "crisp";
  motionSpring: string;
}

export interface CustomTokenState {
  kitBase: KitPreset;
  accentHex: string;
  radiusScale: number; // 0 to 1.5 multiplier
  elevationDepth: "flat" | "subtle" | "elevated";
  motionProfile: "snappy" | "balanced" | "relaxed";
  fontScale: number; // 0.9 to 1.15
  themeName?: string;
  surfaceLight?: string;
  surfaceDark?: string;
  canvasLight?: string;
  canvasDark?: string;
  borderLight?: string;
  borderDark?: string;
  textLight?: string;
  textDark?: string;
  mutedLight?: string;
  mutedDark?: string;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  primaryPlatform: PlatformTarget;
  supportedPlatforms: PlatformTarget[];
  kitPreset: KitPreset;
  componentIds: string[];
  codeFile: string;
  rustCode: string;
}

export interface GeneratedFile {
  path: string;
  language: "rust" | "toml" | "html" | "markdown" | "bash";
  content: string;
  description: string;
}

export interface ExportOptions {
  projectName: string;
  version: string;
  kit: KitPreset;
  theme: ThemeMode;
  targets: PlatformTarget[];
  componentIds: string[];
  includeGalleryExample: boolean;
  customTokens: CustomTokenState;
}
