import { ComponentCategory, ComponentDoc } from "../types/rune";

export const COMPONENT_CATEGORIES: ComponentCategory[] = [
  "Actions & Display",
  "Inputs & Forms",
  "Feedback & Status",
  "Overlays & Navigation",
  "Layout & Shell",
];

function rustStr(value: unknown, fallback = ""): string {
  const s = typeof value === "string" ? value : fallback;
  return JSON.stringify(s);
}

function variantPascal(val: unknown, fallback = "Primary"): string {
  if (typeof val !== "string" || !val) return fallback;
  return val
    .split(/[-_\s]+/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
}

export const RUNE_COMPONENTS: ComponentDoc[] = [
  // ─── ACTIONS & DISPLAY ───────────────────────────────────────────────
  {
    id: "button",
    name: "Button",
    modulePath: "rune_kit::button",
    sourceFile: "crates/rune-kit/src/button.rs",
    category: "Actions & Display",
    scenePrefix: "ui-button",
    summary:
      "Interactive push button with semantic variants, sizes, loading state, and AccessKit role.",
    description:
      "Primary action control built on rune-headless press semantics. Reads fill, border, radius, and focus ring tokens from the active Kit schema across Desktop, Android, and Web.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Button",
    a11yNotes:
      "Keyboard-activatable with Enter and Space. Automatically announces busy state and disables pointer/key dispatch when loading or disabled.",
    propControls: [
      {
        key: "label",
        label: "Label",
        type: "text",
        defaultValue: "Save changes",
      },
      {
        key: "variant",
        label: "Variant",
        type: "select",
        defaultValue: "contrast",
        options: [
          { value: "contrast", label: "Contrast" },
          { value: "primary", label: "Primary" },
          { value: "secondary", label: "Secondary" },
          { value: "ghost", label: "Ghost" },
          { value: "danger", label: "Danger" },
        ],
      },
      {
        key: "size",
        label: "Size",
        type: "select",
        defaultValue: "md",
        options: [
          { value: "sm", label: "Small (sm)" },
          { value: "md", label: "Medium (md)" },
          { value: "lg", label: "Large (lg)" },
        ],
      },
      {
        key: "withIcon",
        label: "Leading Icon",
        type: "boolean",
        defaultValue: false,
      },
      {
        key: "loading",
        label: "Loading",
        type: "boolean",
        defaultValue: false,
      },
      {
        key: "disabled",
        label: "Disabled",
        type: "boolean",
        defaultValue: false,
      },
    ],
    apiRows: [
      {
        method: "Button::new(label)",
        signature: "impl Into<SharedStr>",
        defaultValue: "—",
        description:
          "Creates a button builder with the visible and accessible label.",
      },
      {
        method: ".variant(v)",
        signature: "ButtonVariant",
        defaultValue: "Contrast",
        description:
          "Visual emphasis: Contrast, Primary, Secondary, Ghost, or Danger.",
      },
      {
        method: ".size(s)",
        signature: "ButtonSize",
        defaultValue: "Md",
        description:
          "Height and padding scale (Sm 28px, Md 34px, Lg 42px touch-ready).",
      },
      {
        method: ".icon(name)",
        signature: "Icon",
        defaultValue: "None",
        description: "Optional leading glyph aligned using Kit icon spacing.",
      },
      {
        method: ".loading(flag)",
        signature: "bool",
        defaultValue: "false",
        description:
          "Renders inline spinner and blocks duplicate press events.",
      },
      {
        method: ".disabled(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Dims surface contrast and omits focus tab stop.",
      },
      {
        method: ".on_press(f)",
        signature: "Fn(&mut App) + 'static",
        defaultValue: "None",
        description:
          "State mutation callback fired on pointer click, tap, or Enter/Space.",
      },
      {
        method: ".build(k)",
        signature: "&Kit -> El",
        defaultValue: "—",
        description:
          "Materializes the button element tree using the active Kit tokens.",
      },
    ],
    stories: [
      {
        id: "variants",
        label: "Variants",
        sceneSuffix: "variants",
        description: "All five semantic emphasis levels side by side.",
        propsPatch: { variant: "contrast", loading: false, disabled: false },
      },
      {
        id: "sizes",
        label: "Sizes",
        sceneSuffix: "sizes",
        description:
          "Sm, Md, and Lg scales tuned for desktop and mobile touch targets.",
        propsPatch: { size: "lg", variant: "primary" },
      },
      {
        id: "loading",
        label: "Loading",
        sceneSuffix: "loading",
        description: "Inline busy spinner locking duplicate presses.",
        propsPatch: { loading: true, variant: "contrast" },
      },
      {
        id: "with-icon",
        label: "With Icon",
        sceneSuffix: "icon",
        description: "Leading icon aligned with label baseline.",
        propsPatch: { withIcon: true, variant: "secondary" },
      },
    ],
    sourceExcerpt: `pub struct Button<'a, S> {
    label: SharedStr,
    variant: ButtonVariant,
    size: ButtonSize,
    icon: Option<Icon>,
    loading: bool,
    disabled: bool,
    on_press: Option<Box<dyn Fn(&mut S) + 'a>>,
}

impl<'a, S: 'static> Button<'a, S> {
    pub fn new(label: impl Into<SharedStr>) -> Self { ... }
    pub fn variant(mut self, variant: ButtonVariant) -> Self { self.variant = variant; self }
    pub fn size(mut self, size: ButtonSize) -> Self { self.size = size; self }
    pub fn build(self, k: &Kit) -> El<S> { ... }
}`,
    buildSnippet: (props, ctx) => {
      const lines = [
        `use rune::prelude::*;`,
        `use rune_kit::{Button, ButtonSize, ButtonVariant, Kit};`,
        ``,
        `pub fn action_button(k: &Kit) -> El<AppState> {`,
        `    Button::new(${rustStr(props.label, "Save changes")})`,
        `        .variant(ButtonVariant::${variantPascal(props.variant, "Contrast")})`,
        `        .size(ButtonSize::${variantPascal(ctx.platform === "android" && props.size === "sm" ? "md" : props.size, "Md")})`,
      ];
      if (props.withIcon) lines.push(`        .icon(Icon::Check)`);
      if (props.loading) lines.push(`        .loading(true)`);
      if (props.disabled) lines.push(`        .disabled(true)`);
      lines.push(
        `        .on_press(|s: &mut AppState| s.commit_changes())`,
        `        .build(k)`,
        `}`,
      );
      return lines.join("\n");
    },
  },
  {
    id: "badge",
    name: "Badge",
    modulePath: "rune_kit::badge",
    sourceFile: "crates/rune-kit/src/badge.rs",
    category: "Actions & Display",
    scenePrefix: "ui-badge",
    summary:
      "Compact semantic status label for versions, counts, and inline state indicators.",
    description:
      "Low-contrast tinted label that reads semantic surface/ink pairs directly from Kit::palette so contrast stays WCAG AA in both light and dark modes.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Text",
    a11yNotes: "Conveys state through text label, never hue alone.",
    propControls: [
      { key: "label", label: "Text", type: "text", defaultValue: "Stable" },
      {
        key: "tone",
        label: "Tone",
        type: "select",
        defaultValue: "neutral",
        options: [
          { value: "neutral", label: "Neutral" },
          { value: "accent", label: "Accent" },
          { value: "success", label: "Success" },
          { value: "warning", label: "Warning" },
          { value: "danger", label: "Danger" },
        ],
      },
      {
        key: "outlined",
        label: "Outlined",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "Badge::new(text)",
        signature: "impl Into<SharedStr>",
        defaultValue: "—",
        description: "Sets the badge text content.",
      },
      {
        method: ".tone(t)",
        signature: "Tone",
        defaultValue: "Neutral",
        description: "Semantic palette mapping.",
      },
      {
        method: ".outlined(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Draws a crisp 1px Kit border around the surface.",
      },
      {
        method: ".build(k)",
        signature: "&Kit -> El",
        defaultValue: "—",
        description: "Renders the badge node.",
      },
    ],
    stories: [
      {
        id: "tones",
        label: "Tones",
        sceneSuffix: "tones",
        description: "Semantic color tones paired with text.",
        propsPatch: { tone: "success" },
      },
      {
        id: "outlined",
        label: "Outlined",
        sceneSuffix: "outlined",
        description: "Hairline border variant for dense tables.",
        propsPatch: { outlined: true, tone: "neutral" },
      },
    ],
    sourceExcerpt: `pub fn build(self, k: &Kit) -> El {
    let (bg, fg, border) = k.palette.tone_pair(self.tone);
    el().px(k.space.xs).py(2.0)
        .radius(k.radius.sm)
        .bg(bg)
        .border_if(self.outlined, 1.0, border)
        .child(text(self.label).size(k.type_scale.xs).color(fg))
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Badge, Kit, Tone};

pub fn status_badge(k: &Kit) -> El<AppState> {
    Badge::new(${rustStr(props.label, "Stable")})
        .tone(Tone::${variantPascal(props.tone, "Neutral")})
        .outlined(${Boolean(props.outlined)})
        .build(k)
}`,
  },
  {
    id: "keybind",
    name: "Keybind",
    modulePath: "rune_kit::keybind",
    sourceFile: "crates/rune-kit/src/keybind.rs",
    category: "Actions & Display",
    scenePrefix: "ui-keybind",
    summary:
      "Platform-aware keyboard shortcut cap renderer for command palettes and toolbars.",
    description:
      "Formats modifier tokens automatically for macOS (⌘⇧K), Windows/Linux (Ctrl+Shift+K), and web builds while keeping monospace alignment.",
    platforms: ["desktop", "web"],
    a11yRole: "Text",
    a11yNotes: "Exposes spoken modifier names to AccessKit screen readers.",
    propControls: [
      {
        key: "keys",
        label: "Shortcut",
        type: "text",
        defaultValue: "Cmd+Shift+K",
      },
      {
        key: "subtle",
        label: "Subtle Surface",
        type: "boolean",
        defaultValue: false,
      },
    ],
    apiRows: [
      {
        method: "Keybind::new(seq)",
        signature: "&str",
        defaultValue: "—",
        description: "Shortcut chord string normalized per OS.",
      },
      {
        method: ".subtle(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Lowers cap elevation for inline menu rows.",
      },
      {
        method: ".build(k)",
        signature: "&Kit -> El",
        defaultValue: "—",
        description: "Builds keycap row element.",
      },
    ],
    stories: [
      {
        id: "default",
        label: "Default",
        sceneSuffix: "default",
        description: "Elevated keycaps for toolbar hints.",
        propsPatch: { keys: "Cmd+K", subtle: false },
      },
      {
        id: "chord",
        label: "Multi-Key",
        sceneSuffix: "chord",
        description: "Chord sequence rendered cleanly.",
        propsPatch: { keys: "Cmd+Shift+P", subtle: true },
      },
    ],
    sourceExcerpt: `pub struct Keybind {
    chord: Vec<KeyCap>,
    subtle: bool,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Keybind, Kit};

pub fn shortcut_hint(k: &Kit) -> El<AppState> {
    Keybind::new(${rustStr(props.keys, "Cmd+Shift+K")})
        .subtle(${Boolean(props.subtle)})
        .build(k)
}`,
  },
  {
    id: "card",
    name: "Card",
    modulePath: "rune_kit::card",
    sourceFile: "crates/rune-kit/src/card.rs",
    category: "Actions & Display",
    scenePrefix: "ui-card",
    summary:
      "Structured surface container with header, body, footer slots, and elevation token.",
    description:
      "Groups related settings, metrics, or records using single-elevation Kit::elevation tokens and consistent inner padding math.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Group",
    a11yNotes: "Links heading title via labelled-by when provided.",
    propControls: [
      {
        key: "title",
        label: "Title",
        type: "text",
        defaultValue: "Release Pipeline",
      },
      {
        key: "subtitle",
        label: "Subtitle",
        type: "text",
        defaultValue: "GPU shader cache warmed across 3 targets.",
      },
      {
        key: "variant",
        label: "Surface",
        type: "select",
        defaultValue: "default",
        options: [
          { value: "default", label: "Default" },
          { value: "elevated", label: "Elevated" },
          { value: "outlined", label: "Outlined" },
        ],
      },
      {
        key: "showFooter",
        label: "Footer Action",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "Card::new()",
        signature: "Self",
        defaultValue: "—",
        description: "Starts a new container builder.",
      },
      {
        method: ".title(str)",
        signature: "impl Into<SharedStr>",
        defaultValue: "None",
        description: "Optional card header title.",
      },
      {
        method: ".variant(v)",
        signature: "CardVariant",
        defaultValue: "Default",
        description: "Controls border and shadow elevation.",
      },
      {
        method: ".child(el)",
        signature: "El<S>",
        defaultValue: "—",
        description: "Appends body content.",
      },
      {
        method: ".footer(el)",
        signature: "El<S>",
        defaultValue: "None",
        description: "Optional pinned footer row.",
      },
    ],
    stories: [
      {
        id: "default",
        label: "Default",
        sceneSuffix: "default",
        description: "Clean surface with header and footer action.",
        propsPatch: { variant: "default", showFooter: true },
      },
      {
        id: "elevated",
        label: "Elevated",
        sceneSuffix: "elevated",
        description: "Soft shadow using Kit elevation tokens.",
        propsPatch: { variant: "elevated" },
      },
    ],
    sourceExcerpt: `pub struct Card<S> {
    title: Option<SharedStr>,
    variant: CardVariant,
    children: Vec<El<S>>,
    footer: Option<El<S>>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Button, ButtonVariant, Card, CardVariant, Kit};

pub fn summary_card(k: &Kit) -> El<AppState> {
    Card::new()
        .title(${rustStr(props.title, "Release Pipeline")})
        .variant(CardVariant::${variantPascal(props.variant, "Default")})
        .child(text(${rustStr(props.subtitle, "GPU shader cache warmed across 3 targets.")}).color(k.palette.text_muted))${
          props.showFooter
            ? `\n        .footer(
            Button::new("Inspect build")
                .variant(ButtonVariant::Secondary)
                .on_press(|s: &mut AppState| s.open_logs())
                .build(k)
        )`
            : ""
        }
        .build(k)
}`,
  },
  {
    id: "callout",
    name: "Callout",
    modulePath: "rune_kit::callout",
    sourceFile: "crates/rune-kit/src/callout.rs",
    category: "Actions & Display",
    scenePrefix: "ui-callout",
    summary:
      "Semantic inline banner for info, warning, success, and danger guidance.",
    description:
      "Draws attention to important configuration notes or runtime validation outcomes using balanced background tints and semantic iconography.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Alert",
    a11yNotes:
      "Uses live polite announcement for Info/Success and assertive for Danger.",
    propControls: [
      {
        key: "title",
        label: "Heading",
        type: "text",
        defaultValue: "WebAssembly target ready",
      },
      {
        key: "body",
        label: "Message",
        type: "text",
        defaultValue:
          "Compile with wasm32-unknown-unknown to embed live previews in any browser.",
      },
      {
        key: "tone",
        label: "Tone",
        type: "select",
        defaultValue: "info",
        options: [
          { value: "info", label: "Info" },
          { value: "success", label: "Success" },
          { value: "warning", label: "Warning" },
          { value: "danger", label: "Danger" },
        ],
      },
    ],
    apiRows: [
      {
        method: "Callout::new(tone)",
        signature: "CalloutTone",
        defaultValue: "Info",
        description: "Sets semantic surface and icon.",
      },
      {
        method: ".title(str)",
        signature: "impl Into<SharedStr>",
        defaultValue: "None",
        description: "Bold inline heading.",
      },
      {
        method: ".body(str)",
        signature: "impl Into<SharedStr>",
        defaultValue: "—",
        description: "Supporting explanation text.",
      },
    ],
    stories: [
      {
        id: "info",
        label: "Info",
        sceneSuffix: "info",
        description: "Helpful setup note.",
        propsPatch: { tone: "info" },
      },
      {
        id: "warning",
        label: "Warning",
        sceneSuffix: "warning",
        description: "Cautionary notice with amber contrast.",
        propsPatch: {
          tone: "warning",
          title: "Android NDK path required",
          body: "Set ANDROID_NDK_HOME before running rune bundle --target android.",
        },
      },
      {
        id: "danger",
        label: "Danger",
        sceneSuffix: "danger",
        description: "Blocking error banner.",
        propsPatch: {
          tone: "danger",
          title: "Shader validation failed",
          body: "Check WebGPU adapter limits in headless CI.",
        },
      },
    ],
    sourceExcerpt: `pub fn build(self, k: &Kit) -> El {
    let tone = k.palette.callout(self.tone);
    row().gap(k.space.sm).p(k.space.md)
        .radius(k.radius.md)
        .bg(tone.bg).border(1.0, tone.border)
        .child(icon(tone.icon).color(tone.fg))
        .child(col().gap(2.0).child(text(self.title).bold()).child(text(self.body)))
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Callout, CalloutTone, Kit};

pub fn notice_banner(k: &Kit) -> El<AppState> {
    Callout::new(CalloutTone::${variantPascal(props.tone, "Info")})
        .title(${rustStr(props.title, "WebAssembly target ready")})
        .body(${rustStr(props.body, "Compile with wasm32-unknown-unknown to embed live previews.")})
        .build(k)
}`,
  },
  {
    id: "divider",
    name: "Divider",
    modulePath: "rune_kit::divider",
    sourceFile: "crates/rune-kit/src/divider.rs",
    category: "Actions & Display",
    scenePrefix: "ui-divider",
    summary:
      "Crisp hairline separator supporting horizontal, vertical, and labeled layouts.",
    description:
      "Uses snapped 1px physical stroke geometry derived from Kit::palette.border so lines stay razor-sharp on HiDPI and 1x displays.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Splitter",
    a11yNotes: "Exposed as decorative separator unless labeled.",
    propControls: [
      {
        key: "label",
        label: "Inline Label",
        type: "text",
        defaultValue: "Or continue with",
      },
      {
        key: "orientation",
        label: "Orientation",
        type: "select",
        defaultValue: "horizontal",
        options: [
          { value: "horizontal", label: "Horizontal" },
          { value: "vertical", label: "Vertical" },
        ],
      },
    ],
    apiRows: [
      {
        method: "Divider::horizontal()",
        signature: "Self",
        defaultValue: "—",
        description: "Creates a full-width hairline divider.",
      },
      {
        method: "Divider::vertical()",
        signature: "Self",
        defaultValue: "—",
        description: "Creates a full-height vertical rule.",
      },
      {
        method: ".label(str)",
        signature: "impl Into<SharedStr>",
        defaultValue: "None",
        description: "Optional centered label text.",
      },
    ],
    stories: [
      {
        id: "labeled",
        label: "Labeled",
        sceneSuffix: "labeled",
        description: "Split line with centered caption.",
        propsPatch: { label: "Or continue with", orientation: "horizontal" },
      },
      {
        id: "plain",
        label: "Plain",
        sceneSuffix: "plain",
        description: "Pure hairline separator.",
        propsPatch: { label: "", orientation: "horizontal" },
      },
    ],
    sourceExcerpt: `pub struct Divider {
    orientation: Orientation,
    label: Option<SharedStr>,
}`,
    buildSnippet: (props) => {
      const ctor =
        props.orientation === "vertical"
          ? "Divider::vertical()"
          : "Divider::horizontal()";
      const labelLine = props.label
        ? `\n        .label(${rustStr(props.label)})`
        : "";
      return `use rune::prelude::*;\nuse rune_kit::{Divider, Kit};\n\npub fn separator(k: &Kit) -> El<AppState> {\n    ${ctor}${labelLine}\n        .build(k)\n}`;
    },
  },
  {
    id: "tooltip",
    name: "Tooltip",
    modulePath: "rune_kit::tooltip",
    sourceFile: "crates/rune-kit/src/tooltip.rs",
    category: "Actions & Display",
    scenePrefix: "ui-tooltip",
    summary:
      "Floating hint anchored to any trigger using Floating UI collision placement.",
    description:
      "Supports pointer hover delay, keyboard focus reveal, viewport flip/shift, and optional Keybind suffix.",
    platforms: ["desktop", "web"],
    a11yRole: "Tooltip",
    a11yNotes: "Bound to trigger via described-by and dismissible with Escape.",
    propControls: [
      {
        key: "text",
        label: "Hint Text",
        type: "text",
        defaultValue: "Toggle inspector panel",
      },
      {
        key: "shortcut",
        label: "Shortcut",
        type: "text",
        defaultValue: "Cmd+I",
      },
      {
        key: "placement",
        label: "Placement",
        type: "select",
        defaultValue: "top",
        options: [
          { value: "top", label: "Top" },
          { value: "bottom", label: "Bottom" },
          { value: "right", label: "Right" },
          { value: "left", label: "Left" },
        ],
      },
    ],
    apiRows: [
      {
        method: "Tooltip::new(text)",
        signature: "impl Into<SharedStr>",
        defaultValue: "—",
        description: "Sets hint text.",
      },
      {
        method: ".placement(p)",
        signature: "Placement",
        defaultValue: "Top",
        description: "Preferred anchor side with automatic collision flip.",
      },
      {
        method: ".keybind(seq)",
        signature: "&str",
        defaultValue: "None",
        description: "Appends platform-formatted shortcut badge.",
      },
    ],
    stories: [
      {
        id: "top",
        label: "Top",
        sceneSuffix: "top",
        description: "Standard hint floating above an action.",
        propsPatch: { placement: "top" },
      },
      {
        id: "bottom",
        label: "Bottom",
        sceneSuffix: "bottom",
        description: "Bottom placement for top toolbars.",
        propsPatch: { placement: "bottom" },
      },
    ],
    sourceExcerpt: `pub struct Tooltip<S> {
    content: SharedStr,
    placement: Placement,
    keybind: Option<SharedStr>,
    trigger: El<S>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Button, ButtonVariant, Kit, Placement, Tooltip};

pub fn hinted_action(k: &Kit) -> El<AppState> {
    Tooltip::new(${rustStr(props.text, "Toggle inspector panel")})
        .placement(Placement::${variantPascal(props.placement, "Top")})${
          props.shortcut ? `\n        .keybind(${rustStr(props.shortcut)})` : ""
        }
        .trigger(
            Button::new("Inspector")
                .variant(ButtonVariant::Secondary)
                .build(k)
        )
        .build(k)
}`,
  },

  // ─── INPUTS & FORMS ──────────────────────────────────────────────────
  {
    id: "text-input",
    name: "TextInput",
    modulePath: "rune_kit::text_input",
    sourceFile: "crates/rune-kit/src/text_input.rs",
    category: "Inputs & Forms",
    scenePrefix: "ui-text-input",
    summary:
      "Single-line GPU text editor wrapping rune::TextEdit with IME, selection, and clear actions.",
    description:
      "Handles native clipboard, IME composition, horizontal scrolling, prefix/suffix slots, and password masking consistently on Desktop, Android keyboards, and Web.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "TextInput",
    a11yNotes:
      "Supports native screen-reader text ranges and caret notifications.",
    propControls: [
      {
        key: "placeholder",
        label: "Placeholder",
        type: "text",
        defaultValue: "Enter crate name...",
      },
      {
        key: "value",
        label: "Initial Value",
        type: "text",
        defaultValue: "rune-workspace",
      },
      {
        key: "invalid",
        label: "Invalid State",
        type: "boolean",
        defaultValue: false,
      },
      {
        key: "disabled",
        label: "Disabled",
        type: "boolean",
        defaultValue: false,
      },
      {
        key: "clearable",
        label: "Clear Button",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "TextInput::new(value)",
        signature: "&str",
        defaultValue: '""',
        description: "Binds current text string.",
      },
      {
        method: ".placeholder(str)",
        signature: "&str",
        defaultValue: "None",
        description: "Hint shown while buffer is empty.",
      },
      {
        method: ".invalid(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Applies danger focus ring and border.",
      },
      {
        method: ".clearable(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Shows trailing clear icon button when non-empty.",
      },
      {
        method: ".on_change(f)",
        signature: "Fn(&mut S, String)",
        defaultValue: "None",
        description: "Called on every text mutation.",
      },
    ],
    stories: [
      {
        id: "default",
        label: "Default",
        sceneSuffix: "default",
        description: "Editable input with clear affordance.",
        propsPatch: { invalid: false, disabled: false },
      },
      {
        id: "invalid",
        label: "Invalid",
        sceneSuffix: "invalid",
        description: "Validation error state.",
        propsPatch: { invalid: true },
      },
    ],
    sourceExcerpt: `pub struct TextInput<'a, S> {
    value: &'a str,
    placeholder: Option<SharedStr>,
    invalid: bool,
    disabled: bool,
    clearable: bool,
    on_change: Option<Box<dyn Fn(&mut S, String) + 'a>>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Kit, TextInput};

pub fn crate_input(s: &AppState, k: &Kit) -> El<AppState> {
    TextInput::new(&s.crate_name)
        .placeholder(${rustStr(props.placeholder, "Enter crate name...")})${
          props.clearable ? `\n        .clearable(true)` : ""
        }${props.invalid ? `\n        .invalid(true)` : ""}${
          props.disabled ? `\n        .disabled(true)` : ""
        }
        .on_change(|s: &mut AppState, val| s.crate_name = val)
        .build(k)
}`,
  },
  {
    id: "text-area",
    name: "TextArea",
    modulePath: "rune_kit::text_area",
    sourceFile: "crates/rune-kit/src/text_area.rs",
    category: "Inputs & Forms",
    scenePrefix: "ui-text-area",
    summary:
      "Auto-growing or scrollable multi-line text field supporting composer and rich mark modes.",
    description:
      "Ideal for commit messages, prompt composers, and documentation notes with smooth height clamping and line-wrap shaping.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "MultilineTextInput",
    a11yNotes:
      "Announces multiline editing and preserves caret position across window resizes.",
    propControls: [
      {
        key: "placeholder",
        label: "Placeholder",
        type: "text",
        defaultValue: "Describe release notes...",
      },
      {
        key: "rows",
        label: "Min Rows",
        type: "number",
        defaultValue: 3,
        min: 2,
        max: 8,
      },
      {
        key: "autoGrow",
        label: "Auto Grow",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "TextArea::new(value)",
        signature: "&str",
        defaultValue: '""',
        description: "Controlled multi-line text value.",
      },
      {
        method: ".rows(n)",
        signature: "u16",
        defaultValue: "3",
        description: "Initial visible line count.",
      },
      {
        method: ".auto_grow(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Expands smoothly until max_rows is reached.",
      },
    ],
    stories: [
      {
        id: "default",
        label: "Auto Grow",
        sceneSuffix: "auto-grow",
        description: "Multi-line composer expanding with input.",
        propsPatch: { autoGrow: true, rows: 3 },
      },
      {
        id: "fixed",
        label: "Fixed Scroll",
        sceneSuffix: "fixed",
        description: "Fixed viewport height with vertical scroll.",
        propsPatch: { autoGrow: false, rows: 4 },
      },
    ],
    sourceExcerpt: `pub struct TextArea<'a, S> {
    value: &'a str,
    rows: u16,
    auto_grow: bool,
    on_change: Option<Box<dyn Fn(&mut S, String) + 'a>>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Kit, TextArea};

pub fn notes_editor(s: &AppState, k: &Kit) -> El<AppState> {
    TextArea::new(&s.notes)
        .placeholder(${rustStr(props.placeholder, "Describe release notes...")})
        .rows(${Number(props.rows) || 3})
        .auto_grow(${Boolean(props.autoGrow)})
        .on_change(|s: &mut AppState, val| s.notes = val)
        .build(k)
}`,
  },
  {
    id: "field",
    name: "Field",
    modulePath: "rune_kit::field",
    sourceFile: "crates/rune-kit/src/field.rs",
    category: "Inputs & Forms",
    scenePrefix: "ui-field",
    summary:
      "Form wrapper composing visible label, required mark, helper copy, and validation error.",
    description:
      "Binds any input control (TextInput, Select, TextArea) to consistent vertical rhythm and accessible label/description associations.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Group",
    a11yNotes:
      "Wires labelled-by and described-by to the wrapped input automatically.",
    propControls: [
      {
        key: "label",
        label: "Label",
        type: "text",
        defaultValue: "Package Name",
      },
      {
        key: "helper",
        label: "Helper Text",
        type: "text",
        defaultValue: "Lowercase ASCII letters, digits, and hyphens.",
      },
      { key: "error", label: "Error Message", type: "text", defaultValue: "" },
      {
        key: "required",
        label: "Required",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "Field::new(label)",
        signature: "impl Into<SharedStr>",
        defaultValue: "—",
        description: "Sets visible field label.",
      },
      {
        method: ".helper(str)",
        signature: "impl Into<SharedStr>",
        defaultValue: "None",
        description: "Muted hint rendered beneath the control.",
      },
      {
        method: ".error(opt)",
        signature: "Option<&str>",
        defaultValue: "None",
        description: "Replaces helper line when validation fails.",
      },
      {
        method: ".required(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Marks required indicator cleanly.",
      },
    ],
    stories: [
      {
        id: "default",
        label: "Default",
        sceneSuffix: "default",
        description: "Label with helper copy.",
        propsPatch: { error: "" },
      },
      {
        id: "error",
        label: "With Error",
        sceneSuffix: "error",
        description: "Validation error replacing helper text.",
        propsPatch: { error: "Crate name cannot contain spaces." },
      },
    ],
    sourceExcerpt: `pub struct Field<S> {
    label: SharedStr,
    helper: Option<SharedStr>,
    error: Option<SharedStr>,
    required: bool,
    control: El<S>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Field, Kit, TextInput};

pub fn package_field(s: &AppState, k: &Kit) -> El<AppState> {
    Field::new(${rustStr(props.label, "Package Name")})
        .required(${Boolean(props.required)})${
          props.helper ? `\n        .helper(${rustStr(props.helper)})` : ""
        }${
          props.error
            ? `\n        .error(Some(${rustStr(props.error)}))`
            : `\n        .error(s.package_error.as_deref())`
        }
        .control(
            TextInput::new(&s.package_name)
                .invalid(${Boolean(props.error)})
                .on_change(|s: &mut AppState, v| s.package_name = v)
                .build(k)
        )
        .build(k)
}`,
  },
  {
    id: "checkbox",
    name: "Checkbox",
    modulePath: "rune_kit::checkbox",
    sourceFile: "crates/rune-kit/src/checkbox.rs",
    category: "Inputs & Forms",
    scenePrefix: "ui-checkbox",
    summary:
      "Accessible tri-state checkbox supporting checked, unchecked, and indeterminate states.",
    description:
      "Animated crisp vector checkmark with smooth Kit motion timing and large Android touch target hit padding.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "CheckBox",
    a11yNotes:
      "Reports Checked, Unchecked, or Mixed (indeterminate) toggle states.",
    propControls: [
      {
        key: "label",
        label: "Label",
        type: "text",
        defaultValue: "Enable headless snapshot CLI",
      },
      { key: "checked", label: "Checked", type: "boolean", defaultValue: true },
      {
        key: "indeterminate",
        label: "Indeterminate",
        type: "boolean",
        defaultValue: false,
      },
      {
        key: "disabled",
        label: "Disabled",
        type: "boolean",
        defaultValue: false,
      },
    ],
    apiRows: [
      {
        method: "Checkbox::new(checked)",
        signature: "bool",
        defaultValue: "false",
        description: "Current boolean checked state.",
      },
      {
        method: ".label(str)",
        signature: "&str",
        defaultValue: "None",
        description: "Clickable label bound to toggle action.",
      },
      {
        method: ".indeterminate(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Displays horizontal dash for partial selections.",
      },
      {
        method: ".on_toggle(f)",
        signature: "Fn(&mut S, bool)",
        defaultValue: "None",
        description: "Emits next boolean value.",
      },
    ],
    stories: [
      {
        id: "checked",
        label: "Checked",
        sceneSuffix: "checked",
        description: "Selected state with vector mark.",
        propsPatch: { checked: true, indeterminate: false },
      },
      {
        id: "indeterminate",
        label: "Indeterminate",
        sceneSuffix: "indeterminate",
        description: "Partial selection state.",
        propsPatch: { indeterminate: true },
      },
    ],
    sourceExcerpt: `pub struct Checkbox<'a, S> {
    checked: bool,
    indeterminate: bool,
    label: Option<SharedStr>,
    disabled: bool,
    on_toggle: Option<Box<dyn Fn(&mut S, bool) + 'a>>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Checkbox, Kit};

pub fn cli_checkbox(s: &AppState, k: &Kit) -> El<AppState> {
    Checkbox::new(s.enable_cli)
        .label(${rustStr(props.label, "Enable headless snapshot CLI")})${
          props.indeterminate ? `\n        .indeterminate(true)` : ""
        }${props.disabled ? `\n        .disabled(true)` : ""}
        .on_toggle(|s: &mut AppState, v| s.enable_cli = v)
        .build(k)
}`,
  },
  {
    id: "switch",
    name: "Switch",
    modulePath: "rune_kit::switch",
    sourceFile: "crates/rune-kit/src/switch.rs",
    category: "Inputs & Forms",
    scenePrefix: "ui-switch",
    summary:
      "Binary spring-animated toggle switch for instant preferences and live settings.",
    description:
      "Uses spring physics from Kit::motion so thumb displacement settles crisply without layout thrashing.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Switch",
    a11yNotes: "Space and Enter toggle value while maintaining focus ring.",
    propControls: [
      {
        key: "label",
        label: "Label",
        type: "text",
        defaultValue: "Hardware GPU acceleration",
      },
      { key: "checked", label: "On", type: "boolean", defaultValue: true },
      {
        key: "disabled",
        label: "Disabled",
        type: "boolean",
        defaultValue: false,
      },
    ],
    apiRows: [
      {
        method: "Switch::new(on)",
        signature: "bool",
        defaultValue: "false",
        description: "Current switch state.",
      },
      {
        method: ".label(str)",
        signature: "&str",
        defaultValue: "None",
        description: "Optional accessible label.",
      },
      {
        method: ".on_change(f)",
        signature: "Fn(&mut S, bool)",
        defaultValue: "None",
        description: "Fired when flipped.",
      },
    ],
    stories: [
      {
        id: "on",
        label: "Enabled",
        sceneSuffix: "on",
        description: "Active toggle state.",
        propsPatch: { checked: true, disabled: false },
      },
      {
        id: "off",
        label: "Disabled",
        sceneSuffix: "off",
        description: "Inactive toggle state.",
        propsPatch: { checked: false, disabled: false },
      },
    ],
    sourceExcerpt: `pub struct Switch<'a, S> {
    checked: bool,
    label: Option<SharedStr>,
    disabled: bool,
    on_change: Option<Box<dyn Fn(&mut S, bool) + 'a>>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Kit, Switch};

pub fn gpu_switch(s: &AppState, k: &Kit) -> El<AppState> {
    Switch::new(s.gpu_accel)
        .label(${rustStr(props.label, "Hardware GPU acceleration")})${
          props.disabled ? `\n        .disabled(true)` : ""
        }
        .on_change(|s: &mut AppState, v| s.gpu_accel = v)
        .build(k)
}`,
  },
  {
    id: "select",
    name: "Select",
    modulePath: "rune_kit::select",
    sourceFile: "crates/rune-kit/src/select.rs",
    category: "Inputs & Forms",
    scenePrefix: "ui-select",
    summary:
      "Single-choice dropdown menu with keyboard typeahead and Floating UI positioning.",
    description:
      "Clean trigger matching TextInput height and radius, opening an elevated listbox that flips safely near screen edges.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "ComboBox",
    a11yNotes:
      "Arrow keys navigate options; Enter commits and Escape restores focus.",
    propControls: [
      {
        key: "placeholder",
        label: "Placeholder",
        type: "text",
        defaultValue: "Select target",
      },
      {
        key: "selected",
        label: "Value",
        type: "select",
        defaultValue: "desktop",
        options: [
          { value: "desktop", label: "Desktop (macOS/Win/Linux)" },
          { value: "android", label: "Android (NDK / wgpu)" },
          { value: "web", label: "Web (Wasm / WebGPU)" },
        ],
      },
      {
        key: "disabled",
        label: "Disabled",
        type: "boolean",
        defaultValue: false,
      },
    ],
    apiRows: [
      {
        method: "Select::new(options)",
        signature: "Vec<SelectOption>",
        defaultValue: "—",
        description: "List of value/label items.",
      },
      {
        method: ".selected(val)",
        signature: "Option<&str>",
        defaultValue: "None",
        description: "Currently selected value key.",
      },
      {
        method: ".on_select(f)",
        signature: "Fn(&mut S, String)",
        defaultValue: "None",
        description: "Invoked with chosen option key.",
      },
    ],
    stories: [
      {
        id: "default",
        label: "Default",
        sceneSuffix: "default",
        description: "Closed trigger with active target.",
        propsPatch: { disabled: false },
      },
      {
        id: "disabled",
        label: "Disabled",
        sceneSuffix: "disabled",
        description: "Read-only disabled state.",
        propsPatch: { disabled: true },
      },
    ],
    sourceExcerpt: `pub struct Select<'a, S> {
    options: &'a [SelectOption],
    selected: Option<&'a str>,
    placeholder: Option<SharedStr>,
    on_select: Option<Box<dyn Fn(&mut S, String) + 'a>>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Kit, Select, SelectOption};

pub fn target_select(s: &AppState, k: &Kit) -> El<AppState> {
    let options = [
        SelectOption::new("desktop", "Desktop (macOS/Win/Linux)"),
        SelectOption::new("android", "Android (NDK / wgpu)"),
        SelectOption::new("web", "Web (Wasm / WebGPU)"),
    ];
    Select::new(&options)
        .selected(Some(&s.target))
        .placeholder(${rustStr(props.placeholder, "Select target")})${
          props.disabled ? `\n        .disabled(true)` : ""
        }
        .on_select(|s: &mut AppState, val| s.target = val)
        .build(k)
}`,
  },
  {
    id: "combobox",
    name: "Combobox",
    modulePath: "rune_kit::combobox",
    sourceFile: "crates/rune-kit/src/combobox.rs",
    category: "Inputs & Forms",
    scenePrefix: "ui-combobox",
    summary:
      "Virtualized fuzzy-filtered popup list for fast searching across hundreds of items.",
    description:
      "Powers command pickers, font selectors, and symbol searchers with O(visible) row rendering and instant highlight matches.",
    platforms: ["desktop", "web"],
    cargoFeature: "fuzzy",
    a11yRole: "ComboBox",
    a11yNotes: "Announces active match count as query changes.",
    propControls: [
      {
        key: "placeholder",
        label: "Placeholder",
        type: "text",
        defaultValue: "Filter components...",
      },
      { key: "query", label: "Search Query", type: "text", defaultValue: "" },
    ],
    apiRows: [
      {
        method: "Combobox::new(items)",
        signature: "&[ComboItem]",
        defaultValue: "—",
        description: "Source dataset filtered via fuzzy matcher.",
      },
      {
        method: ".query(str)",
        signature: "&str",
        defaultValue: '""',
        description: "Controlled search filter string.",
      },
      {
        method: ".virtualized(flag)",
        signature: "bool",
        defaultValue: "true",
        description: "Renders only visible rows in scroll viewport.",
      },
    ],
    stories: [
      {
        id: "search",
        label: "Filtered List",
        sceneSuffix: "search",
        description: "Live fuzzy matching across crate modules.",
        propsPatch: { query: "but" },
      },
      {
        id: "empty",
        label: "Default",
        sceneSuffix: "default",
        description: "Full list awaiting input.",
        propsPatch: { query: "" },
      },
    ],
    sourceExcerpt: `pub struct Combobox<'a, S> {
    items: &'a [ComboItem],
    query: &'a str,
    virtualized: bool,
    on_select: Option<Box<dyn Fn(&mut S, usize) + 'a>>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Combobox, Kit};

pub fn module_picker(s: &AppState, k: &Kit) -> El<AppState> {
    Combobox::new(&s.modules)
        .query(&s.query)
        .placeholder(${rustStr(props.placeholder, "Filter components...")})
        .virtualized(true)
        .on_select(|s: &mut AppState, idx| s.active_module = idx)
        .build(k)
}`,
  },

  // ─── FEEDBACK & STATUS ───────────────────────────────────────────────
  {
    id: "progress",
    name: "Progress",
    modulePath: "rune_kit::progress",
    sourceFile: "crates/rune-kit/src/progress.rs",
    category: "Feedback & Status",
    scenePrefix: "ui-progress",
    summary:
      "Determinate and indeterminate progress bar rendered with crisp GPU rounded rectangles.",
    description:
      "Supports semantic tones, optional percentage readout with tabular numerals, and smooth width interpolation.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "ProgressIndicator",
    a11yNotes:
      "Exposes numeric min, max, and current value to assistive tools.",
    propControls: [
      {
        key: "value",
        label: "Value (%)",
        type: "number",
        defaultValue: 68,
        min: 0,
        max: 100,
        step: 1,
      },
      {
        key: "showLabel",
        label: "Show Label",
        type: "boolean",
        defaultValue: true,
      },
      {
        key: "indeterminate",
        label: "Indeterminate",
        type: "boolean",
        defaultValue: false,
      },
    ],
    apiRows: [
      {
        method: "Progress::new(val)",
        signature: "f32",
        defaultValue: "0.0",
        description: "Normalized progress from 0.0 to 1.0.",
      },
      {
        method: ".show_label(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Displays tabular percentage alongside bar.",
      },
      {
        method: ".indeterminate(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Runs smooth GPU shimmer sweep.",
      },
    ],
    stories: [
      {
        id: "determinate",
        label: "Determinate",
        sceneSuffix: "determinate",
        description: "68% compilation progress.",
        propsPatch: { value: 68, indeterminate: false, showLabel: true },
      },
      {
        id: "indeterminate",
        label: "Indeterminate",
        sceneSuffix: "indeterminate",
        description: "Unknown-duration background build.",
        propsPatch: { indeterminate: true, showLabel: false },
      },
    ],
    sourceExcerpt: `pub struct Progress {
    value: f32,
    indeterminate: bool,
    show_label: bool,
}`,
    buildSnippet: (props) => {
      const normalized = ((Number(props.value) || 0) / 100).toFixed(2);
      return `use rune::prelude::*;
use rune_kit::{Kit, Progress};

pub fn build_progress(k: &Kit) -> El<AppState> {
    Progress::new(${normalized})
        .show_label(${Boolean(props.showLabel)})${
          props.indeterminate ? `\n        .indeterminate(true)` : ""
        }
        .build(k)
}`;
    },
  },
  {
    id: "spinner",
    name: "Spinner",
    modulePath: "rune_kit::spinner",
    sourceFile: "crates/rune-kit/src/spinner.rs",
    category: "Feedback & Status",
    scenePrefix: "ui-spinner",
    summary:
      "Lightweight GPU-composited radial spinner respecting reduced-motion preferences.",
    description:
      "Draws a crisp arc stroke animated via transform rotation with zero CPU layout overhead.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "ProgressIndicator",
    a11yNotes: "Accepts descriptive label for screen reader status updates.",
    propControls: [
      {
        key: "size",
        label: "Size",
        type: "select",
        defaultValue: "md",
        options: [
          { value: "sm", label: "Small (14px)" },
          { value: "md", label: "Medium (20px)" },
          { value: "lg", label: "Large (28px)" },
        ],
      },
      {
        key: "label",
        label: "Label",
        type: "text",
        defaultValue: "Compiling shaders...",
      },
    ],
    apiRows: [
      {
        method: "Spinner::new()",
        signature: "Self",
        defaultValue: "—",
        description: "Creates a spinner using active accent color.",
      },
      {
        method: ".size(s)",
        signature: "SpinnerSize",
        defaultValue: "Md",
        description: "Diameter preset.",
      },
      {
        method: ".label(str)",
        signature: "&str",
        defaultValue: "None",
        description: "Optional inline text caption.",
      },
    ],
    stories: [
      {
        id: "default",
        label: "Default",
        sceneSuffix: "default",
        description: "Spinner paired with subtle status copy.",
        propsPatch: { size: "md" },
      },
      {
        id: "large",
        label: "Large",
        sceneSuffix: "large",
        description: "Centered view loading indicator.",
        propsPatch: { size: "lg", label: "Loading workspace" },
      },
    ],
    sourceExcerpt: `pub struct Spinner {
    size: SpinnerSize,
    label: Option<SharedStr>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Kit, Spinner, SpinnerSize};

pub fn loading_indicator(k: &Kit) -> El<AppState> {
    Spinner::new()
        .size(SpinnerSize::${variantPascal(props.size, "Md")})${
          props.label ? `\n        .label(${rustStr(props.label)})` : ""
        }
        .build(k)
}`,
  },
  {
    id: "skeleton",
    name: "Skeleton",
    modulePath: "rune_kit::skeleton",
    sourceFile: "crates/rune-kit/src/skeleton.rs",
    category: "Feedback & Status",
    scenePrefix: "ui-skeleton",
    summary:
      "Geometry-matched loading placeholder bars preventing layout shift during async fetches.",
    description:
      "Uses subtle surface shimmer modulated over Kit::palette.surface_muted with configurable corner radius.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Group",
    a11yNotes:
      "Hidden from screen reader tab flow; wrap container with busy attribute.",
    propControls: [
      {
        key: "lines",
        label: "Lines",
        type: "number",
        defaultValue: 3,
        min: 1,
        max: 6,
      },
      {
        key: "showAvatar",
        label: "Avatar Slot",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "Skeleton::line(w)",
        signature: "f32",
        defaultValue: "—",
        description: "Single text placeholder bar.",
      },
      {
        method: "Skeleton::circle(d)",
        signature: "f32",
        defaultValue: "—",
        description: "Circular avatar placeholder.",
      },
      {
        method: ".animated(flag)",
        signature: "bool",
        defaultValue: "true",
        description: "Soft pulse obeying reduced-motion.",
      },
    ],
    stories: [
      {
        id: "card",
        label: "Card Loading",
        sceneSuffix: "card",
        description: "Avatar plus multi-line skeleton block.",
        propsPatch: { lines: 3, showAvatar: true },
      },
    ],
    sourceExcerpt: `pub struct Skeleton {
    shape: SkeletonShape,
    animated: bool,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Kit, Skeleton};

pub fn card_skeleton(k: &Kit) -> El<AppState> {
    row().gap(k.space.md).items_center()${
      props.showAvatar
        ? `\n        .child(Skeleton::circle(40.0).build(k))`
        : ""
    }
        .child(
            col().gap(k.space.xs).grow(1.0)
                ${Array.from({ length: Number(props.lines) || 3 }, (_, idx) => `.child(Skeleton::line(${idx === 0 ? "0.45" : idx === 1 ? "0.92" : "0.68"}).build(k))`).join("\n                ")}
        )
}`,
  },
  {
    id: "toast",
    name: "ToastRegion",
    modulePath: "rune_kit::toast",
    sourceFile: "crates/rune-kit/src/toast.rs",
    category: "Feedback & Status",
    scenePrefix: "ui-toast",
    summary:
      "Queued transient notification stack anchored safely inside viewport insets.",
    description:
      "Stacks notifications cleanly with auto-dismiss timers, pause-on-hover, optional undo actions, and spring enter/exit choreography.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Alert",
    a11yNotes:
      "Polite live region so notifications never interrupt active screen reader speech.",
    propControls: [
      {
        key: "title",
        label: "Title",
        type: "text",
        defaultValue: "Export bundle written",
      },
      {
        key: "description",
        label: "Description",
        type: "text",
        defaultValue: "Saved 7 files to ./my-rune-app",
      },
      {
        key: "tone",
        label: "Tone",
        type: "select",
        defaultValue: "success",
        options: [
          { value: "neutral", label: "Neutral" },
          { value: "success", label: "Success" },
          { value: "warning", label: "Warning" },
          { value: "danger", label: "Danger" },
        ],
      },
    ],
    apiRows: [
      {
        method: "ToastRegion::new(items)",
        signature: "&[ToastItem]",
        defaultValue: "—",
        description: "Renders the active toast queue.",
      },
      {
        method: ".placement(p)",
        signature: "ToastPlacement",
        defaultValue: "BottomRight",
        description: "Viewport anchor respecting mobile safe areas.",
      },
      {
        method: ".on_dismiss(f)",
        signature: "Fn(&mut S, u64)",
        defaultValue: "None",
        description: "Removes toast by ID.",
      },
    ],
    stories: [
      {
        id: "success",
        label: "Success",
        sceneSuffix: "success",
        description: "Action completed toast with dismiss.",
        propsPatch: { tone: "success" },
      },
      {
        id: "error",
        label: "Error",
        sceneSuffix: "error",
        description: "Recoverable failure notice.",
        propsPatch: {
          tone: "danger",
          title: "Build failed",
          description: "Missing feature flag: syntax",
        },
      },
    ],
    sourceExcerpt: `pub struct ToastRegion<'a, S> {
    toasts: &'a [ToastItem],
    placement: ToastPlacement,
    on_dismiss: Option<Box<dyn Fn(&mut S, u64) + 'a>>,
}`,
    buildSnippet: (props, ctx) => `use rune::prelude::*;
use rune_kit::{Kit, ToastItem, ToastPlacement, ToastRegion, Tone};

pub fn notifications(s: &AppState, k: &Kit) -> El<AppState> {
    let preview = [ToastItem::new(1, ${rustStr(props.title, "Export bundle written")})
        .description(${rustStr(props.description, "Saved 7 files to ./my-rune-app")})
        .tone(Tone::${variantPascal(props.tone, "Success")})];

    ToastRegion::new(&preview)
        .placement(ToastPlacement::${ctx.platform === "android" ? "BottomCenter" : "BottomRight"})
        .on_dismiss(|s: &mut AppState, id| s.dismiss_toast(id))
        .build(k)
}`,
  },

  // ─── OVERLAYS & NAVIGATION ───────────────────────────────────────────
  {
    id: "tabs",
    name: "Tabs",
    modulePath: "rune_kit::tabs",
    sourceFile: "crates/rune-kit/src/tabs.rs",
    category: "Overlays & Navigation",
    scenePrefix: "ui-tabs",
    summary:
      "Segmented or underline tab strip with sliding active indicator and arrow-key navigation.",
    description:
      "Uses shared-element spring transitions for the active underline/capsule indicator and integrates seamlessly with lazy tab panels.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "TabList",
    a11yNotes:
      "Left/Right arrows move focus cleanly; Home/End jump to first/last tab.",
    propControls: [
      {
        key: "variant",
        label: "Style",
        type: "select",
        defaultValue: "segmented",
        options: [
          { value: "segmented", label: "Segmented" },
          { value: "underline", label: "Underline" },
        ],
      },
      {
        key: "fullWidth",
        label: "Full Width",
        type: "boolean",
        defaultValue: false,
      },
    ],
    apiRows: [
      {
        method: "Tabs::new(items, active)",
        signature: "(&[&str], usize)",
        defaultValue: "—",
        description: "Tab labels and active index.",
      },
      {
        method: ".variant(v)",
        signature: "TabsVariant",
        defaultValue: "Segmented",
        description: "Segmented control or hairline underline.",
      },
      {
        method: ".on_change(f)",
        signature: "Fn(&mut S, usize)",
        defaultValue: "None",
        description: "Fires when active tab changes.",
      },
    ],
    stories: [
      {
        id: "segmented",
        label: "Segmented",
        sceneSuffix: "segmented",
        description: "Subtle track for switching preview modes.",
        propsPatch: { variant: "segmented" },
      },
      {
        id: "underline",
        label: "Underline",
        sceneSuffix: "underline",
        description: "Minimal text strip for detail views.",
        propsPatch: { variant: "underline" },
      },
    ],
    sourceExcerpt: `pub struct Tabs<'a, S> {
    items: &'a [&'a str],
    active: usize,
    variant: TabsVariant,
    on_change: Option<Box<dyn Fn(&mut S, usize) + 'a>>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Kit, Tabs, TabsVariant};

pub fn workspace_tabs(s: &AppState, k: &Kit) -> El<AppState> {
    Tabs::new(&["Preview", "Rust Code", "API Docs"], s.active_tab)
        .variant(TabsVariant::${variantPascal(props.variant, "Segmented")})
        .full_width(${Boolean(props.fullWidth)})
        .on_change(|s: &mut AppState, i| s.active_tab = i)
        .build(k)
}`,
  },
  {
    id: "accordion",
    name: "Accordion",
    modulePath: "rune_kit::accordion",
    sourceFile: "crates/rune-kit/src/accordion.rs",
    category: "Overlays & Navigation",
    scenePrefix: "ui-accordion",
    summary:
      "Expandable disclosure sections with smooth animated height reveal and chevron rotation.",
    description:
      "Ideal for FAQ blocks, inspector property groups, and nested configuration panels.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Button",
    a11yNotes:
      "Exposes expanded state and controls linkage to each body region.",
    propControls: [
      {
        key: "multiple",
        label: "Allow Multiple",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "Accordion::new(items)",
        signature: "&[AccordionItem]",
        defaultValue: "—",
        description: "Disclosure headers and content builders.",
      },
      {
        method: ".multiple(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Allows more than one section expanded at once.",
      },
    ],
    stories: [
      {
        id: "default",
        label: "Default",
        sceneSuffix: "default",
        description: "Collapsible inspector rows.",
        propsPatch: { multiple: true },
      },
    ],
    sourceExcerpt: `pub struct Accordion<'a, S> {
    items: &'a [AccordionItem<S>],
    multiple: bool,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Accordion, AccordionItem, Kit};

pub fn config_sections(k: &Kit) -> El<AppState> {
    Accordion::new(&[
        AccordionItem::new("Desktop target", "Uses native wgpu Metal, DX12, or Vulkan backend."),
        AccordionItem::new("Android target", "Ships touch-safe hit padding and NDK lifecycle hooks."),
        AccordionItem::new("Web target", "Compiles cleanly to wasm32-unknown-unknown."),
    ])
    .multiple(${Boolean(props.multiple)})
    .build(k)
}`,
  },
  {
    id: "dialog",
    name: "Dialog",
    modulePath: "rune_kit::dialog",
    sourceFile: "crates/rune-kit/src/dialog.rs",
    category: "Overlays & Navigation",
    scenePrefix: "ui-dialog",
    summary:
      "Modal and non-modal overlay supporting focus trap, pinned footer, dragging, and Escape close.",
    description:
      "Top-layer surface driven by rune-headless modal stacking, scrim fade, and optional resizable corner grip.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Dialog",
    a11yNotes:
      "Traps Tab focus inside dialog and restores focus to trigger on close.",
    propControls: [
      {
        key: "title",
        label: "Title",
        type: "text",
        defaultValue: "Export Rust Crate",
      },
      {
        key: "description",
        label: "Description",
        type: "text",
        defaultValue:
          "Generate Cargo.toml, theme.rs, and platform entry points for your workspace.",
      },
      {
        key: "confirmLabel",
        label: "Primary Action",
        type: "text",
        defaultValue: "Generate Files",
      },
      {
        key: "dismissible",
        label: "Dismiss on Scrim",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "Dialog::new(open)",
        signature: "bool",
        defaultValue: "false",
        description: "Controls overlay visibility.",
      },
      {
        method: ".title(str)",
        signature: "&str",
        defaultValue: "None",
        description: "Modal heading linked via labelled-by.",
      },
      {
        method: ".footer(el)",
        signature: "El<S>",
        defaultValue: "None",
        description: "Pinned bottom action row.",
      },
      {
        method: ".on_close(f)",
        signature: "Fn(&mut S)",
        defaultValue: "None",
        description: "Called on Escape or scrim click.",
      },
    ],
    stories: [
      {
        id: "modal",
        label: "Modal",
        sceneSuffix: "modal",
        description: "Interactive overlay with backdrop scrim.",
        propsPatch: { dismissible: true },
      },
    ],
    sourceExcerpt: `pub struct Dialog<'a, S> {
    open: bool,
    title: Option<SharedStr>,
    dismissible: bool,
    body: Option<El<S>>,
    footer: Option<El<S>>,
    on_close: Option<Box<dyn Fn(&mut S) + 'a>>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Button, ButtonVariant, Dialog, Kit};

pub fn export_dialog(s: &AppState, k: &Kit) -> El<AppState> {
    Dialog::new(s.export_open)
        .title(${rustStr(props.title, "Export Rust Crate")})
        .dismissible(${Boolean(props.dismissible)})
        .body(text(${rustStr(props.description, "Generate Cargo.toml and platform entry points.")}).color(k.palette.text_muted))
        .footer(
            row().gap(k.space.sm).justify_end()
                .child(Button::new("Cancel").variant(ButtonVariant::Ghost).on_press(|s: &mut AppState| s.export_open = false).build(k))
                .child(Button::new(${rustStr(props.confirmLabel, "Generate Files")}).variant(ButtonVariant::Contrast).on_press(|s: &mut AppState| s.run_export()).build(k))
        )
        .on_close(|s: &mut AppState| s.export_open = false)
        .build(k)
}`,
  },
  {
    id: "popover",
    name: "Popover",
    modulePath: "rune_kit::popover",
    sourceFile: "crates/rune-kit/src/popover.rs",
    category: "Overlays & Navigation",
    scenePrefix: "ui-popover",
    summary:
      "Click-anchored floating panel for quick pickers, filters, and inline editors.",
    description:
      "Uses Floating UI placement, viewport clamping, and outside-click dismissal without blocking the rest of the workspace.",
    platforms: ["desktop", "android", "web"],
    a11yRole: "Group",
    a11yNotes:
      "Returns focus cleanly to anchor trigger when dismissed with Escape.",
    propControls: [
      {
        key: "triggerLabel",
        label: "Trigger Label",
        type: "text",
        defaultValue: "Theme Options",
      },
      {
        key: "placement",
        label: "Placement",
        type: "select",
        defaultValue: "bottom-start",
        options: [
          { value: "bottom-start", label: "Bottom Start" },
          { value: "bottom-end", label: "Bottom End" },
          { value: "top", label: "Top" },
        ],
      },
    ],
    apiRows: [
      {
        method: "Popover::new(trigger)",
        signature: "El<S>",
        defaultValue: "—",
        description: "Anchor element that toggles open state.",
      },
      {
        method: ".placement(p)",
        signature: "Placement",
        defaultValue: "BottomStart",
        description: "Preferred anchor alignment.",
      },
      {
        method: ".content(el)",
        signature: "El<S>",
        defaultValue: "—",
        description: "Floating surface body.",
      },
    ],
    stories: [
      {
        id: "bottom",
        label: "Anchored",
        sceneSuffix: "anchored",
        description: "Floating quick settings popover.",
        propsPatch: { placement: "bottom-start" },
      },
    ],
    sourceExcerpt: `pub struct Popover<S> {
    trigger: El<S>,
    content: El<S>,
    placement: Placement,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Button, ButtonVariant, Kit, Placement, Popover};

pub fn options_popover(k: &Kit) -> El<AppState> {
    Popover::new(
        Button::new(${rustStr(props.triggerLabel, "Theme Options")})
            .variant(ButtonVariant::Secondary)
            .build(k)
    )
    .placement(Placement::${variantPascal(props.placement, "BottomStart")})
    .content(
        col().gap(k.space.xs).p(k.space.md)
            .child(text("Kit Preset").bold())
            .child(text("Switch tokens live with zero recompile.").color(k.palette.text_muted))
    )
    .build(k)
}`,
  },

  // ─── LAYOUT & SHELL ──────────────────────────────────────────────────
  {
    id: "split-view",
    name: "SplitView",
    modulePath: "rune_kit::shell::split_view",
    sourceFile: "crates/rune-kit/src/shell/split_view.rs",
    category: "Layout & Shell",
    scenePrefix: "shell-split",
    summary:
      "Resizable dual-pane workspace shell with draggable hairline sash and min/max clamping.",
    description:
      "Core primitive of rune_kit::shell for IDE sidebars, inspector panes, and live preview editors.",
    platforms: ["desktop", "web"],
    cargoFeature: "shell",
    a11yRole: "Splitter",
    a11yNotes:
      "Sash supports keyboard arrow resizing with min/max announcements.",
    propControls: [
      {
        key: "ratio",
        label: "Sidebar Width (px)",
        type: "number",
        defaultValue: 220,
        min: 140,
        max: 320,
        step: 10,
      },
      {
        key: "collapsible",
        label: "Collapsible",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "SplitView::horizontal()",
        signature: "Self",
        defaultValue: "—",
        description: "Places panes left and right.",
      },
      {
        method: ".initial_size(px)",
        signature: "f32",
        defaultValue: "240.0",
        description: "Starting width of primary pane.",
      },
      {
        method: ".min_size(px)",
        signature: "f32",
        defaultValue: "160.0",
        description: "Lower clamp bound during drag.",
      },
      {
        method: ".collapsible(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Allows collapsing sidebar to zero.",
      },
    ],
    stories: [
      {
        id: "ide",
        label: "IDE Layout",
        sceneSuffix: "ide",
        description: "Draggable sidebar beside canvas.",
        propsPatch: { ratio: 220, collapsible: true },
      },
    ],
    sourceExcerpt: `pub struct SplitView<S> {
    leading: El<S>,
    trailing: El<S>,
    initial_size: f32,
    min_size: f32,
    collapsible: bool,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::shell::SplitView;
use rune_kit::Kit;

pub fn workspace_split(sidebar: El<AppState>, main: El<AppState>, k: &Kit) -> El<AppState> {
    SplitView::horizontal()
        .initial_size(${Number(props.ratio) || 220}.0)
        .min_size(140.0)
        .collapsible(${Boolean(props.collapsible)})
        .leading(sidebar)
        .trailing(main)
        .build(k)
}`,
  },
  {
    id: "data-table",
    name: "DataTable",
    modulePath: "rune_kit::table",
    sourceFile: "crates/rune-kit/src/table.rs",
    category: "Layout & Shell",
    scenePrefix: "ui-table",
    summary:
      "Virtualized data table with sortable columns, tabular numeric alignment, and row selection.",
    description:
      "Renders dense datasets smoothly at 120Hz by recycling offscreen rows and keeping numeric columns strictly right-aligned.",
    platforms: ["desktop", "web"],
    cargoFeature: "table",
    a11yRole: "Table",
    a11yNotes: "Full row/column header semantics and arrow-key cell traversal.",
    propControls: [
      {
        key: "striped",
        label: "Zebra Stripes",
        type: "boolean",
        defaultValue: false,
      },
      {
        key: "compact",
        label: "Compact Rows",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "DataTable::new(rows)",
        signature: "&[T]",
        defaultValue: "—",
        description: "Data slice backed by virtual scroll window.",
      },
      {
        method: ".column(def)",
        signature: "ColumnDef<T>",
        defaultValue: "—",
        description: "Adds sortable/aligned column descriptor.",
      },
      {
        method: ".striped(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Alternates subtle row background tint.",
      },
      {
        method: ".compact(flag)",
        signature: "bool",
        defaultValue: "false",
        description: "Uses 36px high-density row height.",
      },
    ],
    stories: [
      {
        id: "default",
        label: "Crates Index",
        sceneSuffix: "crates",
        description: "Tabular crate inventory with sorting.",
        propsPatch: { striped: false, compact: true },
      },
    ],
    sourceExcerpt: `pub struct DataTable<'a, T, S> {
    rows: &'a [T],
    columns: Vec<ColumnDef<T>>,
    striped: bool,
    compact: bool,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{ColumnDef, DataTable, Kit};

pub fn crate_table(s: &AppState, k: &Kit) -> El<AppState> {
    DataTable::new(&s.crates)
        .column(ColumnDef::text("Crate", |r| &r.name))
        .column(ColumnDef::text("Target", |r| &r.target))
        .column(ColumnDef::number("Components", |r| r.count))
        .striped(${Boolean(props.striped)})
        .compact(${Boolean(props.compact)})
        .build(k)
}`,
  },
  {
    id: "tree-view",
    name: "TreeView",
    modulePath: "rune_kit::tree",
    sourceFile: "crates/rune-kit/src/tree.rs",
    category: "Layout & Shell",
    scenePrefix: "ui-tree",
    summary:
      "Virtualized hierarchical tree explorer for project files, AST nodes, and layer stacks.",
    description:
      "Supports expand/collapse chevrons, keyboard navigation, drag reordering, and inline rename hooks matching rune_kit::shell sidebars.",
    platforms: ["desktop", "web"],
    cargoFeature: "tree",
    a11yRole: "Tree",
    a11yNotes:
      "Up/Down navigate visible nodes; Left/Right collapse or expand folders.",
    propControls: [
      {
        key: "showGuides",
        label: "Indent Guides",
        type: "boolean",
        defaultValue: true,
      },
    ],
    apiRows: [
      {
        method: "TreeView::new(nodes)",
        signature: "&[TreeNode]",
        defaultValue: "—",
        description: "Root node list.",
      },
      {
        method: ".show_guides(flag)",
        signature: "bool",
        defaultValue: "true",
        description: "Draws hairline vertical nesting guides.",
      },
      {
        method: ".on_select(f)",
        signature: "Fn(&mut S, NodeId)",
        defaultValue: "None",
        description: "Fired on node activation.",
      },
    ],
    stories: [
      {
        id: "repo",
        label: "Repo Layout",
        sceneSuffix: "repo",
        description: "anomalyco/rune crate structure.",
        propsPatch: { showGuides: true },
      },
    ],
    sourceExcerpt: `pub struct TreeView<'a, S> {
    nodes: &'a [TreeNode],
    show_guides: bool,
    on_select: Option<Box<dyn Fn(&mut S, NodeId) + 'a>>,
}`,
    buildSnippet: (props) => `use rune::prelude::*;
use rune_kit::{Kit, TreeView};

pub fn file_explorer(s: &AppState, k: &Kit) -> El<AppState> {
    TreeView::new(&s.files)
        .show_guides(${Boolean(props.showGuides)})
        .on_select(|s: &mut AppState, id| s.open_file(id))
        .build(k)
}`,
  },
];

export function getComponentById(id: string): ComponentDoc | undefined {
  return RUNE_COMPONENTS.find((c) => c.id === id);
}

export function getDefaultProps(
  component: ComponentDoc,
): Record<string, string | boolean | number> {
  const result: Record<string, string | boolean | number> = {};
  for (const ctrl of component.propControls) {
    result[ctrl.key] = ctrl.defaultValue;
  }
  return result;
}
