import { isWinAnsi, measureText, writeText, loadFace, resolveFace, fontByKey, splitByCoverage, outlineFont, shapeText, drawGlyph, ftBorderWidth } from './text';
import type { FontDef, FontFace_, LoadedFont } from './text';
import { calloutAnchor, fontKeyOf } from './pdfium';
import type { Doc } from './pdfium';
import type { FreeTextData, Rect } from './types';

/**
 * A styled run of text. Flags: b bold, i italic, u underline, s strike-through; c colour as "rrggbb",
 * f font key, z size in pt. Absent fields inherit from the block.
 */
export type Run = { t: string; b?: boolean; i?: boolean; u?: boolean; s?: boolean; c?: string; f?: string; z?: number };
/** The style part of a run (no text). */
export type RunStyle = Omit<Run, "t">;
/** List type of a paragraph: "b" bulleted, "n" numbered, null none. */
export type ListKind = "b" | "n" | null;
/**
 * A rich-text block as stored (URI-encoded JSON) in the `rt` parameter of the first MarginText mark:
 * paragraphs of runs plus block defaults and the baseline matrix `bm` of the first line.
 */
export type RichText = {
  v: 1;
  paras: Run[][];
  font: string;
  size: number;
  /** default colour "rrggbb" */
  color: string;
  align: string;
  /** line height factor */
  lh: number;
  bm: number[];
  lists?: ListKind[];
  /** wrap width in pt (no wrapping when absent or ≤ 0) */
  width?: number;
  [k: string]: unknown;
};
/** A piece of a laid-out line: text in one run at x offset (pt) from the line start. */
export type LayoutSeg = { text: string; run: Run; x: number; w: number };
/** A laid-out line: `y` is the baseline offset (pt, downwards) from the first line, `size` its largest font size. */
export type LayoutLine = { segs: LayoutSeg[]; width: number; para: number; lastOfPara: boolean; y: number; size: number };

/** Punctuation that opens (stays with the next word) or closes (stays with the previous word) when wrapping. */
const OPENING = /^[(\[{“‘«‹"'¿¡]+$/, CLOSING = /^[)\]}”’»›"',.;:!?%…。、，．：；！？）」』】]+$/;
/** Indent of list paragraphs, in ems of the block size. */
const LIST_INDENT_EMS = 1.6;
/** RGBA → "rrggbb". */
const colorHex = (rgba: number[]): string => rgba.slice(0, 3).map((v) => v.toString(16).padStart(2, "0")).join("");
/** "rrggbb" (padded / truncated to 6 digits; empty = black) → opaque RGBA. */
const hexToRgba = (hex: string | undefined): [number, number, number, number] => {
  const n = parseInt((hex || "000000").padEnd(6, "0").slice(0, 6), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255, 255];
};
/** True when two runs have the same style (text ignored). */
const sameRunStyle = (a: RunStyle, b: RunStyle): boolean => !!a.b == !!b.b && !!a.i == !!b.i && !!a.u == !!b.u && !!a.s == !!b.s && (a.c || "") === (b.c || "") && (a.f || "") === (b.f || "") && (a.z || 0) === (b.z || 0);
const GRAPHEME_SEGMENTER = typeof Intl < "u" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "grapheme" }) : null;
const WORD_SEGMENTER = typeof Intl < "u" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "word" }) : null;
/** The block's text, paragraphs joined with newlines. */
const plainText = (rt: { paras: Run[][] }): string => rt.paras.map((para) => para.map((run) => run.t).join("")).join(`
`);
const encodeRichText = (rt: RichText): string => encodeURIComponent(JSON.stringify(rt));
/** Parse a stored `rt` mark value; null when it is not a version-1 rich-text block. */
function decodeRichText(encoded: string): RichText | null {
  try {
    const rt = JSON.parse(decodeURIComponent(encoded));
    return rt?.v === 1 && Array.isArray(rt.paras) ? rt : null;
  } catch {
    return null;
  }
}
/**
 * Normalise a paragraph's runs: style boundaries are moved to grapheme boundaries (a grapheme takes the style
 * of its first character) and adjacent runs with the same style are merged. Never returns an empty array.
 */
function normalizeRuns(runs: Run[]): Run[] {
  const text = runs.map((run) => run.t).join("");
  if (!text) return [{ t: "" }];
  const runAt: Run[] = [];
  for (const run of runs) for (let i = 0; i < run.t.length; i++) runAt.push(run);
  // segment indexes are UTF-16 offsets, like runAt (a code point outside the BMP takes two units)
  let unitIndex = 0;
  const out: Run[] = [], segments = GRAPHEME_SEGMENTER ? [...GRAPHEME_SEGMENTER.segment(text)] : [...text].map((ch) => {
    const index = unitIndex;
    unitIndex += ch.length;
    return { segment: ch, index };
  });
  for (const seg of segments) {
    const style = runAt[seg.index], last = out[out.length - 1];
    if (last && sameRunStyle(last, style)) last.t += seg.segment;
    else {
      const run: Run = { t: seg.segment };
      if (style.b) run.b = true;
      if (style.i) run.i = true;
      if (style.u) run.u = true;
      if (style.s) run.s = true;
      if (style.c) run.c = style.c;
      if (style.f) run.f = style.f;
      if (style.z) run.z = style.z;
      out.push(run);
    }
  }
  return out;
}
/** Build a rich-text block from plain lines and the style recorded in a (pre-rich-text) MarginText mark. */
function richFromPlain(lines: string[], mark: { st: string; font: string; size: number; color: string; align: string; lh: number; bm: number[] }): RichText {
  const b = mark.st.includes("b"), i = mark.st.includes("i"), u = mark.st.includes("u"), s = mark.st.includes("s");
  return { v: 1, paras: lines.map((line) => [{ t: line, ...b ? { b } : {}, ...i ? { i } : {}, ...u ? { u } : {}, ...s ? { s } : {} }]), font: mark.font, size: mark.size, color: mark.color, align: mark.align, lh: mark.lh, bm: mark.bm };
}
/** The block's default font, or Sarabun when it is a standard font that cannot encode the block's text. */
function blockFont(rt: RichText): FontDef {
  const def = fontByKey(rt.font);
  return def.std && !isWinAnsi(plainText(rt).replace(/\n/g, "")) ? fontByKey("sarabun") : def;
}
/**
 * The font chosen for a run (its own, else the block's). Characters it can't show are moved to other fonts
 * before layout (withFallbackFonts), so this is the font as chosen, not a guess.
 */
function runFont(rt: RichText, run: Run): FontDef {
  return fontByKey(run.f || rt.font);
}
const runSize = (rt: RichText, run: Run): number => run.z || rt.size;

type MeasuredPart = { run: Run; text: string; w: number };
type MeasuredWord = { parts: MeasuredPart[]; w: number; space: boolean };

/**
 * Lay out a rich-text block: shape and measure every word, break words wider than the line between graphemes,
 * wrap to `rt.width`, align (left / center / right / justify) and add list markers.
 */
async function layoutRich(rt: RichText): Promise<LayoutLine[]> {
  const faces = /* @__PURE__ */ new Map<string, { face: FontFace_; l: LoadedFont }>(), faceFor = async (run: Run, text: string) => {
    const def = runFont(rt, { ...run, t: text }), key = def.key + (run.b ? "b" : "") + (run.i ? "i" : "");
    let entry = faces.get(key);
    if (!entry) {
      const face = resolveFace(def, { bold: run.b, italic: run.i });
      entry = { face, l: await loadFace(face) };
      faces.set(key, entry);
    }
    return entry;
  }, measure = async (run: Run, text: string): Promise<number> => {
    if (!text) return 0;
    const entry = await faceFor(run, run.t || text);
    return measureText(entry.face, entry.l, text, runSize(rt, run));
  };
  let y = 0, firstLine = true;
  const maxWidth = rt.width && rt.width > 0 ? rt.width : 1 / 0, out: LayoutLine[] = [];
  let listCounter = 0;
  for (const [paraIndex, para] of rt.paras.entries()) {
    const list = rt.lists?.[paraIndex] || null;
    listCounter = list === "n" ? listCounter + 1 : 0;
    const indent = list ? rt.size * LIST_INDENT_EMS : 0, avail = maxWidth - indent, runs = para.length ? para : [{ t: "" }], text = runs.map((run) => run.t).join(""), runStarts: number[] = [];
    let offset = 0;
    for (const run of runs) {
      runStarts.push(offset);
      offset += run.t.length;
    }
    const runIndexAt = (pos: number) => {
      let i = 0;
      for (; i + 1 < runStarts.length && runStarts[i + 1] <= pos; ) i++;
      return i;
    }, wordSegs = WORD_SEGMENTER ? [...WORD_SEGMENTER.segment(text)] : text.split(/(\s+)/).filter(Boolean).reduce((acc: { segment: string; index: number }[], seg) => (acc.push({ segment: seg, index: acc.length ? acc[acc.length - 1].index + acc[acc.length - 1].segment.length : 0 }), acc), []), words: MeasuredWord[] = [];
    // measure each word, split at run boundaries
    for (const seg of wordSegs) {
      const parts: MeasuredPart[] = [];
      let pos = seg.index;
      const end = seg.index + seg.segment.length;
      for (; pos < end; ) {
        const runIndex = runIndexAt(pos), partEnd = Math.min(end, runIndex + 1 < runStarts.length ? runStarts[runIndex + 1] : end), partText = text.slice(pos, partEnd);
        parts.push({ run: runs[runIndex], text: partText, w: await measure(runs[runIndex], partText) });
        pos = partEnd;
      }
      words.push({ parts, w: parts.reduce((sum, part) => sum + part.w, 0), space: /^\s+$/.test(seg.segment) });
    }
    // punctuation stays with its word: "(" with the word after it, ")" "," "." etc. with the word before
    // (the word segmenter returns them separately, and a line could otherwise end in "(")
    for (let k = words.length - 1; k > 0; k--) {
      const prev = words[k - 1], word = words[k], text = (w: MeasuredWord) => w.parts.map((part) => part.text).join("");
      if (prev.space || word.space) continue;
      if (OPENING.test(text(prev)) || CLOSING.test(text(word))) {
        words.splice(k - 1, 2, { parts: [...prev.parts, ...word.parts], w: prev.w + word.w, space: false });
      }
    }
    // break words that are wider than a line between graphemes
    const pieces: MeasuredWord[] = [];
    for (const word of words) {
      if (word.w <= avail || word.space) {
        pieces.push(word);
        continue;
      }
      let current: MeasuredPart[] = [], currentWidth = 0;
      for (const part of word.parts) {
        const graphemes = GRAPHEME_SEGMENTER ? [...GRAPHEME_SEGMENTER.segment(part.text)].map((s) => s.segment) : [...part.text];
        for (const g of graphemes) {
          const gw = await measure(part.run, g);
          if (current.length && currentWidth + gw > avail) {
            pieces.push({ parts: current, w: currentWidth, space: false });
            current = [];
            currentWidth = 0;
          }
          const last = current[current.length - 1];
          if (last && last.run === part.run) {
            last.text += g;
            last.w += gw;
          } else current.push({ run: part.run, text: g, w: gw });
          currentWidth += gw;
        }
      }
      if (current.length) pieces.push({ parts: current, w: currentWidth, space: false });
    }
    // wrap; whitespace never starts a wrapped line
    const lines: MeasuredWord[][] = [[]];
    let lineWidth = 0;
    for (const piece of pieces) {
      const line = lines[lines.length - 1];
      if (line.length && !piece.space && lineWidth + piece.w > avail) {
        lines.push([piece]);
        lineWidth = piece.w;
        continue;
      }
      if (!(!line.length && piece.space && lines.length > 1)) {
        line.push(piece);
        lineWidth += piece.w;
      }
    }
    for (const [lineIndex, line] of lines.entries()) {
      for (; line.length && line[line.length - 1].space; ) line.pop();
      const width = line.reduce((sum, piece) => sum + piece.w, 0), isLast = lineIndex === lines.length - 1, slack = avail === 1 / 0 ? 0 : avail - width;
      let x = indent + (rt.align === "center" ? slack / 2 : rt.align === "right" ? slack : 0);
      const gaps = rt.align === "justify" && !isLast ? line.filter((piece) => piece.space).length : 0, gapExtra = gaps ? slack / gaps : 0, segs: LayoutSeg[] = [];
      for (const piece of line) {
        for (const part of piece.parts) {
          const last = segs[segs.length - 1];
          // justified lines keep every part separate so spaces can stretch
          if (last && last.run === part.run && !gaps) {
            last.text += part.text;
            last.w += part.w;
          } else segs.push({ text: part.text, run: part.run, x, w: part.w });
          x += part.w;
        }
        if (piece.space && gaps) x += gapExtra;
      }
      const visible = segs.filter((seg) => seg.text.trim() || seg.run.u || seg.run.s);
      if (list && lineIndex === 0) {
        // bullet / number in the first run's colour, weight, size and font, right-aligned in the indent
        const markerRun: Run = { t: "", ...runs[0].c ? { c: runs[0].c } : {}, ...runs[0].b ? { b: true } : {}, ...runs[0].z ? { z: runs[0].z } : {}, ...runs[0].f ? { f: runs[0].f } : {} }, marker = list === "b" ? "•" : `${listCounter}.`, markerWidth = await measure(markerRun, marker);
        visible.unshift({ text: marker, run: markerRun, x: Math.max(0, indent - rt.size * 0.45 - markerWidth), w: markerWidth });
      }
      const size = Math.max(...visible.length ? visible.map((seg) => runSize(rt, seg.run)) : runs.map((run) => runSize(rt, run)));
      if (!firstLine) y += rt.lh * size;
      firstLine = false;
      out.push({ segs: visible, width, para: paraIndex, lastOfPara: isLast, y, size });
    }
  }
  return out;
}
/**
 * Write a rich-text block into a page: one text-object line per laid-out segment, all sharing one id. The
 * block itself is stored (`rt`) on the first segment's mark so it can be edited again.
 * Returns the id and the number of lines written (0 when the block is empty).
 */
async function writeRichText(doc: Doc, pageIndex: number, rt: RichText, id?: string): Promise<{ id: string; lines: number; fallbacks: string[] }> {
  const { rt: drawn, fallbacks } = await withFallbackFonts(rt), lines = await layoutRich(drawn), blockId = id || "b" + Math.random().toString(36).slice(2, 9), [a, b, c, d, e, f] = rt.bm;
  let first = true;
  for (const [lineIndex, line] of lines.entries()) for (const seg of line.segs) {
    const x = e - c * line.y + a * seg.x, y = f - d * line.y + b * seg.x;
    await writeText(doc, pageIndex, { lines: [seg.text], fontKey: runFont(rt, seg.run).key, size: runSize(rt, seg.run), color: hexToRgba(seg.run.c || rt.color), matrix: [a, b, c, d, x, y], bold: seg.run.b, italic: seg.run.i, underline: seg.run.u, strike: seg.run.s, id: blockId, lineHeight: rt.lh, align: "left", ln0: lineIndex, extra: first ? { rt: encodeRichText(rt) } : undefined });
    first = false;
  }
  return first ? { id: blockId, lines: 0, fallbacks } : { id: blockId, lines: lines.length, fallbacks };
}
/**
 * The block as drawn: runs split where their font can't show some characters, those parts set in the font for
 * their script (text.ts, splitByCoverage). `fallbacks` lists the fonts brought in. The block stored for editing
 * keeps the fonts the user chose.
 */
async function withFallbackFonts(rt: RichText): Promise<{ rt: RichText; fallbacks: string[] }> {
  const used = new Set<string>(), paras: Run[][] = [];
  for (const para of rt.paras) {
    const out: Run[] = [], context = para.map((run) => run.t).join("");
    for (const run of para) {
      const chosen = runFont(rt, run).key;
      for (const piece of await splitByCoverage(chosen, run.t, context)) {
        if (piece.fontKey === chosen) out.push({ ...run, t: piece.text });
        else {
          out.push({ ...run, t: piece.text, f: piece.fontKey });
          used.add(piece.fontKey);
        }
      }
    }
    paras.push(out);
  }
  return { rt: { ...rt, paras }, fallbacks: [...used] };
}
/**
 * Replace the characters [start, end) of the block's plain text (UTF-16 offsets, paragraphs separated by one
 * newline) with `text`. Inserted text takes the style of the character at `start` (or the one before it);
 * new paragraphs inherit the list type of the paragraph they split.
 */
function spliceRichText(rt: RichText, start: number, end: number, text: string): RichText {
  const chars: { ch: string; run: RunStyle }[] = [];
  rt.paras.forEach((para, paraIndex) => {
    if (paraIndex) chars.push({ ch: `
`, run: {} });
    for (const run of para) for (const ch of run.t) chars.push({ ch, run });
  });
  // one entry per UTF-16 code unit
  const units: { ch: string; run: RunStyle }[] = [];
  for (const c of chars) for (const unit of c.ch.split("")) units.push({ ch: unit, run: c.run });
  const insertStyle = units[start]?.run && units[start].ch !== `
` ? units[start].run : units[Math.max(0, start - 1)]?.run || {}, inserted = text.split("").map((ch) => ({ ch, run: ch === `
` ? {} : insertStyle })), merged = [...units.slice(0, start), ...inserted, ...units.slice(end)], paras: Run[][] = [[]];
  for (const unit of merged) {
    if (unit.ch === `
`) {
      paras.push([]);
      continue;
    }
    const para = paras[paras.length - 1], last = para[para.length - 1];
    if (last && sameRunStyle(last, unit.run)) last.t += unit.ch;
    else para.push({ ...unit.run, t: unit.ch });
  }
  const startPara = units.slice(0, start).filter((unit) => unit.ch === `
`).length, removedBreaks = units.slice(start, end).filter((unit) => unit.ch === `
`).length, addedBreaks = text.split(`
`).length - 1, lists = rt.lists ? [...rt.lists.slice(0, startPara + 1), ...Array(addedBreaks).fill(rt.lists[startPara] ?? null), ...rt.lists.slice(startPara + 1 + removedBreaks)] : undefined;
  return { ...rt, paras: paras.map(normalizeRuns), ...lists ? { lists } : {} };
}
const escapeHtml = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/**
 * Render a block as HTML for the contenteditable editor. Only styles differing from the block defaults are
 * written; sizes become `data-z` spans (with `sizePx` giving the on-screen px) and fonts `data-f` spans.
 * The first plain paragraph is bare, later ones are `<div>`s; list paragraphs are grouped into `<ul>` / `<ol>`.
 */
function richToHtml(rt: RichText, sizePx: (pt: number) => number, fontCss: (fontKey: string) => string): string {
  const paras = rt.paras.map((para, index) => ({ inner: para.filter((run) => run.t).map((run) => {
    let html = escapeHtml(run.t);
    if (run.s) html = `<s>${html}</s>`;
    if (run.u) html = `<u>${html}</u>`;
    if (run.i) html = `<i>${html}</i>`;
    if (run.b) html = `<b>${html}</b>`;
    if (run.c && run.c !== rt.color) html = `<font color="#${run.c}">${html}</font>`;
    if (run.z && run.z !== rt.size) html = `<span data-z="${run.z}" style="font-size:${sizePx(run.z)}px">${html}</span>`;
    if (run.f && run.f !== rt.font) html = `<span data-f="${run.f}" style="font-family:${fontCss(run.f).replace(/"/g, "&quot;")}">${html}</span>`;
    return html;
  }).join("") || "<br>", list: rt.lists?.[index] || null, first: index === 0 }));
  let html = "";
  for (let i = 0; i < paras.length; ) {
    const para = paras[i];
    if (para.list) {
      const tag = para.list === "n" ? "ol" : "ul";
      let items = "";
      for (; i < paras.length && paras[i].list === para.list; ) items += `<li>${paras[i++].inner}</li>`;
      html += `<${tag}>${items}</${tag}>`;
    } else {
      html += para.first ? para.inner : `<div>${para.inner}</div>`;
      i++;
    }
  }
  return html;
}
/** Elements that start a new paragraph. */
const BLOCK_TAGS = /* @__PURE__ */ new Set(["DIV", "P", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "PRE"]);
/** CSS colour (rgb()/rgba(), #rrggbb or #rgb) → "rrggbb"; "" when not recognised. */
function cssColorHex(css: string): string {
  const m = css.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (m) return [m[1], m[2], m[3]].map((v) => (+v).toString(16).padStart(2, "0")).join("");
  const hex = css.replace("#", "").trim();
  return /^[0-9a-f]{6}$/i.test(hex) ? hex.toLowerCase() : /^[0-9a-f]{3}$/i.test(hex) ? hex.split("").map((d) => d + d).join("").toLowerCase() : "";
}
/** The run style inside `el`, given the style outside it (tags, inline CSS and data-f / data-z). */
function applyElementStyle(outer: RunStyle, el: HTMLElement): RunStyle {
  const style: RunStyle = { ...outer }, tag = el.tagName;
  if (tag === "B" || tag === "STRONG") style.b = true;
  if (tag === "I" || tag === "EM") style.i = true;
  if (tag === "U" || tag === "INS") style.u = true;
  if (tag === "S" || tag === "STRIKE" || tag === "DEL") style.s = true;
  if (tag === "FONT" && el.getAttribute("color")) style.c = cssColorHex(el.getAttribute("color")!) || style.c;
  const css = el.style;
  if (css.fontWeight) style.b = css.fontWeight === "bold" || css.fontWeight === "bolder" || +css.fontWeight >= 600;
  if (css.fontStyle) style.i = css.fontStyle === "italic" || css.fontStyle === "oblique";
  const decoration = css.textDecorationLine || css.textDecoration;
  if (decoration) {
    if (decoration.includes("underline")) style.u = true;
    if (decoration.includes("line-through")) style.s = true;
    if (decoration === "none") {
      style.u = false;
      style.s = false;
    }
  }
  if (css.color) style.c = cssColorHex(css.color) || style.c;
  if (el.dataset.f) style.f = el.dataset.f;
  if (el.dataset.z) style.z = +el.dataset.z || style.z;
  return style;
}
/**
 * Read the contenteditable editor back into paragraphs of runs and their list types. Styles equal to the
 * block defaults (colour, font, size) are left off the runs.
 */
function htmlToRich(root: HTMLElement, defaultColor: string, defaultFont = "", defaultSize = 0): { paras: Run[][]; lists: ListKind[] } {
  const paras: Run[][] = [], lists: ListKind[] = [];
  let runs: Run[] = [], hasContent = false, currentList: ListKind = null, paraList: ListKind = null;
  /** End the current paragraph. */
  const flush = () => {
    paras.push(runs);
    lists.push(paraList);
    runs = [];
    hasContent = false;
    paraList = currentList && paraList ? paraList : null;
  }, walk = (parent: HTMLElement, style: RunStyle) => {
    const children = [...parent.childNodes];
    children.forEach((node, index) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = (node.textContent || "").replace(/ /g, " ").replace(/​/g, "");
        if (text) {
          const run: Run = { t: text };
          if (style.b) run.b = true;
          if (style.i) run.i = true;
          if (style.u) run.u = true;
          if (style.s) run.s = true;
          if (style.c && style.c !== defaultColor) run.c = style.c;
          if (style.f && style.f !== defaultFont) run.f = style.f;
          if (style.z && style.z !== defaultSize) run.z = style.z;
          runs.push(run);
          hasContent = true;
        }
        return;
      }
      if (!(node instanceof HTMLElement)) return;
      if (node.tagName === "BR") {
        // a trailing <br> in a block only keeps the (empty) line open; elsewhere it breaks the paragraph
        if (index === children.length - 1 && (parent === root || BLOCK_TAGS.has(parent.tagName))) hasContent = true;
        else flush();
        return;
      }
      const isBlock = BLOCK_TAGS.has(node.tagName) || node.tagName === "UL" || node.tagName === "OL";
      if (isBlock && (hasContent || runs.length)) flush();
      const outerList = currentList;
      if (node.tagName === "UL") currentList = "b";
      else if (node.tagName === "OL") currentList = "n";
      if (node.tagName === "LI") paraList = currentList;
      walk(node, applyElementStyle(style, node));
      if (isBlock && (hasContent || runs.length)) flush();
      if (node.tagName === "LI") paraList = null;
      currentList = outerList;
    });
  };
  walk(root, { b: false, i: false, u: false, s: false, c: defaultColor });
  if (hasContent || runs.length || !paras.length) flush();
  return { paras, lists };
}
/**
 * Apply a font (`kind` "f") or size ("z") to the editor's current selection: uses execCommand with a sentinel
 * value, then replaces the generated `<font>` elements with `<span data-f|data-z>` spans (clearing the same
 * property on nested elements) and reselects them. Returns false when nothing was selected inside `editor`.
 */
function applySpanStyle(editor: HTMLElement, kind: "f" | "z", value: string, cssValue: string): boolean {
  const selection = document.getSelection();
  if (!selection || selection.isCollapsed || !editor.contains(selection.anchorNode)) return false;
  try {
    document.execCommand("styleWithCSS", false, "false");
  } catch {
  }
  if (kind === "f") document.execCommand("fontName", false, "__margin_font__");
  else document.execCommand("fontSize", false, "7");
  const spans: HTMLElement[] = [], fonts = [...editor.querySelectorAll(kind === "f" ? 'font[face="__margin_font__"]' : 'font[size="7"]')];
  for (const font of fonts) {
    const span = document.createElement("span");
    span.dataset[kind] = value;
    span.style.setProperty(kind === "f" ? "font-family" : "font-size", cssValue);
    font.querySelectorAll(`[data-${kind}]`).forEach((el) => {
      const inner = el as HTMLElement;
      delete inner.dataset[kind];
      inner.style.removeProperty(kind === "f" ? "font-family" : "font-size");
    });
    font.querySelectorAll(kind === "f" ? "font[face]" : "font[size]").forEach((el) => el.removeAttribute(kind === "f" ? "face" : "size"));
    for (; font.firstChild; ) span.append(font.firstChild);
    font.replaceWith(span);
    spans.push(span);
    // A wrapper the browser left around the new span with an older value for the same text: drop its value.
    for (let outer = span.parentElement; outer && outer !== editor && outer.textContent === span.textContent; outer = outer.parentElement) {
      if (outer.dataset[kind] === undefined) continue;
      delete outer.dataset[kind];
      outer.style.removeProperty(kind === "f" ? "font-family" : "font-size");
    }
  }
  if (spans.length) {
    const range = document.createRange();
    range.setStartBefore(spans[0]);
    range.setEndAfter(spans[spans.length - 1]);
    selection.removeAllRanges();
    selection.addRange(range);
  }
  return spans.length > 0;
}

// ---------------------------------------------------------------------------------------------
// Text boxes (FreeText annotations): their text is rich text, laid out like a block and drawn as outlines.

/** Inner padding of a text box (pt), inside the border, and its line height. */
const TEXTBOX_PADDING = 4, TEXTBOX_LH = 1.3;

/**
 * Paragraphs of a comment's rich text (/RC, XHTML) made in another app such as Acrobat: spans' bold, italic,
 * underline, colour, size and font. Null when there is none or it can't be read.
 */
function rcParas(rc: string, data: FreeTextData): Run[][] | null {
  if (typeof DOMParser > "u") return null;
  const body = new DOMParser().parseFromString(rc, "text/html").body;
  if (!body?.textContent?.trim()) return null;
  // whitespace between paragraphs is layout of the XML, not text; line breaks inside text are spaces
  const blockish = (n: Node | null) => !n || n instanceof HTMLElement && BLOCK_TAGS.has(n.tagName);
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT), texts: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n as Text);
  for (const t of texts) {
    if (!t.data.trim() && (t.parentNode === body || blockish(t.previousSibling) && blockish(t.nextSibling))) t.remove();
    else t.data = t.data.replace(/[\r\n\t]+/g, " ");
  }
  for (const el of body.querySelectorAll<HTMLElement>("[style]")) {
    const size = el.style.fontSize, family = el.style.fontFamily;
    if (size && parseFloat(size) > 0) el.dataset.z = String(Math.round(parseFloat(size) * (/px$/.test(size) ? 0.75 : 1) * 10) / 10);
    if (family) {
      const font = fontKeyOf(family.split(",")[0].replace(/['"]/g, "").trim());
      el.dataset.f = font.key;
      if (font.bold && !el.style.fontWeight) el.style.fontWeight = "bold";
      if (font.italic && !el.style.fontStyle) el.style.fontStyle = "italic";
    }
  }
  const { paras } = htmlToRich(body, colorHex(data.style.color), data.style.fontKey, data.style.size);
  for (; paras.length > 1 && !paras[paras.length - 1].some((run) => run.t); ) paras.pop();
  return paras;
}
/**
 * A text box's paragraphs of styled runs: as Margin saved them, else from the rich text of a comment made in
 * another app, else its plain text. A box-wide bold or italic (another app's) is folded into the runs.
 */
function ftParas(data: FreeTextData): Run[][] {
  const rc = typeof data.rc === "string" && data.rc ? rcParas(data.rc, data) : null;
  let paras: Run[][] = data.paras ? structuredClone(data.paras) as Run[][] : rc || data.text.replace(/\r/g, "").split("\n").map((t) => [{ t }]);
  if (data.style.bold || data.style.italic) paras = paras.map((para) => para.map((run) => ({ ...run, ...data.style.bold ? { b: true } : {}, ...data.style.italic ? { i: true } : {} })));
  return paras.map(normalizeRuns);
}
/** A text box as a rich-text block that wraps inside it. */
function ftRich(data: FreeTextData): RichText {
  return { v: 1, paras: ftParas(data), font: data.style.fontKey, size: data.style.size, color: colorHex(data.style.color), align: data.style.align || "left", lh: TEXTBOX_LH, bm: [1, 0, 0, 1, 0, 0], width: data.box.r - data.box.l - 2 * (TEXTBOX_PADDING + ftBorderWidth(data.style)) };
}
/**
 * The block as a text box draws it: fonts that have no outlines (the standard 14) and Latin fonts holding Thai
 * replaced as before (text.ts, outlineFont), then characters a font can't show moved to their script's font.
 */
async function ftDrawn(rt: RichText): Promise<RichText> {
  const all = plainText(rt), drawn: RichText = { ...rt, font: outlineFont(rt.font, all).key, paras: rt.paras.map((para) => para.map((run) => run.f ? { ...run, f: outlineFont(run.f, run.t).key } : run)) };
  return (await withFallbackFonts(drawn)).rt;
}
/** Height of the laid-out text (pt): the first line's height plus the drop to the last baseline. */
const linesHeight = (lines: LayoutLine[], rt: RichText): number => lines.length ? TEXTBOX_LH * lines[0].size + lines[lines.length - 1].y : TEXTBOX_LH * rt.size;
/** Height a text box needs to show all of its wrapped text. */
async function freeTextHeight(data: FreeTextData): Promise<number> {
  const rt = await ftDrawn(ftRich(data));
  return linesHeight(await layoutRich(rt), rt) + 2 * (TEXTBOX_PADDING + ftBorderWidth(data.style));
}
/** A text box's runs as Acrobat's rich text (/RC), so other apps keep the formatting when they edit it. */
function ftRc(rt: RichText): string {
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), family = (key: string) => fontByKey(key).label;
  const span = (run: Run) => {
    const css = [run.b ? "font-weight:bold" : "", run.i ? "font-style:italic" : "", run.u || run.s ? `text-decoration:${[run.u ? "underline" : "", run.s ? "line-through" : ""].filter(Boolean).join(" ")}` : "", run.c ? `color:#${run.c}` : "", run.z ? `font-size:${run.z}pt` : "", run.f ? `font-family:${family(run.f)}` : ""].filter(Boolean).join(";");
    return css ? `<span style="${css}">${esc(run.t)}</span>` : esc(run.t);
  };
  return `<?xml version="1.0"?><body xmlns="http://www.w3.org/1999/xhtml" xmlns:xfa="http://www.xfa.org/schema/xfa-data/1.0/" xfa:APIVersion="Acrobat:11.0.0" xfa:spec="2.0.2" style="${ftDS(rt)}">${rt.paras.map((para) => `<p dir="ltr">${para.map(span).join("")}</p>`).join("")}</body>`;
}
/** Acrobat's default style string (/DS) for a text box. */
const ftDS = (rt: RichText): string => `font-size:${rt.size}pt;text-align:${rt.align};color:#${rt.color};font-weight:normal;font-style:normal;font-family:${fontByKey(rt.font).label}`;
/**
 * Render a text box / callout into its annotation appearance stream: optional callout line with an arrowhead,
 * fill, border, and the wrapped rich text as glyph outlines (bold and italic from the face, or synthetic;
 * underline and strike-through as bars). Then stores it, runs included, via doc.writeFreeText.
 */
async function renderFreeText(doc: Doc, pageIndex: number, annotIndex: number, input: FreeTextData): Promise<void> {
  // The runs carry bold/italic from now on; another app's raw rich text is replaced by them.
  const rich = ftRich(input), data: FreeTextData = { ...input, paras: rich.paras, text: plainText(rich), style: { ...input.style, bold: false, italic: false } };
  delete data.rc;
  const rt = await ftDrawn(rich), lines = await layoutRich(rt), { box, style } = data, border = ftBorderWidth(style), fmt = (v: number) => (Math.round(v * 1e3) / 1e3).toString(), rgbOps = (c: number[]) => c.slice(0, 3).map((v) => fmt(v / 255)).join(" "), width = box.r - box.l, height = box.t - box.b, ops = ["q"];
  let bounds: Rect = { ...box };
  const tip = data.tip;
  if (tip && style.border) {
    const anchor = calloutAnchor(box, tip);
    if (Math.hypot(anchor.x - tip.x, anchor.y - tip.y) > 2) {
      const lineWidth = Math.max(1, border), headLength = Math.max(7, lineWidth * 4.5), headAngle = 28 * Math.PI / 180, dx = tip.x - anchor.x, dy = tip.y - anchor.y, length = Math.hypot(dx, dy), ux = dx / length, uy = dy / length, headPoint = (side: number) => ({ x: tip.x - headLength * (ux * Math.cos(headAngle) - uy * Math.sin(headAngle) * side), y: tip.y - headLength * (uy * Math.cos(headAngle) + ux * Math.sin(headAngle) * side) }), head1 = headPoint(1), head2 = headPoint(-1);
      ops.push(`${rgbOps(style.border)} RG ${fmt(lineWidth)} w 1 J 1 j ${fmt(anchor.x)} ${fmt(anchor.y)} m ${fmt(tip.x)} ${fmt(tip.y)} l S ${fmt(head1.x)} ${fmt(head1.y)} m ${fmt(tip.x)} ${fmt(tip.y)} l ${fmt(head2.x)} ${fmt(head2.y)} l S`);
      const xs = [box.l, box.r, tip.x, head1.x, head2.x], ys = [box.b, box.t, tip.y, head1.y, head2.y];
      bounds = { l: Math.min(...xs) - lineWidth, r: Math.max(...xs) + lineWidth, b: Math.min(...ys) - lineWidth, t: Math.max(...ys) + lineWidth };
    }
  }
  if (style.fill) ops.push(`${rgbOps(style.fill)} rg ${fmt(box.l)} ${fmt(box.b)} ${fmt(width)} ${fmt(height)} re f`);
  if (style.border && border > 0) ops.push(`${rgbOps(style.border)} RG ${fmt(border)} w 0 J 0 j ${fmt(box.l + border / 2)} ${fmt(box.b + border / 2)} ${fmt(width - border)} ${fmt(height - border)} re S`);
  ops.push(`${fmt(box.l + border)} ${fmt(box.b + border)} ${fmt(width - 2 * border)} ${fmt(height - 2 * border)} re W n`);
  const faces = new Map<string, { face: FontFace_; l: LoadedFont }>(), faceOf = async (run: Run) => {
    const def = runFont(rt, run), key = def.key + (run.b ? "b" : "") + (run.i ? "i" : "");
    let entry = faces.get(key);
    if (!entry) {
      const face = resolveFace(def, { bold: run.b, italic: run.i });
      entry = { face, l: await loadFace(face) };
      faces.set(key, entry);
    }
    return entry;
  };
  const first = lines[0], ascent = (await faceOf({ t: "" })).l.ascent, left = box.l + border + TEXTBOX_PADDING;
  const top = first ? box.t - border - TEXTBOX_PADDING - ascent * first.size - (TEXTBOX_LH - 1) * first.size / 2 : 0;
  for (const line of lines) {
    const baseline = top - line.y;
    for (const seg of line.segs) {
      const { face, l } = await faceOf(seg.run), size = runSize(rt, seg.run), scale = size / l.upem, slant = face.fakeItalic ? 0.2 : 0, color = rgbOps(hexToRgba(seg.run.c || rt.color)), x0 = left + seg.x;
      ops.push(`${color} rg` + (face.fakeBold ? ` ${color} RG ${fmt(size * 0.04)} w 1 j` : ""));
      for (const glyph of shapeText(l, seg.text).glyphs) {
        if (drawGlyph(l.hbFont!, glyph.gid, (x, y) => [x0 + (glyph.x + x + (glyph.y + y) * slant) * scale, baseline + (glyph.y + y) * scale], { move: (x, y) => ops.push(`${fmt(x)} ${fmt(y)} m`), line: (x, y) => ops.push(`${fmt(x)} ${fmt(y)} l`), curve: (x1, y1, x2, y2, x3, y3) => ops.push(`${fmt(x1)} ${fmt(y1)} ${fmt(x2)} ${fmt(y2)} ${fmt(x3)} ${fmt(y3)} c`), close: () => ops.push("h") })) ops.push(face.fakeBold ? "B" : "f");
      }
      const bar = (offset: number) => ops.push(`${fmt(x0)} ${fmt(baseline + offset * size)} ${fmt(seg.w)} ${fmt(size * 0.06)} re f`);
      if (seg.run.u) bar(-0.14);
      if (seg.run.s) bar(0.26);
    }
  }
  ops.push("Q");
  doc.writeFreeText(pageIndex, annotIndex, data, bounds, ops.join("\n"), { rc: ftRc(rich), ds: ftDS(rich), q: rich.align === "center" ? 1 : rich.align === "right" ? 2 : 0 });
}

export { layoutRich, ftParas, ftRich, freeTextHeight, renderFreeText, TEXTBOX_PADDING, blockFont, normalizeRuns, decodeRichText, colorHex, hexToRgba, applySpanStyle, richToHtml, richFromPlain, spliceRichText, writeRichText, htmlToRich, plainText };
