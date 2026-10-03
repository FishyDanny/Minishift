/**
 * A small, safe Markdown subset for policy bodies (#110).
 *
 * Policies need headings, numbered clauses, bullet lists, emphasis and links,
 * and nothing else. This parses exactly that into a tree that the React
 * renderer turns into elements, so text is always escaped by React and raw
 * HTML in a body is shown as the literal characters the author typed. Links
 * only survive with http, https or mailto; anything else (javascript:, data:)
 * renders as plain text.
 *
 * Written here rather than pulled in as a dependency: the popular renderers
 * are ESM-only, which Create React App's Jest could not load (the client has
 * since moved to Vite and Vitest), and the subset is small enough to own and
 * test.
 */

export type MdInline =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; children: MdInline[] }
  | { kind: 'em'; children: MdInline[] }
  | { kind: 'code'; text: string }
  | { kind: 'link'; href: string; children: MdInline[] };

export type MdBlock =
  | { kind: 'heading'; level: 1 | 2 | 3; children: MdInline[] }
  | { kind: 'paragraph'; lines: MdInline[][] }
  | { kind: 'list'; ordered: boolean; start: number; items: MdInline[][] };

const SAFE_HREF = /^(https?:\/\/|mailto:)/i;

export function isSafeHref(href: string): boolean {
  return SAFE_HREF.test(href.trim());
}

interface InlineRule {
  pattern: RegExp;
  build: (_m: RegExpExecArray) => MdInline[];
}

const INLINE_RULES: InlineRule[] = [
  {
    pattern: /`([^`\n]+)`/,
    build: (m) => [{ kind: 'code', text: m[1] }],
  },
  {
    pattern: /\[([^\]\n]+)\]\(([^)\s]+)\)/,
    build: (m) =>
      isSafeHref(m[2])
        ? [{ kind: 'link', href: m[2].trim(), children: parseInline(m[1]) }]
        : [{ kind: 'text', text: m[1] }],
  },
  {
    pattern: /\*\*(?=\S)([^\n]*?\S)\*\*|__(?=\S)([^\n]*?\S)__/,
    build: (m) => [{ kind: 'strong', children: parseInline(m[1] ?? m[2]) }],
  },
  {
    // A single * or _ only opens emphasis at the start of a word, so
    // snake_case_names and 3 * 4 stay as typed. The leading space or bracket
    // is captured (no lookbehind, which older Safari cannot parse) and put
    // back as text.
    pattern:
      /(^|[\s(])(?:\*(?=\S)([^*\n]*?\S)\*|_(?=\S)([^_\n]*?\S)_)(?=$|[\s.,;:!?)])/,
    build: (m) => [
      ...(m[1] ? [{ kind: 'text' as const, text: m[1] }] : []),
      { kind: 'em', children: parseInline(m[2] ?? m[3]) },
    ],
  },
];

/** Inline formatting within one line of text. */
export function parseInline(text: string): MdInline[] {
  const out: MdInline[] = [];
  let rest = text;
  while (rest.length > 0) {
    let best: { index: number; length: number; nodes: MdInline[] } | null =
      null;
    for (const rule of INLINE_RULES) {
      const m = rule.pattern.exec(rest);
      if (m && (best === null || m.index < best.index)) {
        best = { index: m.index, length: m[0].length, nodes: rule.build(m) };
      }
    }
    if (!best) {
      out.push({ kind: 'text', text: rest });
      break;
    }
    if (best.index > 0) {
      out.push({ kind: 'text', text: rest.slice(0, best.index) });
    }
    out.push(...best.nodes);
    rest = rest.slice(best.index + best.length);
  }
  return mergeText(out);
}

function mergeText(nodes: MdInline[]): MdInline[] {
  const merged: MdInline[] = [];
  for (const n of nodes) {
    const last = merged[merged.length - 1];
    if (n.kind === 'text' && last?.kind === 'text') {
      last.text += n.text;
    } else {
      merged.push(n);
    }
  }
  return merged;
}

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const BULLET = /^\s{0,3}[-*+]\s+(.*)$/;
const NUMBERED = /^\s{0,3}(\d{1,6})[.)]\s+(.*)$/;

/** Block structure: headings, paragraphs and single-level lists. */
export function parseMarkdown(source: string): MdBlock[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: MdBlock[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; start: number; items: string[] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', lines: paragraph.map(parseInline) });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list) {
      blocks.push({
        kind: 'list',
        ordered: list.ordered,
        start: list.start,
        items: list.items.map(parseInline),
      });
      list = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.trim() === '') {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      const level = Math.min(heading[1].length, 3) as 1 | 2 | 3;
      blocks.push({
        kind: 'heading',
        level,
        children: parseInline(heading[2]),
      });
      continue;
    }
    const bullet = BULLET.exec(line);
    const numbered = bullet ? null : NUMBERED.exec(line);
    if (bullet || numbered) {
      flushParagraph();
      const ordered = numbered !== null;
      const text = bullet ? bullet[1] : (numbered as RegExpExecArray)[2];
      if (!list || list.ordered !== ordered) {
        flushList();
        list = {
          ordered,
          start: numbered ? Number(numbered[1]) : 1,
          items: [],
        };
      }
      list.items.push(text);
      continue;
    }
    if (list && /^\s+\S/.test(raw)) {
      // An indented line under a list item continues that item.
      list.items[list.items.length - 1] += ` ${line.trim()}`;
      continue;
    }
    flushList();
    paragraph.push(line.trim());
  }
  flushParagraph();
  flushList();
  return blocks;
}

/** Toolbar edits for the editor: wrap the selection or prefix its lines. */
export type MarkdownAction =
  'h2' | 'h3' | 'bold' | 'italic' | 'ul' | 'ol' | 'link';

export interface TextEdit {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

export function applyMarkdownAction(
  text: string,
  start: number,
  end: number,
  action: MarkdownAction,
): TextEdit {
  const selected = text.slice(start, end);
  const wrap = (before: string, after: string, placeholder: string) => {
    const inner = selected || placeholder;
    const next =
      text.slice(0, start) + before + inner + after + text.slice(end);
    return {
      text: next,
      selectionStart: start + before.length,
      selectionEnd: start + before.length + inner.length,
    };
  };
  if (action === 'bold') return wrap('**', '**', 'bold text');
  if (action === 'italic') return wrap('*', '*', 'italic text');
  if (action === 'link') {
    const label = selected || 'link text';
    const next = `${text.slice(0, start)}[${label}](https://)${text.slice(end)}`;
    const urlStart = start + label.length + 3;
    return { text: next, selectionStart: urlStart, selectionEnd: urlStart + 8 };
  }

  // Line prefixes act on every line the selection touches.
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const lineEndIndex = text.indexOf('\n', end);
  const lineEnd = lineEndIndex === -1 ? text.length : lineEndIndex;
  const block = text.slice(lineStart, lineEnd);
  const prefixed = block
    .split('\n')
    .map((l, i) => {
      const bare = l.replace(/^(#{1,6}\s+|[-*+]\s+|\d+[.)]\s+)/, '');
      if (action === 'h2') return `## ${bare}`;
      if (action === 'h3') return `### ${bare}`;
      if (action === 'ul') return `- ${bare}`;
      return `${i + 1}. ${bare}`;
    })
    .join('\n');
  return {
    text: text.slice(0, lineStart) + prefixed + text.slice(lineEnd),
    selectionStart: lineStart,
    selectionEnd: lineStart + prefixed.length,
  };
}
