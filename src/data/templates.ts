import { ProjectTemplate } from "../types/rune";

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: "app-shell",
    name: "Desktop App Shell",
    description:
      "Split-pane IDE layout combining rune_kit::shell::SplitView, TreeView file explorer, Tabs, and status Toolbar.",
    primaryPlatform: "desktop",
    supportedPlatforms: ["desktop", "web"],
    kitPreset: "opencode",
    componentIds: [
      "split-view",
      "tree-view",
      "tabs",
      "button",
      "keybind",
      "badge",
    ],
    codeFile: "src/app_shell.rs",
    rustCode: `use rune::prelude::*;
use rune_kit::shell::SplitView;
use rune_kit::{Badge, Button, ButtonVariant, Keybind, Kit, Tabs, TabsVariant, Tone, TreeView};

pub fn view(s: &AppState, k: &Kit) -> El<AppState> {
    let sidebar = col().gap(k.space.sm).p(k.space.md)
        .bg(k.palette.surface)
        .child(row().justify_between().items_center()
            .child(text("Workspace").bold())
            .child(Badge::new("dev").tone(Tone::Neutral).outlined(true).build(k)))
        .child(TreeView::new(&s.files).show_guides(true).build(k));

    let main = col().gap(k.space.md).p(k.space.lg).grow(1.0)
        .child(row().justify_between().items_center()
            .child(Tabs::new(&["Preview", "Source", "Tokens"], s.active_tab).variant(TabsVariant::Segmented).build(k))
            .child(row().gap(k.space.sm).items_center()
                .child(Keybind::new("Cmd+K").subtle(true).build(k))
                .child(Button::new("Build").variant(ButtonVariant::Contrast).build(k))));

    SplitView::horizontal()
        .initial_size(240.0)
        .collapsible(true)
        .leading(sidebar)
        .trailing(main)
        .build(k)
}`,
  },
  {
    id: "settings-panel",
    name: "Settings & Preferences",
    description:
      "Clean single-column preferences form using Card, Field, TextInput, Select, Switch, Callout, and Save action.",
    primaryPlatform: "desktop",
    supportedPlatforms: ["desktop", "android", "web"],
    kitPreset: "neutral",
    componentIds: [
      "card",
      "field",
      "text-input",
      "select",
      "switch",
      "callout",
      "button",
      "divider",
    ],
    codeFile: "src/settings.rs",
    rustCode: `use rune::prelude::*;
use rune_kit::{Button, ButtonVariant, Callout, CalloutTone, Card, Divider, Field, Kit, Select, Switch, TextInput};

pub fn settings_view(s: &AppState, k: &Kit) -> El<AppState> {
    col().gap(k.space.lg).p(k.space.xl).max_w(640.0)
        .child(Callout::new(CalloutTone::Info)
            .title("Live token sync")
            .body("Changes take effect immediately across Desktop, Android, and Web builds.")
            .build(k))
        .child(Card::new().title("Project Configuration")
            .child(Field::new("Crate Name")
                .required(true)
                .helper("Used in Cargo.toml and bundle identifiers.")
                .control(TextInput::new(&s.crate_name).clearable(true).build(k))
                .build(k))
            .child(Divider::horizontal().build(k))
            .child(Switch::new(s.gpu_accel).label("Hardware GPU acceleration").build(k))
            .footer(Button::new("Save changes").variant(ButtonVariant::Contrast).build(k))
            .build(k))
}`,
  },
  {
    id: "data-workspace",
    name: "Data Workspace",
    description:
      "High-density inventory view pairing virtualized DataTable, Combobox quick filter, Progress indicator, and Dialog.",
    primaryPlatform: "web",
    supportedPlatforms: ["desktop", "web"],
    kitPreset: "palette",
    componentIds: [
      "data-table",
      "combobox",
      "progress",
      "badge",
      "dialog",
      "toast",
    ],
    codeFile: "src/data_workspace.rs",
    rustCode: `use rune::prelude::*;
use rune_kit::{Badge, Button, ButtonVariant, Combobox, DataTable, Dialog, Kit, Progress, ToastRegion, Tone};

pub fn data_view(s: &AppState, k: &Kit) -> El<AppState> {
    col().gap(k.space.md).p(k.space.lg).grow(1.0)
        .child(row().justify_between().items_center().gap(k.space.md)
            .child(Combobox::new(&s.modules).query(&s.query).placeholder("Filter crates...").build(k))
            .child(row().gap(k.space.sm).items_center()
                .child(Badge::new("Synced").tone(Tone::Success).build(k))
                .child(Button::new("Export").variant(ButtonVariant::Contrast).on_press(|s: &mut AppState| s.export_open = true).build(k))))
        .child(Progress::new(0.74).show_label(true).build(k))
        .child(DataTable::new(&s.crates).compact(true).build(k))
        .child(Dialog::new(s.export_open).title("Export CSV").build(k))
        .child(ToastRegion::new(&s.toasts).build(k))
}`,
  },
  {
    id: "mobile-feed",
    name: "Android Touch Starter",
    description:
      "Touch-first mobile layout sized for 44dp tap targets using Card, Badge, Tabs, TextArea composer, and bottom ToastRegion.",
    primaryPlatform: "android",
    supportedPlatforms: ["android", "desktop", "web"],
    kitPreset: "opencode",
    componentIds: ["card", "badge", "tabs", "text-area", "button", "toast"],
    codeFile: "src/mobile_feed.rs",
    rustCode: `use rune::prelude::*;
use rune_kit::{Badge, Button, ButtonSize, ButtonVariant, Card, Kit, Tabs, TextArea, Tone};

pub fn mobile_view(s: &AppState, k: &Kit) -> El<AppState> {
    col().gap(k.space.md).p(k.space.md).grow(1.0)
        .child(Tabs::new(&["Feed", "Saved"], s.active_tab).full_width(true).build(k))
        .child(Card::new().title("Release 0.4")
            .child(Badge::new("Android NDK").tone(Tone::Accent).build(k))
            .child(text("Smooth 120Hz scrolling backed by wgpu Vulkan.").color(k.palette.text_muted))
            .build(k))
        .child(TextArea::new(&s.notes).rows(3).auto_grow(true).placeholder("Add note...").build(k))
        .child(Button::new("Post update")
            .variant(ButtonVariant::Contrast)
            .size(ButtonSize::Lg)
            .build(k))
}`,
  },
];
