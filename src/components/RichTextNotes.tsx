import type { ReactNode } from "react";

export type InlineToken =
  | { type: "text"; value: string }
  | { type: "bold"; value: string }
  | { type: "italic"; value: string }
  | { type: "code"; value: string }
  | { type: "link"; label: string; href: string };

export type RichBlock =
  | { type: "paragraph"; tokens: InlineToken[] }
  | { type: "list"; items: InlineToken[][] };

const INLINE_PATTERN =
  /(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*|\[[^\]\n]+\]\((https?:\/\/[^\s)]+)\))/g;

export function parseRichTextInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  INLINE_PATTERN.lastIndex = 0;
  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push({ type: "bold", value: raw.slice(2, -2) });
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push({ type: "code", value: raw.slice(1, -1) });
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      tokens.push({ type: "italic", value: raw.slice(1, -1) });
    } else if (raw.startsWith("[") && match[2]) {
      const splitIdx = raw.indexOf("](");
      const label = raw.slice(1, splitIdx);
      const href = match[2];
      tokens.push({ type: "link", label, href });
    } else {
      tokens.push({ type: "text", value: raw });
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }
  return tokens;
}

export function parseRichTextBlocks(source: string): RichBlock[] {
  const normalized = source.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const lines = normalized.split("\n");
  const blocks: RichBlock[] = [];
  let currentList: InlineToken[][] = [];
  let currentParagraph: string[] = [];

  const flushList = () => {
    if (currentList.length > 0) {
      blocks.push({ type: "list", items: currentList });
      currentList = [];
    }
  };

  const flushParagraph = () => {
    if (currentParagraph.length > 0) {
      blocks.push({
        type: "paragraph",
        tokens: parseRichTextInline(currentParagraph.join(" ")),
      });
      currentParagraph = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      flushParagraph();
      continue;
    }

    const bulletMatch = /^[-*]\s+(.*)$/.exec(trimmed);
    if (bulletMatch) {
      flushParagraph();
      currentList.push(parseRichTextInline(bulletMatch[1]));
    } else {
      flushList();
      currentParagraph.push(trimmed);
    }
  }

  flushList();
  flushParagraph();
  return blocks;
}

function renderTokens(tokens: InlineToken[], keyPrefix: string): ReactNode[] {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case "bold":
        return (
          <strong
            key={key}
            className="font-semibold text-slate-900 dark:text-white"
          >
            {token.value}
          </strong>
        );
      case "italic":
        return (
          <em key={key} className="italic">
            {token.value}
          </em>
        );
      case "code":
        return (
          <code
            key={key}
            className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-white/10 font-mono text-[10.5px] text-slate-800 dark:text-slate-100"
          >
            {token.value}
          </code>
        );
      case "link":
        return (
          <a
            key={key}
            href={token.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[#D9480F]/60 text-[#C2410C] dark:text-[#FB923C] hover:opacity-80"
          >
            {token.label}
          </a>
        );
      default:
        return <span key={key}>{token.value}</span>;
    }
  });
}

interface RichTextNotesProps {
  content: string;
  compact?: boolean;
}

export function RichTextNotes({
  content,
  compact = false,
}: RichTextNotesProps) {
  const blocks = parseRichTextBlocks(content);
  if (blocks.length === 0) return null;

  return (
    <div
      className={`text-slate-600 dark:text-slate-300 leading-relaxed ${
        compact ? "text-[11px] space-y-1" : "text-xs space-y-1.5"
      }`}
    >
      {blocks.map((block, bIdx) => {
        if (block.type === "list") {
          return (
            <ul key={`b-${bIdx}`} className="list-disc pl-4 space-y-0.5">
              {block.items.map((item, iIdx) => (
                <li key={`i-${bIdx}-${iIdx}`}>
                  {renderTokens(item, `l-${bIdx}-${iIdx}`)}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={`b-${bIdx}`}>{renderTokens(block.tokens, `p-${bIdx}`)}</p>
        );
      })}
    </div>
  );
}
