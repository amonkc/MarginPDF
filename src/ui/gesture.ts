/**
 * How Margin reads a press: one place for the thresholds and the recognition of taps, long presses, double
 * clicks and drags, so every tool (and the page sidebar) behaves the same way. What each gesture does on each
 * tool is written down in docs/gestures.md, and tests/e2e.mjs checks every row of that table.
 *
 * A finger on the page is either the start of a scroll (the browser's, wherever touch-action lets it pan) or
 * something Margin handles: a tap (lifted without moving), a long press (held still), or a drag on something
 * a finger can drag (touch-action: none). A mouse or pen never scrolls: a press is a click or a drag.
 */

/** A press that moves less than this (px) is a click or tap, not a drag: a mouse or pen, and a finger. */
export const MOVE_SLOP = { mouse: 2, touch: 8 } as const;
/** How long a finger is held still (ms) before it is a long press. */
export const LONG_PRESS_MS = 500;
/** Two presses this close in time (ms) and place (px) are a double click / double tap. */
export const DOUBLE_MS = 450;
export const DOUBLE_SLOP = { mouse: 6, touch: 24 } as const;

/** Whether a pointer is a finger. */
export const isFinger = (e: PointerEvent): boolean => e.pointerType === "touch";

/** How far (px) this pointer may move and still be a click or tap. */
export const moveSlop = (e: PointerEvent): number => (isFinger(e) ? MOVE_SLOP.touch : MOVE_SLOP.mouse);

/** What a long press hands back to keep the rest of the gesture: the page then doesn't scroll under the finger. */
export type Hold = {
  /** the finger moved (client coordinates) */
  move?: (x: number, y: number) => void;
  /** the finger was lifted, or the gesture was cancelled */
  end?: () => void;
};

/** What a finger press can turn into. */
export type FingerHandlers = {
  /** lifted within the slop, before a long press, and not taken over by scrolling */
  tap?: (up: PointerEvent) => void;
  /** held still for LONG_PRESS_MS: return a Hold to keep the gesture (later moves go to it, not to scrolling) */
  long?: () => Hold | void;
};

/**
 * Watches a finger press from its pointer-down: a tap, a long press, or neither (it moved first, or the browser
 * took it over to scroll the page or a second finger started a pinch; both arrive as pointercancel).
 * Listens on the window in the capture phase, so handlers that stop the event further down don't hide it.
 */
export function fingerPress(e: PointerEvent, handlers: FingerHandlers): void {
  const id = e.pointerId, x0 = e.clientX, y0 = e.clientY;
  let hold: Hold | null = null, over = false;
  const timer = handlers.long ? window.setTimeout(() => {
    if (over) return;
    hold = handlers.long!() || null;
    if (!hold) finish();
  }, LONG_PRESS_MS) : 0;
  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== id || hold) return;
    if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > MOVE_SLOP.touch) finish();
  };
  // Once held, the page mustn't scroll: moves come through touchmove, which can still stop the scroll.
  const onTouchMove = (ev: TouchEvent) => {
    if (!hold) return;
    const t = ev.touches[0];
    if (!t) return;
    if (ev.cancelable) ev.preventDefault();
    hold.move?.(t.clientX, t.clientY);
  };
  const onUp = (ev: PointerEvent) => {
    if (ev.pointerId !== id) return;
    const tapped = !hold && ev.type === "pointerup" && Math.hypot(ev.clientX - x0, ev.clientY - y0) <= MOVE_SLOP.touch;
    finish();
    if (tapped) handlers.tap?.(ev);
  };
  const finish = () => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onUp, true);
    window.removeEventListener("pointercancel", onUp, true);
    window.removeEventListener("touchmove", onTouchMove, true);
    const held = hold;
    hold = null;
    held?.end?.();
  };
  window.addEventListener("pointermove", onMove, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onUp, true);
  window.addEventListener("touchmove", onTouchMove, { capture: true, passive: false });
}

/**
 * Tells double clicks (and double taps) apart: `is(e, where)` is true for a press that follows the previous one
 * on the same `where` (a page index) within DOUBLE_MS and DOUBLE_SLOP; a double click is then forgotten, so a
 * third press starts afresh.
 */
export class Doubles {
  last: { t: number; x: number; y: number; where: number; finger: boolean } | null = null;
  is(e: PointerEvent, where: number): boolean {
    const now = performance.now(), prev = this.last, finger = isFinger(e);
    this.last = { t: now, x: e.clientX, y: e.clientY, where, finger };
    const double = !!prev && prev.where === where && prev.finger === finger && now - prev.t < DOUBLE_MS && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < (finger ? DOUBLE_SLOP.touch : DOUBLE_SLOP.mouse);
    if (double) this.last = null;
    return double;
  }
  forget(): void {
    this.last = null;
  }
}
