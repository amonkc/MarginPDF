import { h, icon } from './dom';

/** One colour chip in a swatch row. */
export type MenuSwatch = {
  label: string;
  /** CSS background; "none" draws the "no colour" chip */
  css?: string;
  /** text shown on the chip instead of a colour */
  text?: string;
  /** opens the browser's colour picker */
  custom?: boolean;
  /** initial value (#rrggbb) for the custom picker */
  value?: string;
  on?: boolean;
};
/** A big button in a grid at the top of a menu (the phone's sheets): an icon over its label. */
export type MenuTile = { label: string; icon: string; run: () => void; on?: boolean; /** the tool it picks (data-tool) */ tool?: string };
/** A context-menu entry: separator, heading, swatch row, grid of tiles or command. */
export type MenuItem =
  | "sep"
  | { heading: string }
  | { tiles: MenuTile[]; label?: string }
  | { swatches: MenuSwatch[]; label: string; disabled?: boolean; pick: (index: number, custom?: number[]) => void }
  | { label: string; run: () => void; shortcut?: string; danger?: boolean; disabled?: boolean; /** shows a check mark */ checked?: boolean; /** an icon before the label (ICONS name) */ icon?: string };

/** The open menu, if any. */
let current: { el: HTMLElement; close: () => void } | null = null;

/** Closes the open context menu, if any. */
const closeMenu = (): void => current?.close();
/** Whether a context menu is open. */
const menuOpen = (): boolean => !!current;

/** Where menus open as a sheet from the bottom of the screen instead of at the pointer (phones). */
const SHEETS = matchMedia("(max-width: 860px)");

/**
 * Opens a context menu at client position (x, y), clamped to the window; on a phone (or with `sheet`) it opens as a
 * sheet along the bottom of the screen instead, with `title` at its top. Arrow keys / Home / End / Tab move
 * focus, Escape, an outside click, blur, resize or scrolling (after 300 ms) close it; on close focus returns
 * to `returnFocus`.
 */
function openMenu(clientX: number, clientY: number, items: MenuItem[], returnFocus?: HTMLElement | null, options: { sheet?: boolean; title?: string } = {}): void {
  closeMenu();
  const sheet = !!options.sheet || SHEETS.matches;
  const focusables: HTMLButtonElement[] = [];
  // A click counts only if its press began on the menu (or came from a key): lifting the finger of the long press
  // that opened a menu must not pick the entry that appeared under it.
  let pressed = false;
  const picked = (e: MouseEvent) => !e.detail || pressed;
  const menu = h("div", { class: "ctxmenu" + (sheet ? " sheet" : ""), role: "menu", tabindex: "-1", "aria-label": options.title || null }, sheet ? h("div", { class: "sheet-grip", "aria-hidden": "true" }) : null, sheet && options.title ? h("div", { class: "sheet-title", text: options.title }) : null, ...items.map((item) => {
    if (item === "sep") return h("div", { class: "ctx-sep", role: "separator" });
    if ("heading" in item) return h("div", { class: "ctx-head", text: item.heading });
    if ("tiles" in item) return h("div", { class: "ctx-tiles", role: "group", "aria-label": item.label || null }, ...item.tiles.map((tile) => {
      const button = h("button", { class: "ctx-tile" + (tile.on ? " on" : ""), type: "button", role: "menuitem", tabindex: "-1", "data-tool": tile.tool || null, "aria-current": tile.on ? "true" : null }, h("span", { class: "ctx-tile-ic" }, icon(tile.icon)), h("span", { class: "ctx-label", text: tile.label }));
      button.addEventListener("click", (e) => {
        if (!picked(e)) return;
        close();
        tile.run();
      });
      focusables.push(button);
      return button;
    }));
    if ("swatches" in item) return h("div", { class: "ctx-swatches", role: "group", "aria-label": item.label }, h("span", { class: "ctx-label", text: item.label }), h("span", { class: "ctx-sw" }, ...item.swatches.map((swatch: MenuSwatch, index: number) => {
      const chip = h("button", { class: "sw" + (swatch.text != null ? " chip" : "") + (swatch.css === "none" ? " none" : "") + (swatch.custom ? " custom" : "") + (swatch.on ? " on" : ""), type: "button", role: "menuitemradio", "aria-checked": String(swatch.on), "aria-label": swatch.label, title: swatch.label, disabled: !!item.disabled, tabindex: "-1", text: swatch.text, style: swatch.css && swatch.css !== "none" ? { background: swatch.css } : {} });
      chip.addEventListener("click", (e) => {
        if (item.disabled || !picked(e)) return;
        if (!swatch.custom) {
          close();
          return item.pick(index);
        }
        // custom colour: the browser's own picker, opened while this click still counts as the user's
        document.querySelector("input.ctx-picker")?.remove();
        const box = chip.getBoundingClientRect(), picker = h("input", { type: "color", class: "ctx-picker", value: swatch.value || "#3b82f6", style: { position: "fixed", left: box.left + "px", top: box.top + "px", width: "1px", height: "1px", opacity: "0", border: "0", padding: "0" } });
        document.body.append(picker);
        picker.addEventListener("change", () => {
          const hex = picker.value;
          picker.remove();
          item.pick(index, [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255]);
        });
        close();
        try {
          if (picker.showPicker) picker.showPicker();
          else picker.click();
        } catch {
          picker.click();
        }
      });
      focusables.push(chip);
      return chip;
    })));
    const checkable = item.checked != null;
    const button = h("button", { class: "ctx-item" + (item.danger ? " danger" : "") + (checkable ? " checkable" : ""), type: "button", role: checkable ? "menuitemradio" : "menuitem", "aria-checked": checkable ? String(item.checked) : null, disabled: !!item.disabled, tabindex: "-1" }, item.icon ? icon(item.icon) : null, h("span", { class: "ctx-label", text: item.label }), item.shortcut ? h("span", { class: "ctx-key", text: item.shortcut }) : null);
    button.addEventListener("click", (e) => {
      if (!item.disabled && picked(e)) {
        close();
        item.run();
      }
    });
    button.addEventListener("pointerenter", () => {
      if (!item.disabled) button.focus();
    });
    focusables.push(button);
    return button;
  }));
  // a sheet dims the page behind it; a tap there only closes the sheet
  const scrim = sheet ? h("div", { class: "sheet-scrim", "aria-hidden": "true" }) : null;
  if (scrim) document.body.append(scrim);
  document.body.append(menu);
  if (!sheet) {
    // at the pointer, inside the window; a menu taller than the window scrolls (CSS max-height)
    const rect = menu.getBoundingClientRect(), winW = innerWidth, winH = innerHeight;
    menu.style.left = Math.max(4, Math.min(clientX, winW - rect.width - 4)) + "px";
    menu.style.top = Math.max(4, clientY + rect.height > winH - 4 ? Math.max(4, clientY - rect.height) : clientY) + "px";
  }
  const enabled = () => focusables.filter((el) => !el.disabled);
  const moveFocus = (step: number) => {
    const list = enabled();
    if (!list.length) return;
    const at = list.indexOf(document.activeElement as HTMLButtonElement);
    list[(at + step + list.length) % list.length].focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    // Left/Right only move between swatches; Up/Down move through everything
    if (e.key === "ArrowDown" || e.key === "ArrowRight" && document.activeElement?.classList.contains("sw")) {
      e.preventDefault();
      moveFocus(1);
    } else if (e.key === "ArrowLeft" && document.activeElement?.classList.contains("sw") || e.key === "ArrowUp") {
      e.preventDefault();
      moveFocus(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      enabled()[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      enabled().at(-1)?.focus();
    } else if (e.key === "Tab") {
      e.preventDefault();
      moveFocus(e.shiftKey ? -1 : 1);
    }
    e.stopPropagation();
  };
  // A menu button (aria-haspopup) that opened the menu toggles it: pressing it again closes the menu, and the
  // click that follows is swallowed so it doesn't open the menu straight back.
  const toggle = returnFocus?.getAttribute("aria-haspopup") === "menu" ? returnFocus : null;
  toggle?.setAttribute("aria-expanded", "true");
  const onOutsideDown = (e: PointerEvent) => {
    if (menu.contains(e.target as Node)) return;
    // a press on a sheet's dimmed backdrop only closes it, whatever is under the backdrop
    const onScrim = !!scrim && e.target === scrim;
    if (onScrim || toggle?.contains(e.target as Node)) {
      // only the click of this same press (the next click, if it comes soon)
      const swallow = (ev: MouseEvent) => {
        stop();
        if (onScrim || toggle!.contains(ev.target as Node)) {
          ev.stopImmediatePropagation();
          ev.preventDefault();
        }
      };
      const stop = () => {
        document.removeEventListener("click", swallow, true);
        clearTimeout(timer);
      };
      document.addEventListener("click", swallow, true);
      const timer = setTimeout(stop, 1000);
    }
    close();
  };
  const openedAt = performance.now();
  const onBlurOrResize = () => close();
  // ignore the scroll that can follow the opening gesture
  const onScroll = (e: Event) => {
    if (performance.now() - openedAt > 300 && !menu.contains(e.target as Node)) close();
  };
  menu.addEventListener("keydown", onKey);
  menu.addEventListener("pointerdown", () => (pressed = true));
  menu.addEventListener("contextmenu", (e) => e.preventDefault());
  setTimeout(() => {
    // closed before this ran (a key pressed at once, a busy page): adding the listeners now would leave them for good,
    // and the stale toggle listener would swallow the next press on the menu's button
    if (current?.el !== menu) return;
    document.addEventListener("pointerdown", onOutsideDown, true);
    addEventListener("blur", onBlurOrResize);
    addEventListener("resize", onBlurOrResize);
    document.addEventListener("scroll", onScroll, true);
  }, 0);
  function close() {
    if (current?.el === menu) {
      current = null;
      menu.remove();
      scrim?.remove();
      document.removeEventListener("pointerdown", onOutsideDown, true);
      removeEventListener("blur", onBlurOrResize);
      removeEventListener("resize", onBlurOrResize);
      document.removeEventListener("scroll", onScroll, true);
      toggle?.setAttribute("aria-expanded", "false");
      returnFocus?.focus({ preventScroll: true });
    }
  }
  current = { el: menu, close };
  // a sheet is for fingers: no row starts out highlighted (the arrow keys still start at the first)
  (sheet ? menu : enabled()[0] || menu).focus({ preventScroll: true });
}

export { closeMenu, menuOpen, openMenu };
