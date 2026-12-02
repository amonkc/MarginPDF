import { stampAppearance } from '../engine/text';
import { toast } from './dom';
import type { Pt, Rect, RGBA } from '../engine/types';
import type { App } from '../app';
import type { PageView } from './viewer';

/** A built-in stamp: settings key, the text drawn on it and its ink colour. */
export type StampDef = { key: string; label: string; color: RGBA };

const GREEN: RGBA = [22, 140, 82, 255];
const RED: RGBA = [196, 40, 40, 255];
const BLUE: RGBA = [37, 99, 235, 255];
const PURPLE: RGBA = [124, 77, 219, 255];

/** The stamps offered in the stamp picker, in menu order (the first is the fallback). */
const STAMPS: StampDef[] = [
  { key: "approved", label: "APPROVED", color: GREEN },
  { key: "rejected", label: "REJECTED", color: RED },
  { key: "draft", label: "DRAFT", color: BLUE },
  { key: "final", label: "FINAL", color: GREEN },
  { key: "confidential", label: "CONFIDENTIAL", color: RED },
  { key: "forcomment", label: "FOR COMMENT", color: BLUE },
  { key: "received", label: "RECEIVED", color: PURPLE },
  { key: "paid", label: "PAID", color: GREEN },
  { key: "void", label: "VOID", color: RED },
  { key: "th-copy", label: "สำเนาถูกต้อง", color: BLUE },
  { key: "th-approved", label: "อนุมัติ", color: GREEN },
  { key: "th-urgent", label: "ด่วน", color: RED },
  { key: "th-secret", label: "ลับ", color: RED },
];

/** The stamp chosen in settings: a built-in one, or the custom text (null when that text is empty). */
function currentStamp(app: App): { label: string; color: RGBA } | null {
  const settings = app.settings;
  if (settings.stamp === "custom") {
    const text = settings.stampCustom.trim();
    return text ? { label: text, color: settings.stampColor } : null;
  }
  return STAMPS.find((stamp) => stamp.key === settings.stamp) || STAMPS[0];
}

/** Date and time printed under a dated stamp, in the browser's locale. */
const stampDateText = () => (/* @__PURE__ */ new Date()).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/**
 * Draws the current stamp centred on `at` on the given page, as one undoable step.
 * Returns the new annotation's index (from `Doc.addDrawnStamp`), or null if nothing was placed.
 */
async function placeStamp(app: App, page: Pick<PageView, "index">, at: Pt): Promise<number | null> {
  const stamp = currentStamp(app);
  if (!stamp) {
    toast("Type the custom stamp text first", "warn");
    return null;
  }
  const sub = app.settings.stampDated ? `${app.settings.author} · ${stampDateText()}` : undefined;
  let placed: number | null = null;
  await app.mutate("Stamp", { pages: [page.index] }, async () => {
    const drawn = await stampAppearance({ label: stamp.label, color: stamp.color, sub }, at);
    placed = app.doc.addDrawnStamp(page.index, drawn.rect, sub ? `${stamp.label} — ${sub}` : stamp.label, drawn.content, app.settings.author);
  }).catch((err: Error) => toast(err.message, "err"));
  return placed;
}

/**
 * Redraws stamp `index` on `page` as another stamp, centred where it is and as tall as it is now (a stamp that
 * was resized stays that size), as one undoable step.
 */
async function restamp(app: App, page: number, index: number, rect: Rect, stamp: { label: string; color: RGBA; sub?: string }): Promise<void> {
  const center = { x: (rect.l + rect.r) / 2, y: (rect.b + rect.t) / 2 };
  await app.mutate("Change stamp", { pages: [page] }, async () => {
    const drawn = await stampAppearance(stamp, center), k = (rect.t - rect.b) / Math.max(1, drawn.rect.t - drawn.rect.b), fmt = (v: number) => (Math.round(v * 1e3) / 1e3).toString();
    const box = { l: center.x + (drawn.rect.l - center.x) * k, r: center.x + (drawn.rect.r - center.x) * k, b: center.y + (drawn.rect.b - center.y) * k, t: center.y + (drawn.rect.t - center.y) * k };
    const ap = `q ${fmt(k)} 0 0 ${fmt(k)} ${fmt(center.x * (1 - k))} ${fmt(center.y * (1 - k))} cm\n${drawn.content}\nQ`;
    app.doc.setDrawnStamp(page, index, box, stamp.sub ? `${stamp.label} — ${stamp.sub}` : stamp.label, ap);
  }).catch((err: Error) => toast(err.message, "err"));
}

export { STAMPS, placeStamp, restamp };
