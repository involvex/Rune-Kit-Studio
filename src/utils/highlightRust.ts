export type TokenKind =
  | "plain"
  | "keyword"
  | "type"
  | "string"
  | "comment"
  | "number"
  | "macro"
  | "attr";

export interface CodeToken {
  kind: TokenKind;
  value: string;
}

const RUST_KEYWORDS = new Set([
  "as",
  "async",
  "await",
  "break",
  "const",
  "continue",
  "crate",
  "dyn",
  "else",
  "enum",
  "extern",
  "false",
  "fn",
  "for",
  "if",
  "impl",
  "in",
  "let",
  "loop",
  "match",
  "mod",
  "move",
  "mut",
  "pub",
  "ref",
  "return",
  "self",
  "Self",
  "static",
  "struct",
  "super",
  "trait",
  "true",
  "type",
  "unsafe",
  "use",
  "where",
  "while",
]);

const TOML_KEYWORDS = new Set(["true", "false"]);

export function tokenizeCode(
  code: string,
  language: "rust" | "toml" | "bash" | "html" | "markdown" = "rust",
): CodeToken[] {
  if (language === "html" || language === "markdown") {
    return [{ kind: "plain", value: code }];
  }

  const tokens: CodeToken[] = [];
  let i = 0;

  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];

    // Comments
    if (language === "rust" && ch === "/" && next === "/") {
      const end = code.indexOf("\n", i);
      const sliceEnd = end === -1 ? code.length : end;
      tokens.push({ kind: "comment", value: code.slice(i, sliceEnd) });
      i = sliceEnd;
      continue;
    }

    if ((language === "toml" || language === "bash") && ch === "#") {
      const end = code.indexOf("\n", i);
      const sliceEnd = end === -1 ? code.length : end;
      tokens.push({ kind: "comment", value: code.slice(i, sliceEnd) });
      i = sliceEnd;
      continue;
    }

    // Rust attributes #[...]
    if (language === "rust" && ch === "#" && next === "[") {
      const close = code.indexOf("]", i);
      if (close !== -1) {
        tokens.push({ kind: "attr", value: code.slice(i, close + 1) });
        i = close + 1;
        continue;
      }
    }

    // Strings
    if (ch === '"' || ch === "'") {
      // Avoid breaking Rust lifetimes like 'a or &'static
      if (
        language === "rust" &&
        ch === "'" &&
        /[a-zA-Z_]/.test(next || "") &&
        code[i + 2] !== "'"
      ) {
        let end = i + 1;
        while (end < code.length && /[a-zA-Z0-9_]/.test(code[end])) end++;
        tokens.push({ kind: "type", value: code.slice(i, end) });
        i = end;
        continue;
      }
      let end = i + 1;
      while (end < code.length) {
        if (code[end] === "\\") {
          end += 2;
          continue;
        }
        if (code[end] === ch) {
          end++;
          break;
        }
        end++;
      }
      tokens.push({ kind: "string", value: code.slice(i, end) });
      i = end;
      continue;
    }

    // TOML section headers [package]
    if (
      language === "toml" &&
      ch === "[" &&
      (i === 0 || code[i - 1] === "\n")
    ) {
      const close = code.indexOf("]", i);
      if (close !== -1) {
        tokens.push({ kind: "type", value: code.slice(i, close + 1) });
        i = close + 1;
        continue;
      }
    }

    // Bash flags
    if (language === "bash" && ch === "-" && /[a-zA-Z-]/.test(next || "")) {
      let end = i + 1;
      while (end < code.length && /[a-zA-Z0-9_-]/.test(code[end])) end++;
      tokens.push({ kind: "type", value: code.slice(i, end) });
      i = end;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[a-zA-Z_]/.test(code[i - 1]))) {
      let end = i;
      while (end < code.length && /[0-9._xXabcdefABCDEF]/.test(code[end]))
        end++;
      tokens.push({ kind: "number", value: code.slice(i, end) });
      i = end;
      continue;
    }

    // Identifiers, keywords, macros, types
    if (/[a-zA-Z_]/.test(ch)) {
      let end = i;
      while (end < code.length && /[a-zA-Z0-9_]/.test(code[end])) end++;
      const word = code.slice(i, end);

      if (language === "rust") {
        if (code[end] === "!") {
          tokens.push({ kind: "macro", value: word + "!" });
          i = end + 1;
          continue;
        }
        if (RUST_KEYWORDS.has(word)) {
          tokens.push({ kind: "keyword", value: word });
        } else if (/^[A-Z]/.test(word)) {
          tokens.push({ kind: "type", value: word });
        } else {
          tokens.push({ kind: "plain", value: word });
        }
      } else if (language === "toml") {
        if (TOML_KEYWORDS.has(word)) {
          tokens.push({ kind: "keyword", value: word });
        } else if (code.slice(end).match(/^\s*=/)) {
          tokens.push({ kind: "attr", value: word });
        } else {
          tokens.push({ kind: "plain", value: word });
        }
      } else if (language === "bash") {
        if (
          word === "cargo" ||
          word === "run" ||
          word === "wasm-pack" ||
          word === "rune"
        ) {
          tokens.push({ kind: "keyword", value: word });
        } else {
          tokens.push({ kind: "plain", value: word });
        }
      } else {
        tokens.push({ kind: "plain", value: word });
      }
      i = end;
      continue;
    }

    // Plain punctuation/whitespace
    const last = tokens[tokens.length - 1];
    if (last && last.kind === "plain") {
      last.value += ch;
    } else {
      tokens.push({ kind: "plain", value: ch });
    }
    i++;
  }

  return tokens;
}
