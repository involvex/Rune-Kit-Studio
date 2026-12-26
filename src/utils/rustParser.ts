import { getComponentById, getDefaultProps } from "../data/components";
import { PlatformTarget } from "../types/rune";

export interface ParseDiagnostic {
  severity: "error" | "warning";
  message: string;
  line?: number;
}

export interface ParsedRustPreview {
  componentId: string;
  componentName: string;
  props: Record<string, string | boolean | number>;
  detectedPlatform: PlatformTarget | null;
  parsedKeys: string[];
  diagnostics: ParseDiagnostic[];
}

function unescapeRustString(raw: string): string {
  return raw.replace(/\\"/g, '"').replace(/\\n/g, "\n").replace(/\\\\/g, "\\");
}

function pascalToKebab(raw: string): string {
  return raw
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/_/g, "-")
    .toLowerCase();
}

function extractStringArg(code: string, pattern: RegExp): string | undefined {
  const m = code.match(pattern);
  if (!m || m[1] === undefined) return undefined;
  return unescapeRustString(m[1]);
}

function extractBoolArg(code: string, pattern: RegExp): boolean | undefined {
  const m = code.match(pattern);
  if (!m || !m[1]) return undefined;
  return m[1] === "true";
}

function extractNumberArg(code: string, pattern: RegExp): number | undefined {
  const m = code.match(pattern);
  if (!m || !m[1]) return undefined;
  const num = Number(m[1]);
  return Number.isFinite(num) ? num : undefined;
}

function extractEnumArg(code: string, pattern: RegExp): string | undefined {
  const m = code.match(pattern);
  if (!m || !m[1]) return undefined;
  return pascalToKebab(m[1]);
}

const COMPONENT_PATTERNS: { id: string; regex: RegExp }[] = [
  { id: "button", regex: /\bButton::new\s*\(/ },
  { id: "badge", regex: /\bBadge::new\s*\(/ },
  { id: "keybind", regex: /\bKeybind::new\s*\(/ },
  { id: "card", regex: /\bCard::new\s*\(/ },
  { id: "callout", regex: /\bCallout::new\s*\(/ },
  { id: "divider", regex: /\bDivider::(horizontal|vertical)\s*\(/ },
  { id: "tooltip", regex: /\bTooltip::new\s*\(/ },
  { id: "text-input", regex: /\bTextInput::new\s*\(/ },
  { id: "text-area", regex: /\bTextArea::new\s*\(/ },
  { id: "field", regex: /\bField::new\s*\(/ },
  { id: "checkbox", regex: /\bCheckbox::new\s*\(/ },
  { id: "switch", regex: /\bSwitch::new\s*\(/ },
  { id: "select", regex: /\bSelect::new\s*\(/ },
  { id: "combobox", regex: /\bCombobox::new\s*\(/ },
  { id: "progress", regex: /\bProgress::new\s*\(/ },
  { id: "spinner", regex: /\bSpinner::new\s*\(/ },
  { id: "skeleton", regex: /\bSkeleton::(line|circle)\s*\(/ },
  { id: "toast", regex: /\bToastItem::new\s*\(|\bToastRegion::new\s*\(/ },
  { id: "tabs", regex: /\bTabs::new\s*\(/ },
  { id: "accordion", regex: /\bAccordion::new\s*\(/ },
  { id: "dialog", regex: /\bDialog::new\s*\(/ },
  { id: "popover", regex: /\bPopover::new\s*\(/ },
  { id: "split-view", regex: /\bSplitView::horizontal\s*\(/ },
  { id: "data-table", regex: /\bDataTable::new\s*\(/ },
  { id: "tree-view", regex: /\bTreeView::new\s*\(/ },
];

export function detectSyntaxDiagnostics(code: string): ParseDiagnostic[] {
  const diagnostics: ParseDiagnostic[] = [];
  const lines = code.split("\n");

  let braceBalance = 0;
  let parenBalance = 0;
  let inString = false;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      const next = line[i + 1];

      if (!inString && ch === "/" && next === "/") {
        break; // line comment
      }
      if (ch === '"' && line[i - 1] !== "\\") {
        inString = !inString;
        continue;
      }
      if (inString) continue;

      if (ch === "{") braceBalance++;
      else if (ch === "}") braceBalance--;
      else if (ch === "(") parenBalance++;
      else if (ch === ")") parenBalance--;
    }
    if (inString) {
      diagnostics.push({
        severity: "error",
        line: lineIdx + 1,
        message: "Unclosed string literal detected.",
      });
      inString = false;
    }
  }

  if (braceBalance !== 0) {
    diagnostics.push({
      severity: "error",
      message:
        braceBalance > 0
          ? `Missing ${braceBalance} closing brace(s) "}".`
          : `Unexpected extra closing brace "}".`,
    });
  }

  if (parenBalance !== 0) {
    diagnostics.push({
      severity: "error",
      message:
        parenBalance > 0
          ? `Missing ${parenBalance} closing parenthesis ")".`
          : `Unexpected extra closing parenthesis ")".`,
    });
  }

  return diagnostics;
}

export function detectPlatformFromRust(code: string): PlatformTarget | null {
  if (/android_main|target_os\s*=\s*"android"/.test(code)) return "android";
  if (/wasm_bindgen|target_arch\s*=\s*"wasm32"|rune::web::mount/.test(code))
    return "web";
  if (/fn main\s*\(|rune::run\s*\(/.test(code)) return "desktop";
  return null;
}

export function parseRustToPreview(
  code: string,
  fallbackComponentId = "button",
): ParsedRustPreview {
  const diagnostics = detectSyntaxDiagnostics(code);
  const detectedPlatform = detectPlatformFromRust(code);

  // Detect component from constructor call
  let matchedId = fallbackComponentId;
  for (const entry of COMPONENT_PATTERNS) {
    if (entry.regex.test(code)) {
      matchedId = entry.id;
      break;
    }
  }

  const doc = getComponentById(matchedId) || getComponentById("button")!;
  const props: Record<string, string | boolean | number> = getDefaultProps(doc);
  const parsedKeys: string[] = [];

  const setParsed = (
    key: string,
    value: string | boolean | number | undefined,
  ) => {
    if (value === undefined) return;
    const ctrl = doc.propControls.find((c) => c.key === key);
    if (ctrl?.type === "select" && ctrl.options) {
      const valid = ctrl.options.some((o) => o.value === value);
      if (!valid) {
        diagnostics.push({
          severity: "warning",
          message: `Unknown ${ctrl.label.toLowerCase()} value "${value}". Using "${String(props[key])}".`,
        });
        return;
      }
    }
    props[key] = value;
    parsedKeys.push(key);
  };

  switch (doc.id) {
    case "button": {
      setParsed(
        "label",
        extractStringArg(code, /Button::new\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "variant",
        extractEnumArg(
          code,
          /\.variant\(\s*ButtonVariant::([A-Za-z0-9_]+)\s*\)/,
        ),
      );
      setParsed(
        "size",
        extractEnumArg(code, /\.size\(\s*ButtonSize::([A-Za-z0-9_]+)\s*\)/),
      );
      setParsed(
        "loading",
        extractBoolArg(code, /\.loading\(\s*(true|false)\s*\)/),
      );
      setParsed(
        "disabled",
        extractBoolArg(code, /\.disabled\(\s*(true|false)\s*\)/),
      );
      if (/\.icon\(\s*Icon::/.test(code)) setParsed("withIcon", true);
      else setParsed("withIcon", false);
      break;
    }
    case "badge": {
      setParsed(
        "label",
        extractStringArg(code, /Badge::new\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "tone",
        extractEnumArg(code, /\.tone\(\s*Tone::([A-Za-z0-9_]+)\s*\)/),
      );
      setParsed(
        "outlined",
        extractBoolArg(code, /\.outlined\(\s*(true|false)\s*\)/),
      );
      break;
    }
    case "keybind": {
      setParsed(
        "keys",
        extractStringArg(code, /Keybind::new\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "subtle",
        extractBoolArg(code, /\.subtle\(\s*(true|false)\s*\)/),
      );
      break;
    }
    case "card": {
      setParsed(
        "title",
        extractStringArg(code, /\.title\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "subtitle",
        extractStringArg(code, /\.child\(\s*text\(\s*"((?:\\.|[^"\\])*)"/),
      );
      setParsed(
        "variant",
        extractEnumArg(code, /\.variant\(\s*CardVariant::([A-Za-z0-9_]+)\s*\)/),
      );
      setParsed("showFooter", /\.footer\s*\(/.test(code));
      break;
    }
    case "callout": {
      setParsed(
        "tone",
        extractEnumArg(
          code,
          /Callout::new\(\s*CalloutTone::([A-Za-z0-9_]+)\s*\)/,
        ),
      );
      setParsed(
        "title",
        extractStringArg(code, /\.title\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "body",
        extractStringArg(code, /\.body\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      break;
    }
    case "divider": {
      if (/Divider::vertical\s*\(/.test(code))
        setParsed("orientation", "vertical");
      else if (/Divider::horizontal\s*\(/.test(code))
        setParsed("orientation", "horizontal");
      const label = extractStringArg(
        code,
        /\.label\(\s*"((?:\\.|[^"\\])*)"\s*\)/,
      );
      setParsed("label", label ?? "");
      break;
    }
    case "tooltip": {
      setParsed(
        "text",
        extractStringArg(code, /Tooltip::new\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "placement",
        extractEnumArg(code, /\.placement\(\s*Placement::([A-Za-z0-9_]+)\s*\)/),
      );
      setParsed(
        "shortcut",
        extractStringArg(code, /\.keybind\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      break;
    }
    case "text-input": {
      setParsed(
        "placeholder",
        extractStringArg(code, /\.placeholder\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "invalid",
        extractBoolArg(code, /\.invalid\(\s*(true|false)\s*\)/) ?? false,
      );
      setParsed(
        "disabled",
        extractBoolArg(code, /\.disabled\(\s*(true|false)\s*\)/) ?? false,
      );
      setParsed(
        "clearable",
        extractBoolArg(code, /\.clearable\(\s*(true|false)\s*\)/) ?? false,
      );
      break;
    }
    case "text-area": {
      setParsed(
        "placeholder",
        extractStringArg(code, /\.placeholder\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed("rows", extractNumberArg(code, /\.rows\(\s*(\d+)\s*\)/));
      setParsed(
        "autoGrow",
        extractBoolArg(code, /\.auto_grow\(\s*(true|false)\s*\)/),
      );
      break;
    }
    case "field": {
      setParsed(
        "label",
        extractStringArg(code, /Field::new\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "helper",
        extractStringArg(code, /\.helper\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "error",
        extractStringArg(
          code,
          /\.error\(\s*Some\(\s*"((?:\\.|[^"\\])*)"\s*\)\s*\)/,
        ) ?? "",
      );
      setParsed(
        "required",
        extractBoolArg(code, /\.required\(\s*(true|false)\s*\)/),
      );
      break;
    }
    case "checkbox": {
      setParsed(
        "label",
        extractStringArg(code, /\.label\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "checked",
        extractBoolArg(code, /Checkbox::new\(\s*(true|false)\s*\)/),
      );
      setParsed(
        "indeterminate",
        extractBoolArg(code, /\.indeterminate\(\s*(true|false)\s*\)/) ?? false,
      );
      setParsed(
        "disabled",
        extractBoolArg(code, /\.disabled\(\s*(true|false)\s*\)/) ?? false,
      );
      break;
    }
    case "switch": {
      setParsed(
        "label",
        extractStringArg(code, /\.label\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "checked",
        extractBoolArg(code, /Switch::new\(\s*(true|false)\s*\)/),
      );
      setParsed(
        "disabled",
        extractBoolArg(code, /\.disabled\(\s*(true|false)\s*\)/) ?? false,
      );
      break;
    }
    case "select": {
      setParsed(
        "placeholder",
        extractStringArg(code, /\.placeholder\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "disabled",
        extractBoolArg(code, /\.disabled\(\s*(true|false)\s*\)/) ?? false,
      );
      break;
    }
    case "combobox": {
      setParsed(
        "placeholder",
        extractStringArg(code, /\.placeholder\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "query",
        extractStringArg(code, /\.query\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      break;
    }
    case "progress": {
      const raw = extractNumberArg(
        code,
        /Progress::new\(\s*([0-9]*\.?[0-9]+)\s*\)/,
      );
      if (raw !== undefined) {
        const pct = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
        setParsed("value", Math.min(100, Math.max(0, pct)));
      }
      setParsed(
        "showLabel",
        extractBoolArg(code, /\.show_label\(\s*(true|false)\s*\)/),
      );
      setParsed(
        "indeterminate",
        extractBoolArg(code, /\.indeterminate\(\s*(true|false)\s*\)/) ?? false,
      );
      break;
    }
    case "spinner": {
      setParsed(
        "size",
        extractEnumArg(code, /\.size\(\s*SpinnerSize::([A-Za-z0-9_]+)\s*\)/),
      );
      setParsed(
        "label",
        extractStringArg(code, /\.label\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      break;
    }
    case "skeleton": {
      setParsed("showAvatar", /Skeleton::circle\s*\(/.test(code));
      const lineCount = (code.match(/Skeleton::line\s*\(/g) || []).length;
      if (lineCount > 0) setParsed("lines", Math.min(6, lineCount));
      break;
    }
    case "toast": {
      setParsed(
        "title",
        extractStringArg(
          code,
          /ToastItem::new\(\s*\d+\s*,\s*"((?:\\.|[^"\\])*)"\s*\)/,
        ),
      );
      setParsed(
        "description",
        extractStringArg(code, /\.description\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "tone",
        extractEnumArg(code, /\.tone\(\s*Tone::([A-Za-z0-9_]+)\s*\)/),
      );
      break;
    }
    case "tabs": {
      setParsed(
        "variant",
        extractEnumArg(code, /\.variant\(\s*TabsVariant::([A-Za-z0-9_]+)\s*\)/),
      );
      setParsed(
        "fullWidth",
        extractBoolArg(code, /\.full_width\(\s*(true|false)\s*\)/),
      );
      break;
    }
    case "accordion": {
      setParsed(
        "multiple",
        extractBoolArg(code, /\.multiple\(\s*(true|false)\s*\)/),
      );
      break;
    }
    case "dialog": {
      setParsed(
        "title",
        extractStringArg(code, /\.title\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "description",
        extractStringArg(code, /\.body\(\s*text\(\s*"((?:\\.|[^"\\])*)"/),
      );
      setParsed(
        "confirmLabel",
        extractStringArg(
          code,
          /Button::new\(\s*"((?:\\.|[^"\\])*)"\s*\)\.variant\(ButtonVariant::Contrast\)/,
        ),
      );
      setParsed(
        "dismissible",
        extractBoolArg(code, /\.dismissible\(\s*(true|false)\s*\)/),
      );
      break;
    }
    case "popover": {
      setParsed(
        "triggerLabel",
        extractStringArg(code, /Button::new\(\s*"((?:\\.|[^"\\])*)"\s*\)/),
      );
      setParsed(
        "placement",
        extractEnumArg(code, /\.placement\(\s*Placement::([A-Za-z0-9_]+)\s*\)/),
      );
      break;
    }
    case "split-view": {
      const sz = extractNumberArg(
        code,
        /\.initial_size\(\s*([0-9]*\.?[0-9]+)\s*\)/,
      );
      if (sz !== undefined)
        setParsed("ratio", Math.min(320, Math.max(140, Math.round(sz))));
      setParsed(
        "collapsible",
        extractBoolArg(code, /\.collapsible\(\s*(true|false)\s*\)/),
      );
      break;
    }
    case "data-table": {
      setParsed(
        "striped",
        extractBoolArg(code, /\.striped\(\s*(true|false)\s*\)/),
      );
      setParsed(
        "compact",
        extractBoolArg(code, /\.compact\(\s*(true|false)\s*\)/),
      );
      break;
    }
    case "tree-view": {
      setParsed(
        "showGuides",
        extractBoolArg(code, /\.show_guides\(\s*(true|false)\s*\)/),
      );
      break;
    }
  }

  return {
    componentId: doc.id,
    componentName: doc.name,
    props,
    detectedPlatform,
    parsedKeys: Array.from(new Set(parsedKeys)),
    diagnostics,
  };
}
