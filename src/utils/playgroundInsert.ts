import { ComponentDoc, SnippetContext } from "../types/rune";

export interface InsertComponentResult {
  code: string;
  insertedComponentId: string;
  addedSymbols: string[];
  functionName: string | null;
}

export function extractImportsAndBody(snippet: string): {
  symbols: string[];
  body: string;
} {
  const lines = snippet.split("\n");
  const symbolSet = new Set<string>();
  const bodyLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^use\s+rune::prelude::\*;\s*$/.test(trimmed)) {
      continue;
    }
    const multiMatch = trimmed.match(/^use\s+rune_kit::\{([^}]+)\};\s*$/);
    if (multiMatch) {
      for (const part of multiMatch[1].split(",")) {
        const sym = part.trim();
        if (sym) symbolSet.add(sym);
      }
      continue;
    }
    const singleMatch = trimmed.match(/^use\s+rune_kit::([A-Za-z0-9_]+);\s*$/);
    if (singleMatch) {
      symbolSet.add(singleMatch[1]);
      continue;
    }
    bodyLines.push(line);
  }

  return {
    symbols: Array.from(symbolSet).sort(),
    body: bodyLines.join("\n").trim(),
  };
}

export function mergeRuneKitImports(
  code: string,
  newSymbols: string[],
): { code: string; addedSymbols: string[]; headerDelta: number } {
  if (newSymbols.length === 0) {
    return { code, addedSymbols: [], headerDelta: 0 };
  }

  const multiRegex = /^([ \t]*use\s+rune_kit::\{)([^}]+)(\};)/m;
  const multiMatch = code.match(multiRegex);

  if (multiMatch && multiMatch.index !== undefined) {
    const existing = multiMatch[2]
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const existingSet = new Set(existing);
    const addedSymbols = newSymbols.filter((s) => !existingSet.has(s));

    if (addedSymbols.length === 0) {
      return { code, addedSymbols: [], headerDelta: 0 };
    }

    const merged = Array.from(new Set([...existing, ...addedSymbols])).sort();
    const replacement = `${multiMatch[1]}${merged.join(", ")}${multiMatch[3]}`;
    const updated =
      code.slice(0, multiMatch.index) +
      replacement +
      code.slice(multiMatch.index + multiMatch[0].length);
    return {
      code: updated,
      addedSymbols,
      headerDelta: replacement.length - multiMatch[0].length,
    };
  }

  const preludeRegex = /^([ \t]*use\s+rune::prelude::\*;[ \t]*)$/m;
  const preludeMatch = code.match(preludeRegex);
  const sorted = Array.from(new Set(newSymbols)).sort();
  const importLine = `use rune_kit::{${sorted.join(", ")}};`;

  if (preludeMatch && preludeMatch.index !== undefined) {
    const insertAt = preludeMatch.index + preludeMatch[0].length;
    const insertion = `\n${importLine}`;
    return {
      code: code.slice(0, insertAt) + insertion + code.slice(insertAt),
      addedSymbols: sorted,
      headerDelta: insertion.length,
    };
  }

  const fullHeader = `use rune::prelude::*;\n${importLine}\n\n`;
  return {
    code: fullHeader + code,
    addedSymbols: sorted,
    headerDelta: fullHeader.length,
  };
}

function deduplicateFunctionName(
  body: string,
  existingCode: string,
): { body: string; functionName: string | null } {
  const fnMatch = body.match(/\bpub\s+fn\s+([a-zA-Z0-9_]+)\s*\(/);
  if (!fnMatch) {
    return { body, functionName: null };
  }
  const baseName = fnMatch[1];
  let candidate = baseName;
  let counter = 2;
  while (new RegExp(`\\bfn\\s+${candidate}\\s*\\(`).test(existingCode)) {
    candidate = `${baseName}_${counter}`;
    counter++;
  }
  if (candidate === baseName) {
    return { body, functionName: candidate };
  }
  return {
    body: body.replace(
      new RegExp(`\\b(pub\\s+fn\\s+)${baseName}(\\s*\\()`),
      `$1${candidate}$2`,
    ),
    functionName: candidate,
  };
}

function findSafeInsertOffset(code: string): number {
  const markers = [
    /^\/\/ Desktop entry/m,
    /^\/\/ Android entry/m,
    /^\/\/ Web \(Wasm\) entry/m,
    /^#\[cfg\(target_(?:os|arch)/m,
    /^pub fn main\s*\(/m,
  ];
  let earliest = code.length;
  for (const marker of markers) {
    const match = code.match(marker);
    if (match && match.index !== undefined && match.index < earliest) {
      earliest = match.index;
    }
  }
  return earliest;
}

export function insertComponentIntoRustCode(
  existingCode: string,
  component: ComponentDoc,
  props: Record<string, string | boolean | number>,
  ctx: SnippetContext,
  cursorIndex?: number,
): InsertComponentResult {
  const rawSnippet = component.buildSnippet(props, ctx);
  const { symbols, body } = extractImportsAndBody(rawSnippet);
  const { code: withImports, addedSymbols, headerDelta } = mergeRuneKitImports(
    existingCode,
    symbols,
  );
  const { body: finalBody, functionName } = deduplicateFunctionName(
    body,
    withImports,
  );

  // Determine insertion offset
  const lastUseMatch = Array.from(
    withImports.matchAll(/^use\s+[^\n]+;\s*$/gm),
  ).pop();
  const minSafeOffset = lastUseMatch
    ? (lastUseMatch.index ?? 0) + lastUseMatch[0].length
    : 0;

  let targetOffset: number;
  if (
    typeof cursorIndex === "number" &&
    cursorIndex > 0 &&
    cursorIndex + headerDelta >= minSafeOffset
  ) {
    targetOffset = Math.min(cursorIndex + headerDelta, withImports.length);
  } else {
    targetOffset = findSafeInsertOffset(withImports);
  }

  const before = withImports.slice(0, targetOffset).replace(/\s+$/, "");
  const after = withImports.slice(targetOffset).replace(/^\s+/, "");

  const pieces = [before, finalBody];
  if (after) pieces.push(after);

  return {
    code: pieces.filter(Boolean).join("\n\n"),
    insertedComponentId: component.id,
    addedSymbols,
    functionName,
  };
}
