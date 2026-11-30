// Text selection with the Select tool: drag across the page's text to select it, then copy it (Ctrl+C) or turn
// it into a highlight, underline or strikeout. The selection is drawn on the page overlay and cleared by a click
// elsewhere, Esc, another tool, or any change to its page.

import type { App } from '../app';
import type { Pt, Rect } from '../engine/types';
import { ANNOT } from '../engine/pdfium';
import { h, toast } from './dom';

import type { PageView, Viewer } from './viewer';

type DragFn = (at: Pt) => void;

export type SelectedText = { page: number; rects: Rect[]; text: string };

class TextSelection {
  sel: SelectedText | null = null;
  /** The selection changed (ribbon, menus). */
  onChange: () => void = () => {
  };
  constructor(private app: App, private v: Viewer) {
    // Any change to the page invalidates the selection (its characters may have moved).
    app.on((change) => {
      if (this.sel && (change.pages === "all" || change.pages.includes(this.sel.page))) this.clear();
    });
  }
  /** Whether a press at `at` on `pv` lands on page text (a drag from there selects text). */
  textAt(pv: PageView, at: Pt): boolean {
    try {
      return this.app.doc.textAt(pv.index, at);
    } catch {
      return false;
    }
  }
  /**
   * Starts selecting text from the pointer. A press that doesn't move runs `click` instead (and clears any
   * selection), so a plain click still selects the markup under it or deselects.
   */
  down(e: PointerEvent, pv: PageView, drag: (ev: PointerEvent, view: PageView, move: DragFn, up: DragFn) => void, click: () => void): void {
    const start = this.v.toPage(pv, e);
    let moved = false;
    this.clear();
    drag(e, pv, (at) => {
      if (!moved && Math.hypot(at.x - start.x, at.y - start.y) < 2) return;
      moved = true;
      // Past the end of a line or between lines there is no character under the pointer: keep what was selected.
      const { rects, text } = this.app.doc.selectionRects(pv.index, start, at);
      if (!rects.length) return;
      this.sel = { page: pv.index, rects, text };
      this.draw(pv);
    }, () => {
      if (!moved) return click();
      this.onChange();
    });
  }
  /** True while a finger is selecting text (the long-press menu of the browser is held back meanwhile). */
  touching = false;
  /**
   * Touch: a long press on text selects the word under the finger; keep the finger down and drag to extend the
   * selection. A finger that moves before the press is long enough scrolls the page as usual.
   */
  touchDown(e: PointerEvent, pv: PageView): void {
    const ov = pv.ov, x0 = e.clientX, y0 = e.clientY, start = this.v.toPage(pv, e), doc = this.app.doc;
    let word: [number, number] | null = null;
    const show = (first: number, last: number) => {
      const { rects, text } = doc.rangeRects(pv.index, first, last);
      if (!rects.length) return;
      this.sel = { page: pv.index, rects, text };
      this.draw(pv);
    };
    const timer = window.setTimeout(() => {
      word = doc.wordAt(pv.index, start);
      if (!word) return done();
      this.touching = true;
      show(word[0], word[1]);
      navigator.vibrate?.(10);
      this.onChange();
    }, 450);
    const onMove = (ev: TouchEvent) => {
      const t = ev.touches[0];
      if (!t) return;
      if (!word) {
        if (Math.hypot(t.clientX - x0, t.clientY - y0) > 8) done(); // scrolling
        return;
      }
      ev.preventDefault(); // selecting: the page mustn't scroll
      const r = ov.getBoundingClientRect(), [px, py] = pv.inv.apply(t.clientX - r.left, t.clientY - r.top), c = doc.charAt(pv.index, { x: px, y: py });
      if (c >= 0) show(Math.min(word[0], c), Math.max(word[1], c));
    };
    const done = () => {
      clearTimeout(timer);
      ov.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", done);
      window.removeEventListener("touchcancel", done);
      if (this.touching) {
        // the browser's long-press menu may still be on its way
        window.setTimeout(() => (this.touching = false), 400);
        this.onChange();
      }
    };
    this.clear();
    ov.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", done);
    window.addEventListener("touchcancel", done);
  }
  /** Draws the selection on a page overlay (called again whenever the overlay is rebuilt). */
  draw(pv: PageView): void {
    pv.ov.querySelectorAll(".tsel").forEach((el) => el.remove());
    if (this.sel?.page !== pv.index) return;
    for (const r of this.sel.rects) {
      const box = pv.tf.box(r);
      pv.ov.append(h("div", { class: "tsel", style: { left: box.x + "px", top: box.y + "px", width: box.w + "px", height: box.h + "px" } }));
    }
  }
  clear(): void {
    if (!this.sel) return;
    const pv = this.v.views[this.sel.page];
    this.sel = null;
    pv?.ov.querySelectorAll(".tsel").forEach((el) => el.remove());
    this.onChange();
  }
  /** Whether the PDF's permissions allow copying its text. */
  get canCopy(): boolean {
    const { locked, perms } = this.app.limits;
    return !locked || !!(perms & 16);
  }
  /** The selected text for the clipboard (null when there is none or copying isn't allowed). */
  copyText(): string | null {
    if (!this.sel) return null;
    if (!this.canCopy) {
      toast("This PDF’s permissions don’t allow copying its text", "warn");
      return null;
    }
    return this.sel.text.replace(/\r\n/g, "\n");
  }
  /** Copies the selected text with the async clipboard API (menus and buttons). */
  copy(): void {
    const text = this.copyText();
    if (text == null) return;
    navigator.clipboard?.writeText(text).then(() => toast("Text copied", "ok", 1800), () => toast("Couldn’t copy: the browser blocked the clipboard", "warn"));
  }
  /** Turns the selection into a highlight, underline or strikeout. */
  async markup(kind: "highlight" | "underline" | "strike"): Promise<void> {
    const sel = this.sel;
    if (!sel) return;
    const subtype = kind === "highlight" ? ANNOT.HIGHLIGHT : kind === "underline" ? ANNOT.UNDERLINE : ANNOT.STRIKEOUT;
    const color = kind === "highlight" ? this.app.settings.markupColor : this.app.settings.lineMarkupColor;
    await this.app.mutate(kind === "highlight" ? "Highlight" : kind === "underline" ? "Underline" : "Strikeout", { pages: [sel.page] }, () => this.app.doc.addMarkup(sel.page, subtype, sel.rects, color, this.app.settings.author)).catch((err: Error) => toast(err.message, "err"));
  }
}

export { TextSelection };
