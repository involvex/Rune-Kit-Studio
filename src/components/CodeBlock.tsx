import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { TokenKind, tokenizeCode } from "../utils/highlightRust";

interface CodeBlockProps {
  code: string;
  language?: "rust" | "toml" | "bash" | "html" | "markdown";
  title?: string;
  fileName?: string;
  showLineNumbers?: boolean;
  compact?: boolean;
  onDownload?: () => void;
}

const TOKEN_CLASSES: Record<TokenKind, string> = {
  plain: "text-slate-800 dark:text-slate-200",
  keyword: "text-[#C2410C] dark:text-[#FB923C] font-medium",
  type: "text-[#0369A1] dark:text-[#7DD3FC]",
  string: "text-[#15803D] dark:text-[#86EFAC]",
  comment: "text-slate-400 dark:text-slate-500 italic",
  number: "text-[#B45309] dark:text-[#FCD34D]",
  macro: "text-[#7C3AED] dark:text-[#C4B5FD]",
  attr: "text-[#0F766E] dark:text-[#5EEAD4]",
};

export function CodeBlock({
  code,
  language = "rust",
  title,
  fileName,
  showLineNumbers = true,
  compact = false,
  onDownload,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted clipboard environments
      const area = document.createElement("textarea");
      area.value = code;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDefaultDownload = () => {
    if (onDownload) {
      onDownload();
      return;
    }
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName || "snippet.rs";
    a.click();
    URL.revokeObjectURL(url);
  };

  const lines = code.split("\n");

  return (
    <div className="rounded-lg border border-slate-200 dark:border-[#232730] bg-white dark:bg-[#0F1115] overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 py-2 border-b border-slate-200 dark:border-[#232730] bg-slate-50/80 dark:bg-[#14171D]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-xs text-slate-600 dark:text-slate-300 truncate">
            {title || fileName || language}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {(fileName || onDownload) && (
            <button
              type="button"
              onClick={handleDefaultDownload}
              aria-label={`Download ${fileName || "file"}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            aria-label={
              copied
                ? "Copied snippet to clipboard"
                : `Copy ${title || "snippet"}`
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              copied
                ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10"
                : "text-slate-700 dark:text-slate-200 bg-white dark:bg-[#1C2029] border border-slate-200 dark:border-[#2B303C] hover:border-slate-300 dark:hover:border-slate-600"
            }`}
          >
            {copied ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>

      <div className={`overflow-x-auto ${compact ? "p-3" : "p-4"}`}>
        <pre className="font-mono text-[12.5px] leading-[1.65] m-0">
          <code>
            {lines.map((line, idx) => {
              const tokens = tokenizeCode(line, language);
              return (
                <div key={idx} className="flex">
                  {showLineNumbers && (
                    <span
                      aria-hidden="true"
                      className="select-none w-8 shrink-0 text-right pr-4 text-slate-300 dark:text-slate-600 tabular-nums"
                    >
                      {idx + 1}
                    </span>
                  )}
                  <span className="flex-1 whitespace-pre">
                    {tokens.length === 0
                      ? " "
                      : tokens.map((t, ti) => (
                          <span key={ti} className={TOKEN_CLASSES[t.kind]}>
                            {t.value}
                          </span>
                        ))}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    </div>
  );
}
