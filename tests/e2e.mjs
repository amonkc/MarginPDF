// End-to-end regression run: drives Margin in headless Chromium and prints a deterministic log of what
// happened (counts, labels, styles, text found in the saved PDF). Compare logs between builds:
//   node tests/e2e.mjs http://localhost:8788/ > new.log
// Uses the Playwright copy that ships with the dev tools (PLAYWRIGHT_BROWSERS_PATH / /opt/npm-tools).
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/npm-tools/node_modules/playwright'); }
const { chromium, devices } = pw;
const url = process.argv[2] || 'http://localhost:8788/';
const out = [];
const log = (k, v) => { const line = k + ' ' + (typeof v === 'string' ? v : JSON.stringify(v)); out.push(line); console.log(line); };
const r1 = (x) => Math.round(x * 10) / 10;

const b = await chromium.launch();
const mainCtx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const page = await mainCtx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/TUNNEL|fonts\.g|net::ERR/.test(m.text()) && errors.push(m.text()));
await page.goto(url);
await page.waitForSelector('#boot', { state: 'detached', timeout: 90000 });
await page.waitForTimeout(600);
const M = (f, a) => page.evaluate(f, a);
const annots = (i = 0) => M((i) => window.__margin.app.doc.annots(i).map((a) => [a.subtype, Math.round(a.rect.l), Math.round(a.rect.b), a.color && a.color.slice(0, 3).join(',')]), i);
const menu = async () => { await page.waitForSelector('.ctxmenu'); const t = await page.locator('.ctxmenu .ctx-label, .ctxmenu .ctx-head').allInnerTexts(); return t.join(' | '); };
const closeMenu = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(150); };
// picks a command from the top bar's menus (desktop: whichever of File, Document, Pages, Tools has it) or the ☰ sheet (phone)
const menuPick = async (p, item, tap = false) => {
  const act = (loc) => (tap ? loc.tap() : loc.click());
  const entry = () => p.locator('.ctxmenu .ctx-item, .ctxmenu .ctx-tile').filter({ hasText: item }).first();
  if (await p.locator('#btn-more').isVisible()) { await act(p.locator('#btn-more')); await p.waitForSelector('.ctxmenu'); return act(entry()); }
  for (const name of ['File', 'Document', 'Pages', 'Tools']) {
    await act(p.locator(`.menubtn[data-menu=${name}]`)); await p.waitForSelector('.ctxmenu', { timeout: 5000 });
    if (await p.locator('.ctxmenu .ctx-item').filter({ hasText: item }).count()) return act(entry());
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  }
  throw new Error('no menu has ' + item);
};
const pg = async (i = 0) => page.locator(`.page[data-index="${i}"]`).boundingBox();
const centerOf = (k) => M((k) => { const { app, viewer } = window.__margin; const a = app.doc.annots(0).find((x) => x.index === k); const pv = viewer.views[0]; const bx = pv.tf.box(a.rect); const r = pv.ov.getBoundingClientRect(); return { x: r.x + bx.x + bx.w / 2, y: r.y + bx.y + bx.h / 2 }; }, k);

// A. boot
log('version', await page.locator('#btn-version').innerText());
log('pages', await M(() => { const d = window.__margin.app.doc; return [d.pageCount, ...Array.from({ length: d.pageCount }, (_, i) => Object.values(d.pageSize(i)).map(Math.round))]; }));
log('search Margin', await M(() => window.__margin.app.doc.search('Margin').length));
log('annots0', await annots());

// B. engine annotations + styles
await M(async () => {
  const { app } = window.__margin; const d = app.doc;
  await app.mutate('t', { pages: [0] }, () => {
    d.addShape(0, 5, { l: 330, r: 450, t: 430, b: 340 }, [214, 69, 52, 255], 2, 'me');
    d.addShape(0, 6, { l: 470, r: 560, t: 430, b: 340 }, null, 2, 'me', { fill: [134, 222, 140, 255], opacity: 0.5 });
    d.addLine(0, { x: 60, y: 300 }, { x: 260, y: 250 }, [37, 99, 235, 255], 3, ['None', 'ClosedArrow'], 'me');
    d.addInk(0, [[{ x: 300, y: 250 }, { x: 350, y: 300 }, { x: 400, y: 260 }]], [24, 26, 33, 255], 2, 'me');
    d.addNote(0, { x: 560, y: 600 }, 'note text', [246, 214, 74, 255], 'me');
  });
});
const A = await M(() => window.__margin.app.doc.annots(0).map((a) => a.index));
log('annots after add', await annots());
log('styles', await M((ks) => ks.map((k) => { const s = window.__margin.app.doc.annotStyle(0, k); return s && [Math.round(s.width * 10) / 10, s.dashed, s.fill && s.fill.slice(0, 3).join(','), Math.round(s.opacity * 100), s.ends]; }), A));

// C. Select tool: context menus on each new annotation kind
await page.keyboard.press('v');
for (const k of A.slice(-5)) {
  const p = await centerOf(k);
  await page.mouse.click(p.x, p.y, { button: 'right' });
  log('menu ' + k, await menu()); await closeMenu();
}
// restyle the rectangle from the menu, duplicate, copy/paste, undo/redo
const rect = A[A.length - 5];
let p = await centerOf(rect);
await page.mouse.click(p.x, p.y, { button: 'right' }); await page.waitForSelector('.ctxmenu');
await page.locator('.ctxmenu .ctx-swatches[aria-label="Fill"] button[aria-label="Yellow"]').click(); await page.waitForTimeout(300);
await page.mouse.click(p.x, p.y, { button: 'right' }); await page.waitForSelector('.ctxmenu');
await page.locator('.ctxmenu .ctx-swatches[aria-label="Style"] button[aria-label="Dashed line"]').click(); await page.waitForTimeout(300);
log('rect style', await M((k) => window.__margin.app.doc.annotStyle(0, k), rect));
await page.mouse.click(p.x, p.y); await page.waitForTimeout(150);
log('ribbon select', (await page.locator('#ribbon .rlabel, #ribbon .rtool').allInnerTexts()).join(' | '));
await page.keyboard.press('Control+d'); await page.waitForTimeout(500);
log('after dup', (await annots()).length);
await page.keyboard.press('Control+c'); await page.waitForTimeout(400);
await M(() => window.__margin.viewer.scrollToPage(1)); await page.waitForTimeout(500);
const before1 = (await annots(1)).length;
await page.mouse.click(1200, 450); await page.keyboard.press('Control+v'); await page.waitForTimeout(700);
log('paste p2', (await annots(1)).length - before1);
await page.keyboard.press('Control+z'); await page.waitForTimeout(500);
log('undo paste', (await annots(1)).length - before1);
await page.keyboard.press('Control+y'); await page.waitForTimeout(500);
log('redo paste', (await annots(1)).length - before1);
await M(() => window.__margin.viewer.scrollToPage(0)); await page.waitForTimeout(500);

// D. drawing tools through the UI
let g = await pg(0);
for (const [key, dx, dy] of [['r', 120, 80], ['o', 90, 60], ['l', 150, 40], ['d', 100, 30]]) {
  await page.keyboard.press(key); await page.waitForTimeout(150);
  log('ribbon ' + key, (await page.locator('#ribbon .rlabel, #ribbon .rtool').allInnerTexts()).join(' | '));
  const n0 = (await annots()).length;
  await page.mouse.move(g.x + 80, g.y + 500); await page.mouse.down(); await page.mouse.move(g.x + 80 + dx, g.y + 500 + dy, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(400);
  log('drew ' + key, (await annots()).length - n0);
}
// text box
await page.keyboard.press('b'); await page.waitForTimeout(150);
await page.mouse.move(g.x + 360, g.y + 520); await page.mouse.down(); await page.mouse.move(g.x + 560, g.y + 580, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(400);
await page.keyboard.type('Box text here'); await page.mouse.click(g.x + 20, g.y + 20); await page.waitForTimeout(800);
log('textbox', await M(() => { const d = window.__margin.app.doc; const a = d.annots(0).filter((x) => x.subtype === 3); return a.map((x) => d.readFreeText(0, x.index)?.text ?? null); }));
// add text
await page.keyboard.press('t'); await page.waitForTimeout(150);
await page.mouse.click(g.x + g.width * 300 / 612, g.y + g.height * 36 / 792); await page.waitForTimeout(400); // an empty spot at the top
await page.keyboard.type('Added line of text'); await page.mouse.click(g.x + 20, g.y + 20); await page.waitForTimeout(1200);
log('search added', await M(() => window.__margin.app.doc.search('Added line of text').length));
// edit text
await page.keyboard.press('e'); await page.waitForTimeout(200);
const head = await M(() => { const { app, viewer } = window.__margin; const r = app.doc.search('Welcome to Margin')[0].rects[0]; const pv = viewer.views[0]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + 20, y: o.y + bx.y + bx.h / 2 }; });
await page.mouse.click(head.x, head.y); await page.waitForTimeout(600);
await page.keyboard.press('Control+a'); await page.keyboard.type('Heading was edited'); await page.keyboard.press('Control+Enter'); await page.waitForTimeout(1500);
log('edit text', await M(() => [window.__margin.app.doc.search('Heading was edited').length, window.__margin.app.doc.search('Welcome to Margin').length]));
await page.keyboard.press('v');

// E. Select: select all objects on page 1, menu
await page.keyboard.press('v'); await page.waitForTimeout(300);
await page.mouse.click(g.x + 5, g.y + 5); await page.keyboard.press('Control+a'); await page.waitForTimeout(300);
log('arrange ribbon', (await page.locator('#ribbon .iconbtn').evaluateAll((e) => e.map((x) => x.getAttribute('aria-label')))).join(','));
p = await centerOf(rect);
await page.mouse.click(p.x, p.y, { button: 'right' }); log('arrange menu', await menu()); await closeMenu();
await page.keyboard.press('Escape'); await page.keyboard.press('v');

// F. page operations from the sidebar
const thumb = page.locator('.thumb').first();
for (const item of ['Rotate right', 'Insert blank page after']) {
  await thumb.click({ button: 'right' }); await page.waitForSelector('.ctxmenu');
  await page.locator('.ctxmenu .ctx-item', { hasText: item }).first().click(); await page.waitForTimeout(700);
  log('page op ' + item, await M(() => { const d = window.__margin.app.doc; return [d.pageCount, Object.values(d.pageSize(0)).map(Math.round)]; }));
}
await page.keyboard.press('Control+z'); await page.waitForTimeout(600); await page.keyboard.press('Control+z'); await page.waitForTimeout(600);
log('undo pages', await M(() => { const d = window.__margin.app.doc; return [d.pageCount, Object.values(d.pageSize(0)).map(Math.round)]; }));

// G. dialogs and panels from the More menu
for (const item of ['Print…', 'Export pages as images…', 'Compress…', 'Password protection…', 'Watermark and background…', 'Header and footer…', 'Flatten…', 'Extract or split pages…', 'Check spelling…']) {
  await menuPick(page, item); await page.waitForTimeout(700);
  const t = await M(() => document.querySelector('.modal h2')?.textContent || (document.querySelector('.spell-panel:not([hidden]) h2')?.textContent ?? 'none'));
  log('dialog ' + item, t);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await M(() => document.querySelector('.modal-host:not([hidden]) .modal-scrim')?.click());
  await page.waitForTimeout(200);
}
// bookmarks tab
await page.locator('#tab-bookmarks').click(); await page.waitForTimeout(300);
log('bookmarks', await M(() => [document.querySelector('#bm-count')?.textContent, !!document.querySelector('.bm-pane')]));
await page.locator('#tab-pages').click();
// comments panel
log('comments', await M(() => document.querySelectorAll('.ccard').length));

// H. saved file: reopen the bytes with the engine and look inside
log('saved', await M(async () => {
  const { app } = window.__margin; const bytes = await app.exportBytes();
  const d = app.lib.open(bytes);
  try {
    const res = { pages: d.pageCount, annots: Array.from({ length: d.pageCount }, (_, i) => d.annots(i).length), text: ['Heading was edited', 'Added line of text', 'Margin'].map((s) => d.search(s).length) };
    return res;
  } finally { d.close(); }
}));

// I. password protection round trip
log('protect', await M(async () => {
  const { app } = window.__margin; await app.protect('secret', 'owner-secret', 0xFFFFFFFC);
  const bytes = await app.exportBytes(); let locked = false;
  try { app.lib.open(bytes).close(); } catch { locked = true; }
  const d = app.lib.open(bytes, 'secret'); const n = d.pageCount; d.close();
  await app.unprotect(); return [locked, n];
}).catch((e) => 'error: ' + e.message));


// K. regression checks for fixes made in 2.24.2
log('link to another page', await M(async () => {
  const { app } = window.__margin; const d = app.doc;
  await app.mutate('t', { pages: [0] }, () => d.addLink(0, { l: 60, r: 160, t: 760, b: 740 }, { page: 1 }));
  const l = d.links(0).at(-1); return l ? [l.page ?? l.target?.page ?? null] : 'none';
}).catch((e) => 'error: ' + e.message));
log('text box border default', await M(async () => {
  const { app } = window.__margin; const d = app.doc;
  const data = d.annots(0).filter((a) => a.subtype === 3).map((a) => d.readFreeText(0, a.index)).filter(Boolean)[0];
  if (!data) return 'no text box';
  const k = d.annots(0).find((a) => a.subtype === 3).index;
  const style = { ...data.style, border: [214, 69, 52, 255] }; delete style.borderWidth;
  await app.mutate('t', { pages: [0] }, async () => { const ai = d.annots(0).find((a) => a.subtype === 3).index; d.writeFreeText(0, ai, { ...data, style }, data.box, ''); });
  const back = d.readFreeText(0, k); const st = d.annotStyle(0, k);
  return [back && back.style.borderWidth, st && st.width];
}).catch((e) => 'error: ' + e.message));
await menuPick(page, 'Print…'); await page.waitForSelector('.modal');
await page.locator('.modal input[name=pr-pages][value=range]').check(); await page.locator('#print-range').fill('');
await page.locator('.modal .btn.primary').click(); await page.waitForTimeout(500);
log('print empty range message', await page.locator('#toast').innerText());
await page.keyboard.press('Escape'); await M(() => document.querySelector('.modal-host:not([hidden]) .modal-scrim')?.click()); await page.waitForTimeout(300);

// K. Select picks what's in front: a small picture placed over a big one, then Alt-click for the one behind
const over = await M(async () => {
  const { app, viewer } = window.__margin; const pv = viewer.views[0], b = { l: 300, r: 340, b: 600, t: 630 };
  await app.mutate('img', { pages: [0] }, () => {
    app.doc.addImage(0, [200, 0, 0, 120, 220, 555], { rgba: new Uint8ClampedArray(4 * 4).fill(120), w: 2, h: 2 });
    app.doc.addImage(0, [b.r - b.l, 0, 0, b.t - b.b, b.l, b.b], { rgba: new Uint8ClampedArray(4 * 4).fill(200), w: 2, h: 2 });
  });
  app.setTool('select'); pv.ov.scrollIntoView({ block: 'start' }); await new Promise((r) => setTimeout(r, 400));
  const bx = pv.tf.box(b), o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + bx.w / 2, y: o.y + bx.y + bx.h / 2 };
});
const picked = () => M(() => window.__margin.arrange.selected().map((it) => it.label + ' ' + Math.round(it.bounds.r - it.bounds.l)).join());
await page.mouse.click(over.x, over.y); await page.waitForTimeout(300); const front = await picked();
await page.keyboard.down('Alt'); await page.mouse.click(over.x, over.y); await page.keyboard.up('Alt'); await page.waitForTimeout(300);
log('click picks front, alt-click behind', [front, await picked()]);
await page.keyboard.press('Escape'); await page.keyboard.press('Control+z'); await page.waitForTimeout(600); await page.keyboard.press('v');

// J. touch: drag an annotation with a finger
const ctx = await b.newContext({ ...devices['Pixel 7'] }); const ph = await ctx.newPage();
ph.on('pageerror', (e) => errors.push('phone: ' + e.message));
await ph.goto(url); await ph.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await ph.waitForTimeout(600);
await ph.evaluate(async () => { const { app } = window.__margin; await app.mutate('t', { pages: [0] }, () => app.doc.addShape(0, 5, { l: 250, r: 400, t: 620, b: 520 }, [214, 69, 52, 255], 3, 'me')); app.setTool('select'); });
await ph.waitForTimeout(500);
const c = await ph.evaluate(() => { const { app, viewer } = window.__margin; const a = app.doc.annots(0).at(-1); const pv = viewer.views[0]; const bx = pv.tf.box(a.rect); const r = pv.ov.getBoundingClientRect(); return { x: r.x + bx.x + bx.w / 2, y: r.y + bx.y + bx.h / 2, l: a.rect.l }; });
const cdp = await ctx.newCDPSession(ph);
const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
await t('touchStart', c.x, c.y); for (let i = 1; i <= 10; i++) { await t('touchMove', c.x + 6 * i, c.y + 8 * i); await ph.waitForTimeout(16); } await t('touchEnd'); await ph.waitForTimeout(800);
log('touch drag moved', await ph.evaluate((l0) => Math.round(window.__margin.app.doc.annots(0).at(-1).rect.l - l0) > 50, c.l));

// L. unsaved changes survive a refresh (with their undo history), and a closed tab's changes are offered back
const state = () => page.evaluate(() => { const { app } = window.__margin; return [app.fileName, app.dirty, app.doc.pageCount, app.doc.annots(0).length, app.undoStack.length, app.undoLabel]; });
const before = await state(); await page.waitForTimeout(1000);
await page.reload(); await page.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await page.waitForTimeout(800);
const after = await state();
log('refresh keeps unsaved changes', [JSON.stringify(after.slice(0, 4)) === JSON.stringify(before.slice(0, 4)), after[0], after[1], after[5] === before[5], before[4], after[4]]);
await page.keyboard.press('Escape'); await page.keyboard.press('Control+z'); await page.waitForTimeout(800);
log('undo after refresh', (await state())[4] === after[4] - 1);
const other = await page.context().newPage(); await other.goto(url); await other.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await other.waitForTimeout(800);
log('second open tab: nothing offered', [await other.locator('.modal').count(), await other.evaluate(() => window.__margin.app.dirty)]);
await other.close(); const kept = await state(); await page.waitForTimeout(1000); await page.close();
const next = await other.context().newPage(); next.on('pageerror', (e) => errors.push('next: ' + e.message));
await next.goto(url); await next.waitForSelector('.modal', { timeout: 90000 });
log('closed tab offered', (await next.locator('.modal').innerText()).replace(/\(last edited [^)]*\)/, '(…)').replace(/\s+/g, ' '));
await next.locator('.modal .btn.primary').click(); await next.waitForTimeout(1500);
const back = await next.evaluate(() => { const { app } = window.__margin; return [app.fileName, app.dirty, app.doc.pageCount, app.doc.annots(0).length, app.undoStack.length, app.undoLabel]; });
log('restored in new tab', JSON.stringify(back) === JSON.stringify(kept));
await next.reload(); await next.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await next.waitForTimeout(800);
log('adopted session survives its refresh', [await next.locator('.modal').count(), await next.evaluate(() => window.__margin.app.dirty)]);

// M. a newer version deployed while Margin is open: version button and toast, then the "updated" note after reload
await next.route('**/version.json', (r) => r.fulfill({ json: { version: '99.0.0', releases: [{ version: '99.0.0', date: '2099-01-01', notes: ['A test release.'] }] } }));
await next.evaluate(() => window.__margin.updates.check(true)); await next.waitForTimeout(400);
const current = await next.evaluate(() => document.querySelector('#btn-version').textContent.match(/\d+\.\d+\.\d+/)[0]);
const vx = (t) => t.split(current).join('X.Y.Z').replace(/\s+/g, ' ').trim();
log('update noticed', [vx(await next.locator('#btn-version').innerText()), vx(await next.locator('#toast').innerText())]);
await next.locator('#btn-version').click(); await next.waitForSelector('.modal');
log('update window', vx(await next.locator('.modal').innerText()));
await next.unroute('**/version.json'); await next.evaluate(() => localStorage.setItem('margin.version', '1.0.0'));
await next.locator('.modal .btn.primary').click(); await next.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await next.waitForTimeout(800);
const restoredMsg = vx(await next.locator('#toast').innerText()); await next.waitForTimeout(4500);
log('after update reload', [restoredMsg, vx(await next.locator('#toast').innerText()), await next.evaluate(() => window.__margin.app.dirty), vx(await next.locator('#btn-version').innerText())]);

// N. no width makes the page wider than the screen (phones then zoom the whole app out), e.g. a Galaxy Z Fold in landscape
const fits = [];
for (const w of [400, 700, 882, 960, 1024, 1100, 1280]) {
  const c = await b.newContext({ viewport: { width: w, height: 700 }, isMobile: w < 1100, hasTouch: w < 1100 }); const pg = await c.newPage();
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 });
  fits.push(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth && innerWidth === visualViewport.width)); await c.close();
}
log('page fits the screen at every width', fits);

// O. a menu button toggles its menu: click opens, click again closes, again opens (the File menu with a mouse; the
// phone's ☰ sheet with a finger, where the second tap lands on the dimmed page over the button)
const toggles = [];
for (const touch of [false, true]) {
  const c = await b.newContext({ viewport: { width: touch ? 700 : 1280, height: 800 }, isMobile: touch, hasTouch: touch }); const pg = await c.newPage();
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(300);
  const button = touch ? '#btn-more' : '.menubtn[data-menu=File]';
  const press = async () => { if (touch) { const r = await pg.locator(button).boundingBox(); await pg.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); } else await pg.locator(button).click(); await pg.waitForTimeout(300); };
  for (let i = 0; i < 3; i++) { await press(); toggles.push((await pg.locator('.ctxmenu').count()) + ':' + await pg.locator(button).getAttribute('aria-expanded')); }
  await c.close();
}
log('menu button toggles its menu', toggles);

// P. zoom: two-finger pinch on a touch screen, and the zoom menu on the percentage
{
  const c = await b.newContext({ ...devices['Pixel 7'] }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('pinch: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(600);
  const before = await pg.evaluate(() => { const { viewer, app } = window.__margin; return { z: viewer.zoom, n: app.doc.annots(0).length, r: viewer.el.getBoundingClientRect() }; });
  const cx = before.r.x + before.r.width / 2, cy = before.r.y + before.r.height / 2;
  // the content point under the fingers' midpoint, as a fraction of the pages
  const under = () => pg.evaluate(([x, y]) => { const v = window.__margin.viewer, r = v.inner.getBoundingClientRect(); return [(x - r.left) / r.width, (y - r.top) / r.height]; }, [cx, cy]);
  const u0 = await under();
  const cdp = await c.newCDPSession(pg), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  await touch('touchStart', [[cx - 40, cy], [cx + 40, cy]]);
  for (let i = 1; i <= 10; i++) { await touch('touchMove', [[cx - 40 - 4 * i, cy], [cx + 40 + 4 * i, cy]]); await pg.waitForTimeout(16); }
  const mid = await pg.evaluate(() => [window.__margin.viewer.zoom, !!window.__margin.viewer.inner.style.transform]);
  await touch('touchEnd', []); await pg.waitForTimeout(600);
  const after = await pg.evaluate(() => { const { viewer, app } = window.__margin; return { z: viewer.zoom, n: app.doc.annots(0).length, t: viewer.inner.style.transform }; });
  const u1 = await under();
  log('pinch zoom', [Math.round((after.z / before.z) * 10) / 10, mid[0] === before.z && mid[1], after.t === '', after.n === before.n, Math.abs(u1[0] - u0[0]) < 0.01 && Math.abs(u1[1] - u0[1]) < 0.01]);
  // pinching with the Draw tool zooms and draws nothing
  await pg.evaluate(() => window.__margin.app.setTool('draw')); await pg.waitForTimeout(200);
  const z1 = after.z;
  await touch('touchStart', [[cx - 60, cy], [cx + 60, cy]]);
  for (let i = 1; i <= 10; i++) { await touch('touchMove', [[cx - 60 + 3 * i, cy + 2 * i], [cx + 60 - 3 * i, cy + 2 * i]]); await pg.waitForTimeout(16); }
  await touch('touchEnd', []); await pg.waitForTimeout(600);
  log('pinch with draw tool', await pg.evaluate(([n, z]) => { const { viewer, app } = window.__margin; return [app.doc.annots(0).length === n, viewer.zoom < z, app.dirty]; }, [after.n, z1]));
  await c.close();
}
{
  const c = await b.newContext({ viewport: { width: 1280, height: 800 } }); const pg = await c.newPage();
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  await pg.locator('#zoom-level').click();
  const items = await pg.locator('.ctxmenu .ctx-item').evaluateAll((e) => e.map((x) => (x.getAttribute('aria-checked') === 'true' ? '✓' : '') + x.textContent));
  await pg.locator('.ctxmenu .ctx-item', { hasText: '200%' }).click(); await pg.waitForTimeout(300);
  const z200 = await pg.locator('#zoom-level').innerText();
  await pg.locator('#zoom-level').click(); await pg.locator('.ctxmenu .ctx-item', { hasText: 'Fit page' }).click(); await pg.waitForTimeout(300);
  const fitPage = await pg.evaluate(() => { const v = window.__margin.viewer, p = v.views[0].wrap.getBoundingClientRect(); return v.fit === 'page' && p.height <= v.el.clientHeight; });
  log('zoom menu', [items.join(' | '), z200, fitPage]);
  await c.close();
}

// Q. pages and comments panels: toggle buttons at every width (on a phone Pages is on the bottom bar), Ctrl+Alt+P / C, remembered where docked
{
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const pg = await c.newPage();
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const look = () => pg.evaluate(() => {
    const vis = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return r.width > 0 && r.right > 0 && r.left < innerWidth && getComputedStyle(document.querySelector(sel)).display !== 'none'; };
    return [vis('#thumbs'), vis('#comments'), document.querySelector('#btn-pages').getAttribute('aria-pressed'), document.querySelector('#btn-comments').getAttribute('aria-pressed'), Math.round(window.__margin.viewer.el.clientWidth)];
  });
  const steps = [['start', await look()]];
  await pg.locator('#btn-pages').click(); await pg.waitForTimeout(300); steps.push(['pages button', await look()]);
  await pg.keyboard.press('Control+Alt+KeyC'); await pg.waitForTimeout(300); steps.push(['ctrl+alt+c', await look()]);
  await pg.reload(); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400); steps.push(['after reload', await look()]);
  await pg.keyboard.press('Control+Alt+KeyP'); await pg.waitForTimeout(300); steps.push(['ctrl+alt+p', await look()]);
  await pg.setViewportSize({ width: 1000, height: 800 }); await pg.waitForTimeout(400); steps.push(['1000 px', await look()]);
  await pg.locator('#btn-comments').click(); await pg.waitForTimeout(400); steps.push(['1000 px comments', await look()]);
  await pg.locator('#btn-comments').click(); await pg.waitForTimeout(400);
  await pg.setViewportSize({ width: 700, height: 800 }); await pg.waitForTimeout(400); steps.push(['700 px', await look()]);
  await pg.locator('.rail-pages').click(); await pg.waitForTimeout(400); steps.push(['700 px pages', await look()]);
  for (const [name, v] of steps) log('panels ' + name, v.slice(0, 4).concat(v[4] > 0 ? [] : ['no viewer']));
  log('panels: viewer widens when both hidden', steps[2][1][4] > steps[0][1][4] + 400);
  await c.close();
}

// R. rotate and delete on each page thumbnail: shown on hover or selection; act on the selection if the page is in it
{
  const c = await b.newContext({ viewport: { width: 1280, height: 800 } }); const pg = await c.newPage();
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(500);
  const rot = () => pg.evaluate(() => { const d = window.__margin.app.doc; return Array.from({ length: d.pageCount }, (_, i) => d.pageSize(i).w > d.pageSize(i).h ? 'L' : 'P').join(''); });
  const shown = (i) => pg.locator('.thumb').nth(i).locator('.tactions').evaluate((e) => getComputedStyle(e).opacity === '1');
  const steps = [['start', await rot(), await shown(0), await shown(1)]];
  await pg.locator('.thumb').nth(1).hover(); await pg.waitForTimeout(200); steps.push(['hover page 2', await shown(1)]);
  await pg.locator('.thumb').nth(1).locator('[data-act=rotr]').click(); await pg.waitForTimeout(400);
  steps.push(['rotate page 2', await rot(), await pg.evaluate(() => [...window.__margin.app.selectedPages].join())]);
  await pg.locator('.thumb').nth(0).click(); await pg.locator('.thumb').nth(2).click({ modifiers: ['Control'] }); await pg.waitForTimeout(200);
  await pg.locator('.thumb').nth(2).hover(); await pg.locator('.thumb').nth(2).locator('[data-act=rotl]').click(); await pg.waitForTimeout(400);
  steps.push(['rotate selection 1+3', await rot()]);
  await pg.locator('.thumb').nth(1).hover(); await pg.locator('.thumb').nth(1).locator('[data-act=delete]').click(); await pg.waitForSelector('.modal');
  steps.push(['delete page 2 asks', (await pg.locator('.modal h2, .modal .modal-title').first().innerText()).trim()]);
  await pg.locator('.modal .btn', { hasText: 'Cancel' }).click(); await pg.waitForTimeout(200);
  steps.push(['toolbar', await pg.locator('.page-actions [data-act]').evaluateAll((e) => e.map((x) => x.dataset.act).join())]);
  for (const st of steps) log('page buttons ' + st[0], st.slice(1));
  await c.close();
  const t = await b.newContext({ ...devices['Pixel 7'] }); const tp = await t.newPage();
  await tp.goto(url); await tp.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await tp.waitForTimeout(400);
  await tp.locator('.rail-pages').tap(); await tp.waitForTimeout(400);
  const vis = (i) => tp.locator('.thumb').nth(i).locator('.tactions').evaluate((e) => getComputedStyle(e).opacity === '1');
  const before = [await vis(0), await vis(1)]; await tp.locator('.thumb').nth(1).tap(); await tp.waitForTimeout(300);
  log('page buttons on touch: only on the selected page', [before, [await vis(0), await vis(1)]]);
  await t.close();
}

// S. writing in other languages: each script gets a font that has it (Helvetica chosen, so all need one), the
// text stays searchable after saving and reopening, and saved files embed only the characters used
{
  const SAMPLES = [['Simplified Chinese + pinyin', '你好，世界。nǐ hǎo'], ['Traditional Chinese', '繁體中文測試'], ['Japanese', 'こんにちは、日本語です'], ['Korean', '안녕하세요 한국어'],
    ['Hindi', 'नमस्ते दुनिया'], ['Bengali', 'আমার সোনার বাংলা'], ['Tamil', 'வணக்கம் உலகம்'], ['Telugu', 'నమస్కారం'], ['Lao', 'ສະບາຍດີ'], ['Khmer', 'សួស្តីពិភពលោក'],
    ['Burmese', 'မင်္ဂလာပါ'], ['Thai + Chinese + English', 'ภาษาไทย 中文 English'], ['Russian', 'Привет, мир'], ['Vietnamese', 'Tiếng Việt có dấu']];
  const c = await b.newContext({ viewport: { width: 1400, height: 1000 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('languages: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  await pg.evaluate(async () => { const { app, viewer } = window.__margin; await app.mutate('blank', { pages: 'all', structure: true }, () => app.doc.insertBlank(0, 612, 792)); app.settings.textFont = 'helv'; viewer.scrollToPage(0); });
  await pg.waitForTimeout(600);
  const before = await pg.evaluate(() => window.__margin.app.exportBytes().length);
  const o = await pg.evaluate(() => { const r = window.__margin.viewer.views[0].ov.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width }; });
  const used = [];
  for (const [i, [, text]] of SAMPLES.entries()) {
    await pg.keyboard.press('t'); await pg.waitForTimeout(150);
    await pg.mouse.click(o.x + 40, o.y + 30 + i * 46); await pg.waitForTimeout(300);
    await pg.keyboard.insertText(text); await pg.mouse.click(o.x + o.w - 10, o.y + 5);
    for (let k = 0; k < 150 && await pg.evaluate(() => !!window.__margin.ix.editor || /^Loading/.test(document.querySelector('#toast').textContent)); k++) await pg.waitForTimeout(200);
    await pg.waitForTimeout(400); used.push((await pg.locator('#toast').innerText()).replace(/^.* so Margin used (.*) for them\.$/, '$1'));
  }
  const first = (t) => t.split(/[，、 ]/)[0];
  const found = await pg.evaluate((words) => words.map((w) => window.__margin.app.doc.search(w).length > 0), SAMPLES.map(([, t]) => first(t)));
  const bytes = await pg.evaluate(() => Array.from(window.__margin.app.exportBytes()));
  const reopened = await pg.evaluate(([bytes, words]) => { const { app } = window.__margin; app.open(new Uint8Array(bytes), 'languages.pdf'); return words.map((w) => app.doc.search(w).length > 0); }, [bytes, SAMPLES.map(([, t]) => first(t))]);
  SAMPLES.forEach(([name], i) => log('language ' + name, [used[i], found[i], reopened[i]]));
  log('languages: saved file grew by under 200 KB', bytes.length - before < 200 * 1024);
  await c.close();
}

// T. images to PDF: open images as a new PDF (one page each, paper turned to fit), insert images as pages
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('images: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(300);
  const make = (w, h, type, colour) => pg.evaluate(async ([w, h, type, colour]) => {
    const cv = new OffscreenCanvas(w, h), ctx = cv.getContext('2d'); ctx.fillStyle = colour; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.fillRect(w / 4, h / 4, w / 2, h / 2);
    return Array.from(new Uint8Array(await (await cv.convertToBlob({ type, quality: 0.9 })).arrayBuffer()));
  }, [w, h, type, colour]);
  const files = [
    { name: 'landscape.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(await make(1600, 1000, 'image/jpeg', '#c0392b')) },
    { name: 'portrait.png', mimeType: 'image/png', buffer: Buffer.from(await make(800, 1200, 'image/png', '#2471a3')) },
    { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not an image') },
  ];
  await pg.locator('#file-open').setInputFiles(files); await pg.waitForSelector('.modal');
  const dialog = (await pg.locator('.modal').innerText()).replace(/\s+/g, ' ');
  await pg.locator('.modal .btn.primary').click(); await pg.waitForTimeout(1500);
  const doc = () => pg.evaluate(() => { const { app } = window.__margin; return { name: app.fileName, dirty: app.dirty, pages: Array.from({ length: app.doc.pageCount }, (_, i) => { const s = app.doc.pageSize(i); return Math.round(s.w) + 'x' + Math.round(s.h); }) }; });
  log('images to PDF dialog', dialog);
  log('images to PDF', [JSON.stringify(await doc()), (await pg.locator('#toast').innerText()).replace(/\s+/g, ' ')]);
  // insert one more image as a page, after the selected page, Letter size with a small margin
  await pg.locator('.thumb').nth(0).click();
  await pg.locator('#file-merge').setInputFiles([{ name: 'more.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(await make(900, 900, 'image/jpeg', '#1e8449')) }]);
  await pg.waitForSelector('.modal'); await pg.locator('.modal input[value=letter]').check(); await pg.locator('.modal input[name=ip-margin][value="18"]').check();
  await pg.locator('.modal .btn.primary').click(); await pg.waitForTimeout(1500);
  log('image inserted as page 2', JSON.stringify(await doc()));
  await c.close();
}

// U. scan with camera: a photo of a tilted page is found, straightened and cleaned, then becomes a new PDF
{
  const c = await b.newContext({ ...devices['Pixel 7'] }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('scan: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(300);
  const photo = await pg.evaluate(async () => {
    const cv = new OffscreenCanvas(1600, 1200), x = cv.getContext('2d');
    x.fillStyle = '#3b332c'; x.fillRect(0, 0, 1600, 1200);
    x.save(); x.translate(800, 600); x.rotate(0.12); const g = x.createLinearGradient(-450, 0, 450, 0); g.addColorStop(0, '#f2efe8'); g.addColorStop(1, '#a9a69f');
    x.fillStyle = g; x.fillRect(-420, -540, 840, 1080); x.fillStyle = '#222'; x.font = '30px serif';
    for (let i = 0; i < 14; i++) x.fillText('Line ' + (i + 1) + ' of the scanned document text', -360, -330 + i * 56); x.restore();
    return Array.from(new Uint8Array(await (await cv.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer()));
  });
  await menuPick(pg, 'Scan', true); await pg.waitForSelector('.scan');
  const finishHidden = await pg.locator('#scan-finish').isHidden();
  const [chooser] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator('#scan-choose').tap()]);
  await chooser.setFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(photo) }); await pg.waitForSelector('.scan-edit:not([hidden])'); await pg.waitForTimeout(300);
  // the corners found, in photo pixels, against the page's true corners (rotated 0.12 rad about the centre)
  const found = await pg.evaluate(() => [...document.querySelectorAll('.scan-handle')].map((el) => { const c = document.querySelector('.scan-photo'), k = 1600 / c.getBoundingClientRect().width; return [parseFloat(el.style.left) * k, parseFloat(el.style.top) * k]; }));
  const truth = [[-420, -540], [420, -540], [420, 540], [-420, 540]].map(([x, y]) => [800 + x * Math.cos(0.12) - y * Math.sin(0.12), 600 + x * Math.sin(0.12) + y * Math.cos(0.12)]);
  const error = Math.max(...found.map((p, i) => Math.hypot(p[0] - truth[i][0], p[1] - truth[i][1])));
  await pg.locator('#scan-keep').tap(); await pg.waitForSelector('.scan-thumb', { timeout: 20000 });
  await pg.locator('#scan-create').tap(); await pg.waitForTimeout(1500);
  const result = await pg.evaluate(() => { const { app } = window.__margin, s = app.doc.pageSize(0); return [/^Scan \d{4}-\d\d-\d\d \d\d\.\d\d\.pdf$/.test(app.fileName), app.dirty, app.doc.pageCount, Math.round(s.h), Math.abs(s.w / s.h - 840 / 1080) < 0.03]; });
  log('scan', [finishHidden, error < 30, ...result]);
  await c.close();
}

// V. recognise text (OCR): a picture of English and Thai text, read with English + Thai, becomes searchable
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('ocr: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(300);
  const img = await pg.evaluate(async () => {
    const cv = new OffscreenCanvas(1700, 1100), x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1700, 1100); x.fillStyle = '#111';
    x.font = '56px serif'; x.fillText('The quick brown fox jumps over the lazy dog.', 80, 200); x.fillText('Invoice number 2026-118, total 4,250 baht.', 80, 320);
    x.font = '60px sans-serif'; x.fillText('ภาษาไทยอ่านได้ถูกต้อง', 80, 460);
    return Array.from(new Uint8Array(await (await cv.convertToBlob({ type: 'image/png' })).arrayBuffer()));
  });
  await pg.locator('#file-open').setInputFiles([{ name: 'scan.png', mimeType: 'image/png', buffer: Buffer.from(img) }]); await pg.waitForSelector('.modal'); await pg.locator('.modal .btn.primary').click(); await pg.waitForTimeout(1200);
  await menuPick(pg, 'Recognise text'); await pg.waitForSelector('.modal');
  await pg.locator('.modal .ocr-langs input').evaluateAll((els) => els.forEach((e) => (e.checked = ['eng', 'tha'].includes(e.value))));
  await pg.locator('.modal .btn.primary').click();
  await pg.waitForFunction(() => /^Recognised|^No text|failed/.test(document.querySelector('#toast')?.textContent || ''), null, { timeout: 180000 });
  const found = await pg.evaluate(() => { const d = window.__margin.app.doc; return ['quick', 'lazy', '2026-118', 'ภาษาไทย'].map((w) => d.search(w).length > 0); });
  const quick = await pg.evaluate(() => window.__margin.app.doc.search('quick')[0].rects[0]);
  log('ocr', [(await pg.locator('#toast').innerText()).replace(/\d+ lines?/, 'N lines'), ...found, quick.l > 75 && quick.l < 95]);
  // running it again with "skip pages that already have text" finds nothing to do
  await menuPick(pg, 'Recognise text'); await pg.waitForSelector('.modal'); await pg.locator('.modal .btn.primary').click(); await pg.waitForTimeout(500);
  log('ocr again skips pages with text', (await pg.locator('#toast').innerText()).startsWith('Those pages already have text'));
  await c.close();
}

// W. compare with another PDF: the original welcome document against an edited copy (a line removed, a sentence added)
{
  const c = await b.newContext({ viewport: { width: 1400, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('compare: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(300);
  const before = await pg.evaluate(() => Array.from(window.__margin.app.exportBytes()));
  await pg.evaluate(async () => {
    const { app, writeRichText } = window.__margin;
    await app.mutate('test edits', { pages: [0] }, async () => {
      await writeRichText(app.doc, 0, { v: 1, paras: [[{ t: 'This sentence was added for the comparison.' }]], font: 'helv', size: 12, color: '171a21', align: 'left', lh: 1.2, bm: [1, 0, 0, 1, 72, 40] });
      const r = app.doc.search('Highlights, notes')[0].rects[0], P = app.doc.P, lib = app.doc.lib;
      app.doc.withPage(0, (page) => { for (let i = P.FPDFPage_CountObjects(page) - 1; i >= 0; i--) { const o = P.FPDFPage_GetObject(page, i); if (P.FPDFPageObj_GetType(o) !== 1) continue; const buf = lib.alloc(16); P.FPDFPageObj_GetBounds(o, buf, buf + 4, buf + 8, buf + 12); const [l, bo, rr, t] = [0, 1, 2, 3].map((k) => lib.M.getValue(buf + k * 4, 'float')); lib.free(buf); if (bo <= r.t && t >= r.b && l <= r.r && rr >= r.l) { P.FPDFPage_RemoveObject(page, o); P.FPDFPageObj_Destroy(o); } } P.FPDFPage_GenerateContent(page); });
    });
  });
  await pg.locator('#file-compare').setInputFiles({ name: 'Welcome (old).pdf', mimeType: 'application/pdf', buffer: Buffer.from(before) });
  await pg.waitForSelector('.cmp'); await pg.waitForTimeout(1200);
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(600);
  const text = [await pg.locator('.cmp-summary').innerText(), (await pg.locator('.cmp-item').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')).join(' | '), await pg.locator('.cmp-mark.del').count(), await pg.locator('.cmp-mark.ins').count()];
  await pg.locator('.cmp [data-mode=overlay]').click(); await pg.waitForTimeout(1200);
  // the overlay of page 1 has red (removed) and green (added) pixels
  const colours = await pg.evaluate(() => { const cv = document.querySelector('.cmp-overlay canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let red = 0, green = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] > 200 && d[i + 1] < 80) red++; if (d[i + 1] > 140 && d[i] < 60) green++; } return [red > 50, green > 50]; });
  await pg.locator('.cmp [data-mode=text]').click(); await pg.locator('.cmp .btn', { hasText: 'Swap' }).click(); await pg.waitForTimeout(500);
  const swapped = await pg.locator('.cmp-summary').innerText();
  await pg.locator('.cmp .iconbtn[aria-label=Close]').click();
  log('compare', [...text, ...colours, swapped, await pg.locator('.cmp').count()]);
  await c.close();
}

// X. open several files at once: put in order, combined into one new unsaved PDF
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('combine: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(300);
  const pdfOf = (pages) => pg.evaluate(async (pages) => { const { app } = window.__margin; const bytes = app.exportBytes(); return Array.from(bytes); }, pages);
  const welcome = await pdfOf(3);
  const png = await pg.evaluate(async () => { const cv = new OffscreenCanvas(600, 800), x = cv.getContext('2d'); x.fillStyle = '#2471a3'; x.fillRect(0, 0, 600, 800); return Array.from(new Uint8Array(await (await cv.convertToBlob({ type: 'image/png' })).arrayBuffer())); });
  await pg.locator('#file-open').setInputFiles([
    { name: 'first.pdf', mimeType: 'application/pdf', buffer: Buffer.from(welcome) },
    { name: 'second.pdf', mimeType: 'application/pdf', buffer: Buffer.from(welcome) },
    { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from(png) },
  ]);
  await pg.waitForSelector('.modal .combine-list');
  const listed = (await pg.locator('.combine-list li').allInnerTexts()).map((t) => t.split('\n')[0]);
  await pg.locator('.combine-list li').nth(2).locator('[title="Move up"]').click(); // photo before second.pdf
  const reordered = (await pg.locator('.combine-name').allInnerTexts()).join(', ');
  await pg.locator('.modal .btn.primary').click();
  await pg.waitForSelector('.modal .ocr-langs, .modal input[name=ip-size]'); await pg.locator('.modal .btn.primary').click();
  await pg.waitForFunction(() => /^Combined/.test(document.querySelector('#toast')?.textContent || ''), null, { timeout: 30000 });
  const result = await pg.evaluate(() => { const { app } = window.__margin; return [app.fileName, app.doc.pageCount, app.dirty, app.undoStack.length, Math.round(app.doc.pageSize(3).w) + 'x' + Math.round(app.doc.pageSize(3).h)]; });
  log('combine files', [listed.join(', '), reordered, ...result]);
  await c.close();
}

// Y. save all images: each picture once (JPEG kept as JPEG, others as PNG), in a ZIP
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('images zip: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(300);
  const make = (type, colour) => pg.evaluate(async ([type, colour]) => { const cv = new OffscreenCanvas(500, 400), x = cv.getContext('2d'); x.fillStyle = colour; x.fillRect(0, 0, 500, 400); x.fillStyle = '#fff'; x.fillRect(100, 100, 300, 200); return Array.from(new Uint8Array(await (await cv.convertToBlob({ type, quality: 0.9 })).arrayBuffer())); }, [type, colour]);
  const jpg = Buffer.from(await make('image/jpeg', '#c0392b')), png = Buffer.from(await make('image/png', '#2471a3'));
  await pg.locator('#file-open').setInputFiles([{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: jpg }, { name: 'b.png', mimeType: 'image/png', buffer: png }, { name: 'c.jpg', mimeType: 'image/jpeg', buffer: jpg }]);
  await pg.waitForSelector('.modal'); await pg.locator('.modal .btn.primary').click(); await pg.waitForTimeout(1500);
  const [download] = await Promise.all([pg.waitForEvent('download'), menuPick(pg, 'Save all images')]);
  const zip = await (await download.createReadStream()).toArray().then((chunks) => Buffer.concat(chunks));
  // names from the ZIP's central directory
  const names = []; for (let i = 0; i + 46 < zip.length; i++) if (zip.readUInt32LE(i) === 0x02014b50) { const n = zip.readUInt16LE(i + 28); names.push(zip.subarray(i + 46, i + 46 + n).toString()); }
  log('save all images', [download.suggestedFilename(), names.join(', ')]);
  await c.close();
}

// Z. a damaged PDF (broken index) opens recovered, with an offer to save a repaired copy that is sound
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('repair: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(300);
  const good = Buffer.from(await pg.evaluate(() => Array.from(window.__margin.app.exportBytes())));
  const sound = (buf) => { const tail = buf.subarray(-8192).toString('latin1'), m = /startxref\s+(\d+)\s+%%EOF/.exec(tail.slice(tail.lastIndexOf('startxref'))); return !!m && /^\s*(xref|\d+\s+\d+\s+obj)/.test(buf.subarray(+m[1], +m[1] + 40).toString('latin1')); };
  // break the index: point startxref somewhere wrong
  const text = good.toString('latin1'), at = text.lastIndexOf('startxref'), broken = Buffer.from(text.slice(0, at) + 'startxref\n12345\n%%EOF\n', 'latin1');
  await pg.locator('#file-open').setInputFiles({ name: 'damaged.pdf', mimeType: 'application/pdf', buffer: broken }); await pg.waitForTimeout(1200);
  const opened = await pg.evaluate(() => [window.__margin.app.fileName, window.__margin.app.doc.pageCount]), warning = await pg.locator('#toast').innerText();
  const [download] = await Promise.all([pg.waitForEvent('download'), pg.locator('#toast button', { hasText: 'Save repaired copy' }).click()]);
  const repaired = await (await download.createReadStream()).toArray().then((chunks) => Buffer.concat(chunks));
  log('repair', [sound(good), sound(broken), ...opened, warning.replace(/\s+/g, ' '), download.suggestedFilename(), sound(repaired)]);
  await c.close();
}

// AA. detect form fields on a printed-style form: ruled lines, typed underscores, a checkbox and a box; a table ignored
{
  const c = await b.newContext({ viewport: { width: 1280, height: 1000 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('detect fields: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(300);
  const n = await pg.evaluate(async () => {
  const { app, writeRichText } = window.__margin, doc = app.doc, P = doc.P, n = doc.pageCount;
  await app.mutate('test form', { pages: 'all', structure: true }, async () => {
    doc.insertBlank(n, 612, 792);
    const text = async (t, x, y, size = 12) => writeRichText(doc, n, { v: 1, paras: [[{ t }]], font: 'helv', size, color: '171a21', align: 'left', lh: 1.2, bm: [1, 0, 0, 1, x, y] });
    await text('Application form', 72, 740, 18);
    await text('Full name:', 72, 700); await text('Date of birth:', 72, 660); await text('Phone: ____________________', 72, 620);
    await text('I agree to the terms', 92, 580); await text('Comments', 72, 548);
    for (const [r, row] of [['Item', 'Qty'], ['Pens', '4'], ['Paper', '2']].entries()) for (const [c, cell] of row.entries()) await text(cell, 80 + c * 150, 372 - r * 30);
    doc.withPage(n, (page) => {
      const line = (x0, y0, x1, y1) => { const p = P.FPDFPageObj_CreateNewPath(x0, y0); P.FPDFPath_LineTo(p, x1, y1); P.FPDFPath_SetDrawMode(p, 0, 1); P.FPDFPageObj_SetStrokeWidth(p, 0.8); P.FPDFPage_InsertObject(page, p); };
      const rect = (x, y, w, h) => { const p = P.FPDFPageObj_CreateNewRect(x, y, w, h); P.FPDFPath_SetDrawMode(p, 0, 1); P.FPDFPageObj_SetStrokeWidth(p, 0.8); P.FPDFPage_InsertObject(page, p); };
      line(140, 698, 420, 698); line(160, 658, 300, 658);
      rect(72, 577, 12, 12); rect(72, 440, 468, 100);
      for (let i = 0; i <= 3; i++) line(72, 390 - i * 30, 522, 390 - i * 30); for (let i = 0; i <= 3; i++) line(72 + i * 150, 390, 72 + i * 150, 300);
      P.FPDFPage_GenerateContent(page);
    });
  });
  window.__margin.viewer.scrollToPage(n);
  return n;
});
  await pg.waitForTimeout(500);
  await menuPick(pg, 'Detect form fields'); await pg.waitForSelector('.modal');
  const dialog = (await pg.locator('.modal p').first().innerText());
  await pg.locator('.modal .btn.primary').click(); await pg.waitForTimeout(800);
  const fields = await pg.evaluate((n) => window.__margin.app.doc.fields(n).map((f) => f.name + ':' + f.type).sort().join(', '), n);
  const others = await pg.evaluate((n) => Array.from({ length: n }, (_, i) => window.__margin.app.doc.fields(i).length).join(','), n);
  log('detect form fields', [dialog, fields, others, await pg.evaluate(() => window.__margin.app.tool), await pg.evaluate(() => window.__margin.app.undoLabel)]);
  await c.close();
}

// AB. save as Markdown / text: the welcome PDF's headings, paragraphs (Thai lines joined without a space) and plain text
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('save as text: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(300);
  const save = async (format) => {
    await menuPick(pg, 'Save as Markdown'); await pg.waitForSelector('.modal');
    await pg.locator(`.modal input[value=${format}]`).check();
    const [d] = await Promise.all([pg.waitForEvent('download'), pg.locator('.modal .btn.primary').click()]);
    return [d.suggestedFilename(), Buffer.concat(await (await d.createReadStream()).toArray()).toString('utf8')];
  };
  const [mdName, md] = await save('md'), [txtName, txt] = await save('txt');
  const blocks = md.trim().split(/\n\n/);
  log('save as text', [mdName, blocks.filter((x) => x.startsWith('#')).join(' | '), blocks.length, blocks.some((x) => /^ภาษาไทย.*ฐานวรรณยุกต์/.test(x)), md.includes('Edit text Choose Text (T)'), txtName, /^#/m.test(txt), txt.trim().split(/\n\n/).length]);
  await c.close();
}

// AC. one Select tool: objects select and move, page text double-clicks into Edit text, Edit text drags text, Form field drags fields
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('select tool: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const E = (f, a) => pg.evaluate(f, a);
  const at = async (page, r) => { await E((i) => window.__margin.viewer.views[i].ov.scrollIntoView({ block: 'start' }), page); await pg.waitForTimeout(400); return E(([i, r]) => { const pv = window.__margin.viewer.views[i]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + bx.w / 2, y: o.y + bx.y + bx.h / 2 }; }, [page, r]); };
  const chosen = () => E(() => window.__margin.arrange.selected().map((it) => it.label).join());
  const drag = async (q, dx, dy) => { await pg.mouse.move(q.x, q.y); await pg.mouse.down(); await pg.mouse.move(q.x + dx, q.y + dy, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(700); };
  const out = [await E(() => [...document.querySelectorAll('#rail .tool')].slice(0, 3).map((t) => t.dataset.tool).join())];
  await E(async () => { const { app } = window.__margin; await app.mutate('img', { pages: [0] }, () => app.doc.addImage(0, [60, 0, 0, 40, 480, 690], { rgba: new Uint8ClampedArray(16).fill(90), w: 2, h: 2 })); });
  let q = await at(0, { l: 480, r: 540, b: 690, t: 730 }); await pg.mouse.click(q.x, q.y); await pg.waitForTimeout(300); out.push(await chosen());
  await drag(q, 30, 0); out.push(await E(() => { const it = window.__margin.arrange.selected()[0]; return Math.round(it.bounds.l); }));
  const hl = await E(() => window.__margin.app.doc.annots(0).find((a) => a.subtype === 9).rect);
  q = await at(0, hl); await pg.mouse.click(q.x, q.y); await pg.waitForTimeout(600); out.push(await chosen());
  await drag(q, 40, 30); out.push(await E((l) => Math.round(window.__margin.app.doc.annots(0).find((a) => a.subtype === 9).rect.l - l), hl.l));
  const words = await E(() => window.__margin.app.doc.search('Draw and shapes')[0].rects[0]);
  q = await at(0, words); await pg.mouse.click(q.x, q.y); await pg.waitForTimeout(600); out.push(await chosen() || 'nothing');
  await pg.mouse.dblclick(q.x, q.y); await pg.waitForTimeout(500); out.push(await E(() => [window.__margin.app.tool, !!document.querySelector('.editor')].join()));
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  const title = await E(() => window.__margin.app.doc.search('A form to fill')[0].rects[0]);
  q = await at(1, title); await drag(q, 50, 30);
  out.push(await E((l) => [Math.round(window.__margin.app.doc.search('A form to fill')[0].rects[0].l - l) > 30, !!document.querySelector('.editor')].join(), title.l));
  await pg.keyboard.press('f'); await pg.waitForTimeout(300);
  const field = await E(() => { const { viewer } = window.__margin; return viewer.fieldsOf(viewer.views[1]).find((f) => f.name === 'email').rect; });
  q = await at(1, field); await drag(q, 40, 20);
  out.push(await E((l) => { const { viewer } = window.__margin; return [Math.round(viewer.fieldsOf(viewer.views[1]).find((f) => f.name === 'email').rect.l - l) > 30, !!document.querySelector('.modal')].join(); }, field.l));
  await pg.keyboard.press('v'); await pg.waitForTimeout(300); out.push(await E(() => document.querySelectorAll('.page[data-index="1"] .fld').length));
  // Text box tool on an existing text box edits it instead of stacking a new one
  q = await at(0, { l: 300, r: 500, b: 700, t: 740 });
  await pg.keyboard.press('b'); await drag({ x: q.x - 100, y: q.y - 20 }, 200, 40); await pg.keyboard.type('First box'); await pg.mouse.click(5, 450); await pg.waitForTimeout(800);
  await pg.keyboard.press('b'); await pg.mouse.click(q.x - 60, q.y - 5); await pg.waitForTimeout(500);
  out.push(await E(() => [window.__margin.app.doc.annots(0).filter((a) => a.subtype === 3).length, document.querySelector('.ftedit')?.textContent].join()));
  log('select tool', out);
  await c.close();
}

// AD. after placing: one-off tools hand over to Select with the new thing selected; drawing tools stay; double-click keeps a tool on
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('after placing: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const g = await pg.locator('.page[data-index="0"]').boundingBox();
  const state = () => pg.evaluate(() => { const { app, arrange } = window.__margin; return [app.tool, arrange.selected().map((i) => i.label).join(), app.toolLocked].join('|'); });
  const drag = async (x, y, dx, dy) => { await pg.mouse.move(g.x + x, g.y + y); await pg.mouse.down(); await pg.mouse.move(g.x + x + dx, g.y + y + dy, { steps: 5 }); await pg.mouse.up(); await pg.waitForTimeout(500); };
  const out = [];
  for (const key of ['r', 'o', 'l']) { await pg.keyboard.press(key); await drag(400, 150, 80, 50); out.push(key + ':' + await state()); }
  await pg.keyboard.press('b'); await drag(380, 250, 150, 40); await pg.keyboard.type('Box'); await pg.mouse.click(g.x + 20, g.y + 20); await pg.waitForTimeout(900); out.push('b:' + await state());
  await pg.keyboard.press('d'); await drag(400, 350, 80, 30); out.push('d:' + await state());
  await pg.keyboard.press('r'); await pg.locator('#rail .tool[data-group=shapes]').dblclick(); await pg.waitForTimeout(200);
  const n = await pg.evaluate(() => window.__margin.app.doc.annots(0).length);
  await drag(100, 150, 60, 40); await drag(100, 220, 60, 40);
  out.push('kept on:' + await state() + '|' + (await pg.evaluate(() => window.__margin.app.doc.annots(0).length) - n) + '|' + await pg.locator('#rail .tool.locked').count());
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); out.push('esc:' + await state());
  log('after placing', out);
  await c.close();
}

// AE. text selection with Select: drag across page text, copy it, highlight it from the menu, click the highlight, Esc
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('text selection: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const E = (f, a) => pg.evaluate(f, a);
  const q = await E(() => { const { app, viewer } = window.__margin; const r = app.doc.search('A PDF editor that runs')[0].rects[0]; const pv = viewer.views[0]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x, y: o.y + bx.y + bx.h / 2, w: bx.w }; });
  const out = [];
  await pg.mouse.move(q.x + 2, q.y); await pg.mouse.down(); await pg.mouse.move(q.x + q.w + 300, q.y, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(300);
  out.push(await E(() => window.__margin.ix.texts.sel?.text));
  out.push(await E(() => document.querySelector('#ribbon').innerText.replace(/\s+/g, ' ').trim()));
  await pg.keyboard.press('Control+c'); await pg.waitForTimeout(200); out.push(await E(() => navigator.clipboard.readText()));
  await pg.mouse.click(q.x + 20, q.y, { button: 'right' }); await pg.waitForTimeout(200);
  out.push(await E(() => [...document.querySelectorAll('.ctxmenu .ctx-label')].map((e) => e.textContent).join(' | ')));
  await pg.locator('.ctxmenu .ctx-item', { hasText: 'Highlight' }).click(); await pg.waitForTimeout(600);
  out.push(await E(() => window.__margin.app.doc.annots(0).filter((a) => a.subtype === 9).length));
  await pg.mouse.click(q.x + 20, q.y); await pg.waitForTimeout(600); out.push(await E(() => window.__margin.arrange.selected().map((i) => i.label).join()));
  await pg.mouse.move(q.x + 2, q.y); await pg.mouse.down(); await pg.mouse.move(q.x + 60, q.y, { steps: 5 }); await pg.mouse.up(); await pg.waitForTimeout(300);
  out.push(await E(() => [window.__margin.ix.texts.sel?.text, window.__margin.arrange.selected().length].join('|')));
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); out.push(await E(() => [!window.__margin.ix.texts.sel, document.querySelectorAll('.tsel').length].join()));
  log('text selection', out);
  await c.close();
}

// AF. touch screens: Text tool — a finger on text scrolls, a tap edits, the grip moves it, a tap on blank space
// finishes (a second one starts new text); Select — a long press selects a word, dragging extends it
{
  const { devices } = createRequire(import.meta.url)('playwright');
  const c = await b.newContext({ ...devices['Pixel 7'] }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('touch text: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(500);
  const E = (f, a) => pg.evaluate(f, a);
  const cdp = await c.newCDPSession(pg);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const at = (q) => E((q) => { const { app, viewer } = window.__margin; const r = app.doc.search(q)[0].rects[0]; const pv = viewer.views[0]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + 6, y: o.y + bx.y + bx.h / 2 }; }, q);
  const top = () => E(() => document.querySelector('#viewer').scrollTop);
  const toTop = async () => { await E(() => { document.querySelector('#viewer').scrollTop = 0; }); await pg.waitForTimeout(300); };
  const swipe = async (p, n = 8) => { await touch('touchStart', p.x, p.y); for (let i = 1; i <= n; i++) { await touch('touchMove', p.x, p.y - i * 20); await pg.waitForTimeout(16); } await touch('touchEnd'); await pg.waitForTimeout(500); };
  const out = [];
  // Select
  let p = await at('Choose Text (T)'), t0 = await top(); await swipe(p);
  out.push([(await top()) > t0, await E(() => window.__margin.ix.texts.sel?.text || null)].join());
  await toTop(); p = await at('Choose Text (T)'); t0 = await top();
  await touch('touchStart', p.x + 10, p.y); await pg.waitForTimeout(650); out.push(await E(() => window.__margin.ix.texts.sel?.text));
  for (let i = 1; i <= 6; i++) { await touch('touchMove', p.x + 10 + i * 30, p.y); await pg.waitForTimeout(30); } await touch('touchEnd'); await pg.waitForTimeout(400);
  out.push([await E(() => window.__margin.ix.texts.sel?.text), (await top()) === t0].join('|'));
  p = await at('ภาษาไทย'); await touch('touchStart', p.x + 4, p.y); await pg.waitForTimeout(650); await touch('touchEnd'); await pg.waitForTimeout(300); out.push(await E(() => window.__margin.ix.texts.sel?.text));
  // Text tool
  await E(() => window.__margin.app.setTool('edittext')); await pg.waitForTimeout(300);
  p = await at('Welcome to Margin'); t0 = await top(); await swipe({ x: p.x + 10, y: p.y + 60 }, 4);
  out.push([(await top()) > t0, await E(() => !!document.querySelector('.editor'))].join());
  await toTop(); p = await at('Welcome to Margin'); const before = await E(() => window.__margin.app.doc.search('Welcome to Margin')[0].rects[0]);
  await touch('touchStart', p.x + 10, p.y); await touch('touchEnd'); await pg.waitForTimeout(700);
  out.push([await E(() => !!document.querySelector('.editor')), await pg.locator('.edgrip').count(), await E(() => document.activeElement?.classList.contains('editor'))].join());
  const g = await E(() => { const r = document.querySelector('.edgrip').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const edBox = () => E(() => { const r = document.querySelector('.editor').getBoundingClientRect(); return { x: r.x, y: r.y }; }), e0 = await edBox();
  await touch('touchStart', g.x, g.y); for (let i = 1; i <= 10; i++) { await touch('touchMove', g.x + i * 4, g.y + i * 8); await pg.waitForTimeout(16); } await touch('touchEnd'); await pg.waitForTimeout(300);
  const e1 = await edBox(); out.push('editor follows the grip:' + [Math.round(e1.x - e0.x), Math.round(e1.y - e0.y)].join() + ' old place covered:' + await pg.locator('.edpatch').count());
  p = await at('Pages'); await swipe({ x: p.x, y: p.y + 200 }, 6); out.push(await E(() => !!document.querySelector('.editor')));
  await toTop(); const page0 = await pg.locator('.page[data-index="0"]').boundingBox();
  await touch('touchStart', page0.x + 300, page0.y + 25); await touch('touchEnd'); await pg.waitForTimeout(1200);
  out.push(await E((b0) => { const r = window.__margin.app.doc.search('Welcome to Margin')[0].rects[0]; return [!!document.querySelector('.editor'), r.l - b0.l > 30, b0.t - r.t > 30].join(); }, before));
  await touch('touchStart', page0.x + 300, page0.y + 25); await touch('touchEnd'); await pg.waitForTimeout(600);
  out.push(await E(() => window.__margin.ix.editor?.kind || null));
  // a block as wide as the page still moves sideways with the grip; the editor keeps the focus
  await E(() => window.__margin.ix.cancelEditor()); await pg.waitForTimeout(300);
  await E(async () => { const { app, writeRichText } = window.__margin; await app.mutate('t', { pages: [0] }, () => writeRichText(app.doc, 0, { v: 1, paras: [[{ t: 'A wide paragraph of added text that wraps across nearly the whole width of the page, several lines long.' }]], font: 'helv', size: 14, color: '#181a21', align: 'left', lh: 1.4, width: 500, bm: [1, 0, 0, 1, 56, 300] })); });
  await pg.waitForTimeout(600);
  const wr = await E(() => { const { app, viewer } = window.__margin; const r = app.doc.search('A wide paragraph')[0].rects[0]; viewer.views[0].ov.scrollIntoView({ block: 'center' }); return r; }); await pg.waitForTimeout(400);
  const wp = await E((r) => { const pv = window.__margin.viewer.views[0]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + 10, y: o.y + bx.y + bx.h / 2 }; }, wr);
  await touch('touchStart', wp.x, wp.y); await touch('touchEnd'); await pg.waitForTimeout(800);
  const wg = await E(() => { const r = document.querySelector('.edgrip').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await touch('touchStart', wg.x, wg.y); for (let i = 1; i <= 10; i++) { await touch('touchMove', wg.x + i * 8, wg.y + i * 3); await pg.waitForTimeout(16); } await touch('touchEnd'); await pg.waitForTimeout(300);
  out.push(await E(() => [Math.round(window.__margin.ix.editor?.shiftX), document.activeElement?.classList.contains('editor')].join()));
  log('touch text', out);
  await c.close();
}

// AG. text dragged on top of other text stays its own run (clicking it edits only it)
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('overlap text: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const E = (f, a) => pg.evaluate(f, a);
  await pg.keyboard.press('t'); await pg.waitForTimeout(300);
  const pos = (q) => E((q) => { const { app, viewer } = window.__margin; const r = app.doc.search(q, { matchCase: true })[0].rects[0]; const pv = viewer.views[0]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + 10, y: o.y + bx.y + bx.h / 2 }; }, q);
  const out = [];
  for (const [from, onto, dx] of [['Edit text', 'Add text', 12], ['Choose Text (T)', 'With Text (T)', 30]]) {
    const a = await pos(from), t = await pos(onto);
    await pg.mouse.move(a.x, a.y); await pg.mouse.down(); await pg.mouse.move(t.x + dx, t.y, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(900);
    const a2 = await pos(from); await pg.mouse.click(a2.x + 2, a2.y); await pg.waitForTimeout(500);
    out.push(await E(() => document.querySelector('.editor')?.innerText));
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); await pg.keyboard.press('t'); await pg.waitForTimeout(300);
  }
  log('text dropped on text', out);
  await c.close();
}

// AH. highlights, underlines and links on text move with the text (Text tool drag)
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('riders: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const E = (f, a) => pg.evaluate(f, a);
  await E(async () => { const { app } = window.__margin; const r = app.doc.search('Highlights, notes and drawings')[0].rects[0]; await app.mutate('x', { pages: [0] }, () => { app.doc.addLink(0, r, { uri: 'https://example.com' }); app.doc.addMarkup(0, 10, [r], [0, 0, 255, 255], 'me'); }); });
  await pg.keyboard.press('t'); await pg.waitForTimeout(300);
  const pos = (q) => E((q) => { const { app, viewer } = window.__margin; const r = app.doc.search(q)[0].rects[0]; const pv = viewer.views[0]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + 8, y: o.y + bx.y + bx.h / 2, r }; }, q);
  const state = () => E(() => { const d = window.__margin.app.doc; return { hl: d.annots(0).find((a) => a.subtype === 9).rect, ul: d.annots(0).find((a) => a.subtype === 10).rect, link: d.links(0).at(-1).rect }; });
  const out = [];
  for (const q of ['quick brown fox', 'Highlights, notes and drawings']) {
    const a = await pos(q), s0 = await state();
    await pg.mouse.move(a.x, a.y); await pg.mouse.down(); await pg.mouse.move(a.x + 40, a.y + 50, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(900);
    const a1 = (await pos(q)).r, s1 = await state(), moved = (dx, dy) => Math.abs(dx) > 20 && Math.abs(dy) > 20;
    const d = (k) => moved(s1[k].l - s0[k].l, s1[k].t - s0[k].t);
    out.push([q, moved(a1.l - a.r.l, a1.t - a.r.t), d('hl'), d('ul'), d('link')].join());
  }
  log('marks move with text', out);
  await c.close();
}

// AI. dragged and nudged things stop at the page edge
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('page edge: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const E = (f, a) => pg.evaluate(f, a);
  const scr = (r) => E((r) => { const pv = window.__margin.viewer.views[0]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + bx.w / 2, y: o.y + bx.y + bx.h / 2 }; }, r);
  const drag = async (a, dx, dy) => { await pg.mouse.move(a.x, a.y); await pg.mouse.down(); await pg.mouse.move(a.x + dx, a.y + dy, { steps: 10 }); await pg.mouse.up(); await pg.waitForTimeout(900); };
  const noteR = () => E(() => Math.round(window.__margin.app.doc.annots(0).find((a) => a.subtype === 1).rect.r));
  const out = [];
  await drag(await scr(await E(() => window.__margin.app.doc.annots(0).find((a) => a.subtype === 1).rect)), 600, 0); out.push(await noteR());
  for (let i = 0; i < 5; i++) await pg.keyboard.press('Shift+ArrowRight'); await pg.waitForTimeout(800); out.push(await noteR());
  await pg.keyboard.press('t'); await pg.waitForTimeout(300);
  const p = await scr(await E(() => window.__margin.app.doc.search('Highlights, notes and drawings')[0].rects[0]));
  await drag({ x: p.x - 30, y: p.y }, -700, 0); out.push(await E(() => Math.round(window.__margin.app.doc.search('Highlights, notes and drawings')[0].rects[0].l)));
  log('stops at the page edge', out);
  await c.close();
}

// AJ. text made too long for its line wraps at the right margin instead of running off the page
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('wrap at margin: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const E = (f, a) => pg.evaluate(f, a);
  const pos = (q) => E((q) => { const { app, viewer } = window.__margin; const r = app.doc.search(q)[0].rects[0]; const pv = viewer.views[0]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + 8, y: o.y + bx.y + bx.h / 2 }; }, q);
  const maxRight = () => E(() => Math.round(Math.max(...window.__margin.app.doc.textObjects(0).map((o) => o.bounds.r))));
  const out = [await maxRight()];
  await pg.keyboard.press('t'); await pg.waitForTimeout(300);
  let p = await pos('Highlight (H), underline'); await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(500);
  await pg.keyboard.press('End'); await pg.keyboard.type(' And this sentence keeps going well past the right edge of the page.'); await pg.keyboard.press('Control+Enter'); await pg.waitForTimeout(1500);
  out.push(await maxRight(), await E(() => window.__margin.app.doc.search('right edge of the page').length));
  p = await pos('Signature (S) lets'); await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(500);
  await pg.keyboard.press('End'); await pg.keyboard.type(' Done.'); await pg.keyboard.press('Control+Enter'); await pg.waitForTimeout(1200);
  out.push(await E(() => { const o = window.__margin.app.doc.textObjects(0).find((x) => x.text.includes('wherever you click. Done.')); return o ? !o.margin : 'missing'; }));
  // Enter in a line from the PDF starts a new line (as in any other text); Ctrl+Enter saves
  p = await pos('Save PDF writes a copy'); await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(500);
  await pg.keyboard.press('End'); await pg.keyboard.press('Enter'); await pg.keyboard.type('A second line.');
  out.push(await E(() => !!window.__margin.ix.editor));
  await pg.keyboard.press('Control+Enter'); await pg.waitForTimeout(1200);
  out.push(await E(() => { const { app } = window.__margin; const a = app.doc.search('Save PDF writes')[0]?.rects[0], b = app.doc.search('A second line.')[0]?.rects[0]; return a && b ? Math.round(a.b - b.t) > 0 && Math.abs(a.l - b.l) < 2 : 'missing'; }));
  log('long edits wrap at the margin', out);
  await c.close();
}

// AK. pasting plain text from elsewhere opens it as new text (Text tool) on the page in view
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('paste text: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const E = (f, a) => pg.evaluate(f, a);
  await E(() => navigator.clipboard.writeText('Pasted line one\nA second, much longer pasted line that should wrap at the right margin of this page nicely.'));
  await pg.mouse.click(1000, 600); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(600);
  const out = [await E(() => [window.__margin.app.tool, document.querySelector('.editor')?.innerText.split('\n').length].join())];
  const g = await pg.locator('.page[data-index="0"]').boundingBox(); await pg.mouse.click(g.x + 5, g.y + 5); await pg.waitForTimeout(1500);
  out.push(await E(() => window.__margin.app.doc.textObjects(0).filter((o) => /Pasted line one|much longer|nicely/.test(o.text)).map((o) => o.bounds.r <= 562).join()));
  log('paste plain text', out);
  await c.close();
}

// AL. the text editor opens on the text's own baseline, for Thai, Chinese and Latin text at a large size
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('editor baseline: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const E = (f, a) => pg.evaluate(f, a);
  const out = [];
  for (const [font, text] of [['sarabun', 'เราจะโต เราจะโต'], ['noto-sans-sc', '我们会长大'], ['helv', 'Big Latin text']]) {
    await E(async ([font, text]) => { const { app, writeRichText } = window.__margin; await app.mutate('t', { pages: [0] }, () => writeRichText(app.doc, 0, { v: 1, paras: [[{ t: text }]], font, size: 72, color: '#181a21', align: 'center', lh: 1.5, width: 420, bm: [1, 0, 0, 1, 90, 400] })); app.setTool('edittext'); window.__margin.viewer.views[0].ov.scrollIntoView({ block: 'start' }); }, [font, text]);
    await pg.waitForTimeout(700);
    const q = await E((text) => { const { app, viewer } = window.__margin; const o = app.doc.textObjects(0).find((t) => t.text && text.startsWith(t.text.trim().slice(0, 2))); const pv = viewer.views[0]; const [x, y] = pv.tf.apply ? pv.tf.apply(o.matrix[4], o.matrix[5]) : [0, 0]; const bx = pv.tf.box(o.bounds); const ov = pv.ov.getBoundingClientRect(); return { x: ov.x + bx.x + bx.w / 2, y: ov.y + bx.y + bx.h / 2, base: ov.y + y }; }, text);
    await pg.mouse.click(q.x, q.y); await pg.waitForTimeout(800);
    const base = await E(() => { const el = document.querySelector('.editor'); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t = w.nextNode(); while (t && !t.data.trim()) t = w.nextNode(); const mark = document.createElement('span'); mark.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; t.parentNode.insertBefore(mark, t); const y = mark.getBoundingClientRect().bottom; mark.remove(); return y; });
    out.push(font + ':' + (Math.abs(base - q.base) <= 2));
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); await E(() => window.__margin.app.undo()); await pg.waitForTimeout(400);
  }
  log('editor on the baseline', out);
  await c.close();
}

// AM. editing bold text after a reload shows the real bold face (not one faked from the regular face)
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('editor faces: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(400);
  const E = (f, a) => pg.evaluate(f, a);
  await E(async () => { const { app, writeRichText } = window.__margin; await app.mutate('t', { pages: [0] }, () => writeRichText(app.doc, 0, { v: 1, paras: [[{ t: 'เราจะโต เราจะโต', b: true }]], font: 'sarabun', size: 72, color: '#181a21', align: 'center', lh: 1.5, width: 420, bm: [1, 0, 0, 1, 90, 400] })); });
  await pg.waitForTimeout(1500); await pg.reload(); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(1500);
  const faces = () => E(() => [...document.fonts].filter((f) => f.family.includes('Sarabun') && f.status === 'loaded').map((f) => f.weight).sort().join('+'));
  const out = [await faces()];
  await E(() => window.__margin.app.setTool('edittext'));
  const r = await E(() => { const { app, viewer } = window.__margin; const o = app.doc.textObjects(0).filter((t) => t.margin).sort((a, b) => b.bounds.t - a.bounds.t)[0]; viewer.views[0].ov.scrollIntoView({ block: 'start' }); return o.bounds; }); await pg.waitForTimeout(400);
  const q = await E((r) => { const pv = window.__margin.viewer.views[0]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + bx.w / 2, y: o.y + bx.y + bx.h / 2 }; }, r);
  await pg.mouse.click(q.x, q.y); await pg.waitForTimeout(1500);
  out.push(await faces(), await E(() => !!document.querySelector('.editor')));
  log('editor uses the real bold face', out);
  await c.close();
}

// AN. phone: change the size of selected words in the editor with the ± buttons, and by typing a size then tapping back
{
  const { devices } = createRequire(import.meta.url)('playwright');
  const c = await b.newContext({ ...devices['Pixel 7'] }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('phone size: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(500);
  const E = (f, a) => pg.evaluate(f, a);
  const openEditor = async () => {
    await E(() => window.__margin.app.setTool('edittext')); await pg.waitForTimeout(300);
    const q = await E(() => { const { app, viewer } = window.__margin; const r = app.doc.search('Welcome to Margin')[0].rects[0]; const pv = viewer.views[0]; const bx = pv.tf.box(r); const o = pv.ov.getBoundingClientRect(); return { x: o.x + bx.x + 20, y: o.y + bx.y + bx.h / 2 }; });
    await pg.touchscreen.tap(q.x, q.y); await pg.waitForTimeout(800);
    await E(() => { const el = document.querySelector('.editor'); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t = w.nextNode(); while (t && !t.data.includes('Margin')) t = w.nextNode(); const i = t.data.indexOf('Margin'); const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + 6); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
    await pg.waitForTimeout(300);
  };
  const tapEl = async (sel) => { const p = await E((sel) => { const i = document.querySelector(sel); i.scrollIntoView({ inline: 'center', block: 'nearest' }); const r = i.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel); await pg.touchscreen.tap(p.x, p.y); await pg.waitForTimeout(400); };
  const sizes = () => E(() => [...document.querySelectorAll('.editor [data-z]')].map((n) => n.textContent + ':' + n.dataset.z).join());
  const out = [];
  await openEditor(); out.push(await pg.locator('.oframe').count());
  await tapEl('.sizer .step:last-child'); await tapEl('.sizer .step:last-child'); out.push(await sizes(), await E(() => document.activeElement?.classList.contains('editor')));
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  await openEditor(); await tapEl('#font-size'); await pg.keyboard.press('Control+a'); await pg.keyboard.type('30');
  const q = await E(() => { const r = document.querySelector('.editor').getBoundingClientRect(); return { x: r.x + 20, y: r.y + r.height / 2 }; });
  await pg.touchscreen.tap(q.x, q.y); await pg.waitForTimeout(600); out.push(await sizes());
  log('phone text size', out);
  await c.close();
}

// AO. phone: a form field keeps the focus (and the keyboard) when the keyboard opening makes the window shorter
{
  const { devices } = createRequire(import.meta.url)('playwright');
  const c = await b.newContext({ ...devices['Pixel 7'] }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('phone field: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(500);
  const E = (f, a) => pg.evaluate(f, a);
  await E(() => window.__margin.viewer.views[1].ov.scrollIntoView()); await pg.waitForTimeout(800);
  const p = await E(() => { const i = document.querySelector('.page[data-index="1"] input.fld'); i.scrollIntoView({ block: 'center' }); const r = i.getBoundingClientRect(); return { x: r.x + 10, y: r.y + r.height / 2 }; }); await pg.waitForTimeout(400);
  await pg.touchscreen.tap(p.x, p.y); await pg.waitForTimeout(200);
  await pg.setViewportSize({ width: 412, height: 520 }); await pg.waitForTimeout(800);
  await pg.keyboard.insertText('Amon'); await pg.waitForTimeout(300);
  log('phone form field keeps the keyboard', await E(() => [document.activeElement?.className, document.activeElement?.value].join()));
  await c.close();
}

// AQ. a text box comment made in another app (Acrobat's /DS, /DA, /C, /BS, /RD, callout /CL) keeps its look when edited
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('foreign text box: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(500);
  const E = (f, a) => pg.evaluate(f, a);
  await E(async () => {
    const { app } = window.__margin, d = app.doc, P = d.P, lib = d.lib;
    await app.mutate('foreign boxes', { pages: [2] }, () => d.withPage(2, (page) => {
      const make = (rect, str, fill, width, rd, cl) => {
        const a = P.FPDFPage_CreateAnnot(page, 3), r = lib.floats([rect[0], rect[3], rect[2], rect[1]]);
        P.FPDFAnnot_SetRect(a, r); lib.free(r);
        for (const [k, v] of Object.entries(str)) { const w = lib.wstr(v); P.FPDFAnnot_SetStringValue(a, k, w); lib.free(w); }
        P.FPDFAnnot_SetColor(a, 0, ...fill, 255);
        P.EPDFAnnot_SetBorderStyle(a, 1, width);
        if (rd) P.EPDFAnnot_SetRectangleDifferences(a, ...rd);
        if (cl) { P.EPDFAnnot_SetIntent(a, 'FreeTextCallout'); const f = lib.floats(cl); P.EPDFAnnot_SetCalloutLine(a, f, cl.length / 2); lib.free(f); }
        P.FPDFPage_CloseAnnot(a);
      };
      make([300, 120, 540, 170], { Contents: 'Acrobat box', DA: '/Helv 12 Tf 0 g', DS: 'font: bold Arial,sans-serif 16.0pt; text-align:left; color:#1F4E9A' }, [216, 242, 255], 1, [2, 2, 2, 2]);
      make([120, 200, 330, 260], { Contents: 'Callout', DA: '/TiRo 14 Tf 0.8 0 0 rg' }, [255, 255, 153], 2, [0, 0, 0, 0], [130, 190, 180, 230, 200, 230]);
      // mixed formatting (/RC) and centred (/Q 1)
      make([320, 560, 560, 620], { Contents: 'Please check this\rFriday', DA: '/Helv 12 Tf 0 g', DS: 'font: Helvetica,sans-serif 12.0pt; text-align:center; color:#000000', RC: '<?xml version="1.0"?><body xmlns="http://www.w3.org/1999/xhtml" style="font-size:12.0pt;text-align:center">\n<p dir="ltr">Please <span style="font-weight:bold;color:#E52237">check this</span></p>\n<p dir="ltr"><span style="font-style:italic">Friday</span></p>\n</body>' }, [255, 255, 217], 1);
      const last = P.FPDFPage_GetAnnot(page, P.FPDFPage_GetAnnotCount(page) - 1); P.EPDFAnnot_SetNumberValue(last, 'Q', 1); P.FPDFPage_CloseAnnot(last);
    }));
  });
  const boxes = () => E(() => { const { app } = window.__margin; return app.doc.annots(2).filter((a) => a.subtype === 3).map((a) => { const f = app.doc.readFreeText(2, a.index); return [f.text.replace(/\r|\n/g, '/'), f.style.fontKey, f.style.size, f.style.color.join(' '), f.style.fill?.join(' '), f.style.border?.join(' '), f.style.borderWidth, !!f.style.bold, f.style.align || 'left', f.tip ? Math.round(f.tip.x) + ' ' + Math.round(f.tip.y) : '-', Math.round(f.box.l), JSON.stringify(f.paras || null)].join(','); }); });
  log('foreign text boxes read', await boxes());
  log('foreign text boxes in the ribbon', await E(async () => { const { app, arrange, viewer } = window.__margin; const i = app.doc.annots(2).find((a) => a.subtype === 3).index; arrange.selectKey(viewer.views[2], 'a' + i); await new Promise((r) => setTimeout(r, 300)); return [arrange.allItems(viewer.views[2]).filter((it) => it.ft).map((it) => it.label).join('+'), ...['Font', 'Fill', 'Border'].map((l) => !!document.querySelector(`#ribbon [aria-label="${l}"]`))].join(); }));
  for (const k of [0, 1, 2]) {
    await E(async (k) => { const { app, ix, viewer } = window.__margin; await ix.textbox.edit(viewer.views[2], app.doc.annots(2).filter((a) => a.subtype === 3)[k].index); }, k); await pg.waitForTimeout(400);
    await pg.keyboard.press('End'); await pg.keyboard.type(' edited');
    await E(async () => { await window.__margin.ix.textbox.open.done(true); }); await pg.waitForTimeout(800);
  }
  log('foreign text boxes after editing', await boxes());
  // bold words in a new box (Ctrl+B), and an opening bracket never ends a wrapped line
  await E(async () => { const { ix, viewer } = window.__margin; await ix.textbox.edit(viewer.views[2], null, { box: { l: 100, r: 240, t: 400, b: 370 }, text: '', style: ix.textbox.style() }); }); await pg.waitForTimeout(300);
  await pg.keyboard.type('plain '); await pg.keyboard.press('Control+b'); await pg.keyboard.type('bold'); await pg.keyboard.press('Control+b'); await pg.keyboard.type(' words');
  await E(async () => { await window.__margin.ix.textbox.open.done(true); }); await pg.waitForTimeout(800);
  log('text box with bold words', await E(() => { const { app } = window.__margin; const a = app.doc.annots(2).filter((a) => a.subtype === 3).pop(); return JSON.stringify(app.doc.readFreeText(2, a.index).paras); }));
  // the ribbon while a text box is edited: Bold on the selected word, a new size for the whole box; the editor stays open
  await E(async () => { const { app, ix, viewer } = window.__margin; await ix.textbox.edit(viewer.views[2], app.doc.annots(2).filter((a) => a.subtype === 3).pop().index); }); await pg.waitForTimeout(400);
  for (let i = 0; i < 5; i++) await pg.keyboard.press('Shift+ArrowLeft');
  await pg.locator('#ribbon [data-flag="u"]').click(); await pg.waitForTimeout(200);
  const pressed = await E(() => document.querySelector('#ribbon [data-flag="u"]').getAttribute('aria-pressed'));
  await pg.locator('#ribbon input[aria-label="Font size in points"]').fill('15'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
  await pg.locator('#ribbon [aria-label="Text color"] button').nth(2).click(); await pg.waitForTimeout(300);
  const stillOpen = await E(() => !!window.__margin.ix.textbox.open);
  await E(async () => { await window.__margin.ix.textbox.open.done(true); }); await pg.waitForTimeout(800);
  log('text box formatted from the ribbon while editing', await E(([pressed, stillOpen]) => { const { app } = window.__margin; const a = app.doc.annots(2).filter((a) => a.subtype === 3).pop(), f = app.doc.readFreeText(2, a.index); return [pressed, stillOpen, f.style.size, f.style.color.join(' '), JSON.stringify(f.paras)].join(); }, [pressed, stillOpen]));
  // the ribbon on a selected (not edited) box: Italic on all of it; its background is stored as /C for other apps
  await E(() => { const { app, arrange, viewer } = window.__margin; app.setTool('select'); arrange.selectKey(viewer.views[2], 'a' + app.doc.annots(2).filter((a) => a.subtype === 3).pop().index); }); await pg.waitForTimeout(300);
  await pg.locator('#ribbon [data-flag="i"]').click(); await pg.waitForTimeout(800);
  log('text box made italic when selected', await E(() => { const { app } = window.__margin; const a = app.doc.annots(2).filter((a) => a.subtype === 3).pop(); const d = app.doc, P = d.P, lib = d.lib; const c = d.withPage(2, (page) => { const h = P.FPDFPage_GetAnnot(page, a.index); const buf = lib.alloc(16); const r = P.EPDFAnnot_GetColor(h, 0, buf, buf + 4, buf + 8) ? lib.readU32(buf, 3).join(' ') : 'none'; lib.free(buf); P.FPDFPage_CloseAnnot(h); return r; }); return [JSON.stringify(d.readFreeText(2, a.index).paras), 'C ' + c, 'listed ' + a.color.slice(0, 3).join(' ')].join(); }));
  log('wrapped lines (no line ends in an opening bracket)', await E(async () => { const { layoutRich } = window.__margin; const lines = await layoutRich({ v: 1, paras: [[{ t: 'The meeting moved to Friday (end of day) as agreed.' }]], font: 'roboto', size: 12, color: '000000', align: 'left', lh: 1.3, bm: [1, 0, 0, 1, 0, 0], width: 140 }); return lines.map((l) => l.segs.map((s) => s.text).join('')).join(' | '); }));
  await c.close();
}

// AR. paragraphs from a word processor (tests/fixtures/paragraphs.pdf): which lines the Text tool takes as one
{
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pg = await c.newPage();
  pg.on('pageerror', (e) => errors.push('paragraphs: ' + e.message));
  await pg.goto(url); await pg.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await pg.waitForTimeout(500);
  const fs = createRequire(import.meta.url)('fs');
  await pg.evaluate((bytes) => window.__margin.app.open(new Uint8Array(bytes), 'paragraphs.pdf'), [...fs.readFileSync(new URL('./fixtures/paragraphs.pdf', import.meta.url))]); await pg.waitForTimeout(1200);
  log('paragraphs found', await pg.evaluate(() => {
    const { app, arrange, viewer } = window.__margin; app.setTool('edittext');
    const objs = app.doc.textObjects(0);
    return arrange.allItems(viewer.views[0]).filter((it) => it.kind === 'line').sort((a, b) => b.bounds.t - a.bounds.t || a.bounds.l - b.bounds.l).map((it) => { const mine = objs.filter((o) => it.objs.includes(o.index)); return mine[0].text.trim().slice(0, 14) + ':' + new Set(mine.map((o) => Math.round(o.matrix[5]))).size; });
  }));
  await c.close();
}

// AS. docs/capabilities.md table 1: every thing on a page × what you can do with it (desktop)
{
  const fs = createRequire(import.meta.url)('fs');
  const md = fs.readFileSync(new URL('../docs/capabilities.md', import.meta.url), 'utf8');
  const table = (n) => { const part = md.split(/^## /m).find((p) => p.startsWith(n + '.')); const rows = part.split('\n').filter((l) => /^\| /.test(l)).map((l) => l.slice(1, -1).split('|').map((c) => c.trim())); return { head: rows[0], rows: rows.slice(2) }; };
  const { head, rows } = table('1');
  const col = (row, name) => row[head.indexOf(name)];
  const works = (cell) => cell.startsWith('✓');
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }); const P = await c.newPage();
  P.on('pageerror', (e) => errors.push('capabilities: ' + e.message));
  await P.goto(url); await P.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await P.waitForTimeout(500);
  const E = (f, a) => P.evaluate(f, a), w = (ms) => new Promise((r) => setTimeout(r, ms));
  // the paragraphs fixture (PDF text; page 2: drawing in the content and a graphic) plus a page of everything Margin makes
  await E((bytes) => window.__margin.app.open(new Uint8Array(bytes), 'objects.pdf'), [...fs.readFileSync(new URL('./fixtures/paragraphs.pdf', import.meta.url))]); await w(1200);
  await E(async () => {
    const { app, writeRichText } = window.__margin, d = app.doc, me = 'Me', px = new Uint8ClampedArray(64).fill(120);
    await app.mutate('blank', { pages: 'all', structure: true }, () => d.insertBlank(2, 612, 792));
    await app.mutate('objects', { pages: [2] }, async () => {
      await writeRichText(d, 2, { v: 1, paras: [[{ t: 'A Margin paragraph that wraps across more than one line of text here.' }]], font: 'sarabun', size: 12, color: '000000', align: 'left', lh: 1.4, bm: [1, 0, 0, 1, 60, 740], width: 200 });
      d.addNote(2, { x: 400, y: 740 }, 'note', [246, 214, 74, 255], me);
      d.addMarkup(2, 9, [{ l: 300, r: 400, b: 676, t: 692 }], [246, 214, 74, 255], me);
      d.addMarkup(2, 10, [{ l: 420, r: 520, b: 676, t: 692 }], [214, 69, 52, 255], me);
      d.addMarkup(2, 12, [{ l: 300, r: 400, b: 640, t: 656 }], [214, 69, 52, 255], me);
      d.addRedactMark(2, [{ l: 300, r: 380, b: 560, t: 590 }], me);
      d.addShape(2, 5, { l: 60, r: 160, b: 560, t: 620 }, [37, 99, 235, 255], 2, me);
      d.addShape(2, 6, { l: 180, r: 280, b: 560, t: 620 }, [37, 99, 235, 255], 2, me);
      d.addLine(2, { x: 60, y: 500 }, { x: 200, y: 530 }, [214, 69, 52, 255], 2, ['None', 'OpenArrow'], me);
      d.addInk(2, [[{ x: 240, y: 500 }, { x: 270, y: 530 }, { x: 300, y: 500 }, { x: 330, y: 530 }]], [22, 140, 82, 255], 2, me);
      d.addImageStamp(2, { l: 400, r: 520, b: 490, t: 530 }, px, 4, 4, me, 'Signature');
      d.addImage(2, [80, 0, 0, 60, 60, 380], { rgba: px, w: 4, h: 4 });
      d.addLink(2, { l: 400, r: 520, b: 400, t: 420 }, { uri: 'https://example.com/' });
    });
    // a form field on its own (fields are listed by their annotation index)
    await app.mutate('field', { pages: [2] }, () => d.createField(2, 'text', { l: 200, r: 360, b: 400, t: 422 }, 'field1'));
  });
  for (const [box, tip, text] of [[{ l: 60, r: 220, t: 330, b: 300 }, null, 'Text box'], [{ l: 300, r: 460, t: 330, b: 300 }, { x: 280, y: 260 }, 'Callout']]) {
    await E(async ([box, tip]) => { const { ix, viewer } = window.__margin; await ix.textbox.edit(viewer.views[2], null, { box, ...(tip ? { tip } : {}), text: '', style: ix.textbox.style() }); }, [box, tip]);
    await w(200); await P.keyboard.type(text); await E(async () => { await window.__margin.ix.textbox.open.done(true); }); await w(600);
  }
  const at = (page, x, y) => E(([i, x, y]) => { const pv = window.__margin.viewer.views[i], [px, py] = pv.tf.apply(x, y), o = pv.ov.getBoundingClientRect(); return { x: o.x + px, y: o.y + py }; }, [page, x, y]);
  const scrollTo = async (page, y) => { await E(([p, y]) => { const { viewer } = window.__margin, pv = viewer.views[p], [, py] = pv.tf.apply(0, y), o = pv.ov.getBoundingClientRect(), v = viewer.el.getBoundingClientRect(); viewer.el.scrollTop += o.y + py - (v.y + v.height * 0.45); }, [page, y]); await w(350); };
  await E(() => window.__margin.app.setTool('stamp')); await scrollTo(2, 180); { const p = await at(2, 120, 180); await P.mouse.click(p.x, p.y); await w(800); }
  await E(() => window.__margin.app.setTool('select')); await w(300);
  const saved = await E(() => Array.from(window.__margin.app.doc.save()));
  const keys = await E(() => {
    const { app, arrange, viewer } = window.__margin, items = (p) => arrange.allItems(viewer.views[p]), objs = app.doc.textObjects(0);
    const byText = (q) => items(0).find((it) => it.kind === 'line' && objs.some((o) => it.objs.includes(o.index) && o.text.includes(q)))?.key;
    const lab = (p, l) => items(p).find((it) => it.label === l)?.key;
    return { 'PDF line': [0, byText('amon@example.com')], 'PDF paragraph': [0, byText('Margin edits PDFs')], 'Margin paragraph': [2, items(2).find((it) => it.kind === 'block')?.key], 'Text box': [2, lab(2, 'Text box')], Callout: [2, lab(2, 'Callout')], Note: [2, lab(2, 'Note')], Highlight: [2, lab(2, 'Highlight')], Underline: [2, lab(2, 'Underline')], Strikeout: [2, lab(2, 'Strikeout')], 'Redaction mark': [2, lab(2, 'Redaction mark')], Rectangle: [2, lab(2, 'Rectangle')], Ellipse: [2, lab(2, 'Ellipse')], 'Line / arrow': [2, lab(2, 'Line')], 'Drawing (ink)': [2, lab(2, 'Drawing')], Stamp: [2, lab(2, 'Stamp')], Signature: [2, lab(2, 'Signature')], Image: [2, lab(2, 'Image')], 'Graphic from the PDF': [1, lab(1, 'Graphic')], 'Drawing from the PDF (lines, shapes)': [1, lab(1, 'Drawing from the PDF')], 'Form field': [2, lab(2, 'Form field')], Link: [2, lab(2, 'Link')] };
  });
  const TOOLS = { Text: 'edittext', Select: 'select', 'Form field': 'form', Link: 'link' };
  const reopen = async () => { await E((b) => window.__margin.app.open(new Uint8Array(b), 'objects.pdf'), saved); await w(900); };
  const item = (page, key) => E(([p, k]) => window.__margin.arrange.allItems(window.__margin.viewer.views[p]).find((i) => i.key === k)?.bounds || null, [page, key]);
  const sig = (page, label, kind) => E(([p, l, k]) => window.__margin.arrange.allItems(window.__margin.viewer.views[p]).filter((i) => i.label === l && i.kind === k).map((i) => [i.bounds.l, i.bounds.b, i.bounds.r, i.bounds.t].map((v) => Math.round(v)).join(',')).sort().join(' '), [page, label, kind]);
  const count = () => E(() => window.__margin.viewer.views.reduce((n, v) => n + window.__margin.arrange.allItems(v).length, 0));
  // the middle of a thing, or for a drawing from the PDF a point on its ink (it is picked only there)
  const center = async (page, key) => {
    const r = await item(page, key), ink = await E(([p, k]) => window.__margin.arrange.allItems(window.__margin.viewer.views[p]).find((i) => i.key === k)?.inkAt || null, [page, key]);
    const [x, y] = ink ? [ink.x, ink.y] : [(r.l + r.r) / 2, (r.b + r.t) / 2];
    await scrollTo(page, y); return at(page, x, y);
  };
  const state = () => E(() => { const { ix, arrange } = window.__margin; return ix.editor ? 'edits it' : ix.textbox?.open ? 'text box editor' : document.querySelector('.modal') ? 'opens its settings' : arrange.sel ? 'selects' : '—'; });
  const quiet = async () => {
    for (let i = 0; i < 3 && (await E(() => !!document.querySelector('.modal, .ctxmenu'))); i++) { await P.keyboard.press('Escape'); await w(250); }
    await E(() => { const { ix } = window.__margin; if (ix.editor) ix.cancelEditor(); ix.textbox?.open?.done(false); document.activeElement?.blur?.(); }); await w(150);
  };
  const undoTo = async (n) => { await E(async (n) => { const { app } = window.__margin; while (app.undoStack.length > n) app.undo(); }, n); await w(500); };
  // the words of the Restyle column and the ribbon controls (by label) they stand for
  const RESTYLE = { colour: /colou?r$/i, outline: /^Outline/, fill: /^Fill/, width: /width$/i, dash: /^Dashed/, arrowheads: /^Arrowheads$/, opacity: /^Opacity$/, font: /^Font$/, size: /^Font size/, bold: /^Bold$/, italic: /^Italic$/, alignment: /^Alignment$/, border: /^Border$/, stamp: /^Stamp$/, rotate: /^Rotate/, flip: /^Flip/, crop: /^Crop$/, replace: /^Replace$/, align: /^Align/, order: /^Bring to front/ };
  const out = [];
  for (const row of rows) {
    const name = row[0], tool = TOOLS[col(row, 'Tool')], seen = {};
    const [page, key] = keys[name] || [];
    if (!key) { out.push(name + ': no such thing on the test page'); continue; }
    await reopen(); await E((t) => window.__margin.app.setTool(t), tool); await w(300);
    const meta = await E(([p, k]) => { const it = window.__margin.arrange.allItems(window.__margin.viewer.views[p]).find((i) => i.key === k); return [it.label, it.kind]; }, [page, key]);
    const base = await E(() => window.__margin.app.undoStack.length), text = tool === 'edittext';
    const select = async () => { await quiet(); await E(([p, k, t]) => { const { app, arrange, viewer } = window.__margin; app.setTool(t); arrange.selectKey(viewer.views[p], k); }, [page, key, tool]); await w(250); };
    // click
    let p = await center(page, key); await P.mouse.click(p.x, p.y); await w(600); seen.Click = await state();
    // text: Esc leaves it selected instead
    if (col(row, 'Click').includes('Esc selects it')) { await P.keyboard.press('Escape'); await w(400); if ((await E(() => window.__margin.arrange.sel?.key)) !== key) seen.Click += ', Esc: ' + (await E(() => window.__margin.arrange.sel?.key || 'nothing')) + ' selected'; }
    await quiet(); await E((t) => window.__margin.app.setTool(t), tool); await w(200);
    // drag
    const g0 = await sig(page, ...meta); p = await center(page, key);
    await P.mouse.move(p.x, p.y); await P.mouse.down(); await P.mouse.move(p.x + 40, p.y + 30, { steps: 8 }); await P.mouse.up(); await w(900);
    seen.Drag = (await sig(page, ...meta)) !== g0; await quiet(); await undoTo(base);
    // resize: the frame's handle, or for text the editor's width handle
    if (text) {
      await E((t) => window.__margin.app.setTool(t), tool); p = await center(page, key); await P.mouse.click(p.x, p.y); await w(500);
      const h = await E(() => { const e = document.querySelector('.live .edwidth'); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
      const w0 = await E(() => window.__margin.ix.editor?.el.offsetWidth || 0);
      if (h) { await P.mouse.move(h.x, h.y); await P.mouse.down(); await P.mouse.move(h.x - 60, h.y, { steps: 6 }); await P.mouse.up(); await w(300); }
      seen.Resize = !!h && (await E(() => window.__margin.ix.editor?.el.offsetWidth || 0)) < w0 - 20; await quiet();
    } else {
      await select(); const s0 = await item(page, key);
      const h = await E(() => { const e = document.querySelector('.oframe .ohandle.e') || document.querySelector('.oframe .ohandle.se') || document.querySelector('.oframe .ohandle.pt'); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
      if (h) { await P.mouse.move(h.x, h.y); await P.mouse.down(); await P.mouse.move(h.x + 40, h.y + 20, { steps: 8 }); await P.mouse.up(); await w(800); }
      const s1 = await item(page, key); seen.Resize = !!h && !!s1 && (Math.abs((s1.r - s1.l) - (s0.r - s0.l)) > 2 || Math.abs((s1.t - s1.b) - (s0.t - s0.b)) > 2); await quiet(); await undoTo(base);
    }
    // restyle (Select): the ribbon's controls while it is selected
    if (tool === 'select') {
      await select();
      const labels = await E(() => [...document.querySelectorAll('.ribbon [aria-label], .ribbon [title], .ribbon .rlabel, .ribbon .btn')].map((e) => e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent.trim()));
      const cell = col(row, 'Restyle'), has = (word) => !!RESTYLE[word] && labels.some((l) => RESTYLE[word].test(l));
      const words = works(cell) ? cell.slice(1).replace(/\(.*?\)/g, '').split(',').map((x) => x.trim()).filter(Boolean) : [];
      seen.Restyle = works(cell) ? words.filter((word) => !has(word)).map((word) => 'no ' + word) : ['colour', 'width', 'opacity', 'stamp'].filter(has).map((word) => 'has ' + word);
      await quiet();
    }
    // keyboard: arrow, Delete, Copy (then Paste), Duplicate
    for (const [h, keysPressed] of [['Arrow keys', ['ArrowRight']], ['Duplicate', ['Control+d']], ['Copy', ['Control+c', 'Control+v']], ['Delete key', ['Delete']]]) {
      await select(); const g = await sig(page, ...meta), n0 = await count();
      let copied = true;
      for (const k of keysPressed) {
        await E(() => { const t = document.querySelector('#toast'); if (t) t.hidden = true; });
        await P.keyboard.press(k); await w(900);
        // Copy: its message says it copied (a paste alone could bring back something copied before)
        if (k === 'Control+c') copied = await E(() => /copied\. Paste/.test(document.querySelector('#toast:not([hidden])')?.textContent || ''));
      }
      await w(600);
      seen[h] = h === 'Arrow keys' ? (await sig(page, ...meta)) !== g : h === 'Delete key' ? (await count()) < n0 : h === 'Copy' ? copied && (await count()) > n0 : (await count()) > n0;
      await quiet(); await undoTo(base);
    }
    // right-click with its own tool
    await E((t) => window.__margin.app.setTool(t), tool); await w(200); p = await center(page, key); await P.mouse.click(p.x, p.y, { button: 'right' }); await w(400);
    seen['Right-click'] = await E(() => !!document.querySelector('.ctxmenu')); await P.keyboard.press('Escape'); await quiet();
    const wrong = [];
    if (!col(row, 'Click').startsWith(seen.Click) && !(col(row, 'Click') === '—' && seen.Click === '—')) wrong.push('Click: ' + seen.Click);
    for (const h of ['Drag', 'Resize', 'Arrow keys', 'Delete key', 'Copy', 'Duplicate']) if (seen[h] !== works(col(row, h))) wrong.push(h + ': ' + (seen[h] ? 'works' : 'doesn\'t'));
    if (seen.Restyle?.length) wrong.push('Restyle: ' + seen.Restyle.join(', '));
    if (seen['Right-click'] !== !col(row, 'Right-click').includes('none')) wrong.push('Right-click: ' + (seen['Right-click'] ? 'a menu' : 'none'));
    out.push(name + ': ' + (wrong.length ? wrong.join('; ') : 'ok'));
  }
  // a drawing from the PDF is picked on its ink only: inside the stroked rectangle (fixture page 2) is empty space
  {
    await reopen(); await E(() => window.__margin.app.setTool('select')); await scrollTo(1, 655);
    const hits = await E(() => { const { arrange, viewer } = window.__margin, pv = viewer.views[1], n = (x, y) => { const [px, py] = pv.tf.apply(x, y); return arrange.stackAt(pv, px, py).length; }; return [n(153, 655), n(77, 655)]; });
    out.push('drawing on its ink only: ' + (hits[0] === 0 && hits[1] === 1 ? 'ok' : `inside ${hits[0]}, on the edge ${hits[1]}`));
  }
  // Match width with several selected: a text box takes the rectangle's width
  {
    await reopen(); await E(() => window.__margin.app.setTool('select')); await scrollTo(2, 400);
    const [box, rect] = [keys['Text box'][1], keys.Rectangle[1]];
    await E(([a, b]) => { const { arrange, viewer } = window.__margin; arrange.invalidate(); arrange.sel = { page: 2, key: a }; arrange.extra = [b]; arrange.refresh(); arrange.matchSize('w'); }, [rect, box]); await w(1500);
    const [wr, wb] = await E(([a, b]) => { const { arrange, viewer } = window.__margin; arrange.invalidate(); const it = arrange.allItems(viewer.views[2]); const wd = (k) => { const r = it.find((i) => i.key === k).bounds; return Math.round(r.r - r.l); }; return [wd(a), wd(b)]; }, [rect, box]);
    out.push('match width: ' + (Math.abs(wr - wb) <= 1 ? 'ok' : `text box ${wb} pt, rectangle ${wr} pt`));
  }
  for (const line of out) log('capability ' + line.split(': ')[0], line.split(': ').slice(1).join(': '));
  await c.close();
}

// AT. docs/capabilities.md table 2: every feature can be found where the table says, on a desktop and on a phone
{
  const fs = createRequire(import.meta.url)('fs');
  const md = fs.readFileSync(new URL('../docs/capabilities.md', import.meta.url), 'utf8');
  const part = md.split(/^## /m).find((p) => p.startsWith('2.')), rows = part.split('\n').filter((l) => /^\| /.test(l)).map((l) => l.slice(1, -1).split('|').map((c) => c.trim())).slice(2);
  const { devices } = createRequire(import.meta.url)('playwright');
  for (const [phone, column] of [[false, 1], [true, 2]]) {
    const c = await b.newContext(phone ? { ...devices['Pixel 7'] } : { viewport: { width: 1280, height: 900 } }); const P = await c.newPage();
    P.on('pageerror', (e) => errors.push('features: ' + e.message));
    await P.goto(url); await P.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await P.waitForTimeout(600);
    const E = (f, a) => P.evaluate(f, a);
    // visible controls by name (aria-label, title or text; "Hide x" and "Show x" are the same button)
    const shown = (names) => E((names) => {
      const label = (e) => (e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent).trim().replace(/\s+/g, ' ');
      const all = [...document.querySelectorAll('button, [role=menuitem], [role=tab], a[href], input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth && getComputedStyle(e).visibility !== 'hidden'; }).map(label);
      const norm = (s) => s.replace(/^(Hide|Show) /, '');
      return names.map((n) => all.some((l) => norm(l).startsWith(norm(n))));
    }, names);
    const results = [];
    for (const row of rows) {
      const cell = row[column], [where, rest] = cell.includes(':') ? [cell.slice(0, cell.indexOf(':')), cell.slice(cell.indexOf(':') + 1).trim()] : [cell, ''];
      let ok;
      if (cell.startsWith('✗')) {
        // missing: the other column's controls are not offered here
        const other = row[3 - column], names = other.includes(':') ? other.slice(other.indexOf(':') + 1).split(',').map((s) => s.replace(/\(.*?\)/g, '').trim()) : [];
        ok = names.length ? !(await shown(names)).some(Boolean) : true;
      } else if (['File', 'Document', 'Pages', 'Tools'].includes(where)) {
        // a menu in the top bar
        await E((m) => document.querySelector(`.menubtn[data-menu=${m}]`).click(), where); await P.waitForTimeout(300);
        ok = (await shown([rest.replace(/…$/, '')])).every(Boolean);
        await P.keyboard.press('Escape'); await P.waitForTimeout(150);
      } else if (where === 'bar' || where === 'status') {
        const searching = /once a search has matches/.test(rest);
        if (searching) { await E(() => document.querySelector('#btn-find')?.click()); await P.fill('#search-input', 'Margin'); await P.press('#search-input', 'Enter'); await P.waitForTimeout(400); }
        ok = rest === 'search box' ? await E(() => { const i = document.querySelector('.search input, .search'); return !!i && i.getBoundingClientRect().width > 0; }) : (await shown(rest.split(',').map((s) => s.replace(/\(.*?\)/g, '').trim()))).every(Boolean);
        if (searching && phone) { await E(() => document.querySelector('#search-close').click()); await P.waitForTimeout(200); }
      } else if (where === 'more') {
        await E(() => document.querySelector('#btn-more').click()); await P.waitForTimeout(300);
        ok = (await shown([rest.replace(/…$/, '')])).every(Boolean);
        await P.keyboard.press('Escape'); await P.waitForTimeout(150);
      } else if (where === 'pages') {
        const was = await E(() => document.querySelector('#btn-pages')?.getAttribute('aria-pressed'));
        if (phone && was !== 'true') { await E(() => document.querySelector('#btn-pages').click()); await P.waitForTimeout(500); }
        ok = rest === 'drag a thumbnail' ? await E(() => document.querySelectorAll('#thumbs .thumb').length > 0) : (await shown(rest.split(',').map((s) => s.trim()))).every(Boolean);
        if (phone && was !== 'true') { await E(() => document.querySelector('#btn-pages').click()); await P.waitForTimeout(400); }
      } else if (where === 'rail' && rest === 'All tools') {
        // the sheet of every tool
        await E(() => document.querySelector('.rail-all').click()); await P.waitForTimeout(300);
        ok = await E(() => new Set([...document.querySelectorAll('.ctxmenu [data-tool]')].map((t) => t.dataset.tool)).size === 18);
        await P.keyboard.press('Escape'); await P.waitForTimeout(150);
      } else if (where === 'rail' && rest) ok = (await shown(rest.split(',').map((s) => s.trim()))).every(Boolean);
      else if (where === 'rail') {
        // 14 buttons; Mark up and Shapes switch between their tools in the tool options: 18 tools in all
        ok = await E(async () => {
          const { app } = window.__margin, buttons = [...document.querySelectorAll('#rail .tool')].filter((t) => t.getBoundingClientRect().width > 0), tools = new Set();
          for (const button of buttons) { tools.add(button.dataset.tool); if (!button.dataset.group) continue; button.click(); await new Promise((r) => setTimeout(r, 30)); for (const seg of document.querySelectorAll('#ribbon .seg-btn')) tools.add(seg.dataset.tool); }
          app.setTool('select');
          return buttons.length === 14 && tools.size === 18;
        });
      }
      else ok = ['pinch', 'automatic'].includes(cell);
      results.push(row[0] + (ok ? '' : ' ✗'));
    }
    log('features ' + (phone ? 'phone' : 'desktop'), results.filter((r) => r.endsWith(' ✗')).length ? results.filter((r) => r.endsWith(' ✗')) : 'all ' + results.length + ' where the table says');
    await c.close();
  }
}

// AP. what a press does: every row of docs/gestures.md, with a mouse on a desktop and a finger on a phone
{
  const fs = createRequire(import.meta.url)('fs');
  const ids = fs.readFileSync(new URL('../docs/gestures.md', import.meta.url), 'utf8').split('\n').map((l) => /^\| ([A-Z]-[A-Z]\d+) \|.*\| (\S[^|]*?) \| [^|]+ \| [^|]+ \|[^|]+\|$/.exec(l)).filter(Boolean).map((m) => ({ id: m[1], mouse: m[2] === 'mouse' }));
  const w = (ms) => new Promise((r) => setTimeout(r, ms));
  const setup = async (phone) => {
    const c = await b.newContext(phone ? { ...devices['Pixel 7'] } : { viewport: { width: 1280, height: 900 } }); const P = await c.newPage();
    P.on('pageerror', (e) => errors.push('gestures: ' + e.message));
    await P.goto(url); await P.waitForSelector('#boot', { state: 'detached', timeout: 90000 }); await w(500);
    const E = (f, a) => P.evaluate(f, a);
    const base = await E(() => window.__margin.app.undoStack.length);
    const panels = () => E(() => ['#btn-pages', '#btn-comments'].map((b) => document.querySelector(b).getAttribute('aria-pressed')).join()), panels0 = await panels();
    // points on a page (PDF coordinates) on screen, the first one scrolled to 40% of the viewer's height
    const pts = async (page, list) => {
      await E(([i, x, y]) => { const { viewer } = window.__margin; const pv = viewer.views[i], [, py] = pv.tf.apply(x, y), o = pv.ov.getBoundingClientRect(), v = viewer.el.getBoundingClientRect(); viewer.el.scrollTop += o.y + py - (v.y + v.height * 0.4); }, [page, ...list[0]]);
      await w(400);
      return E(([i, list]) => { const pv = window.__margin.viewer.views[i], o = pv.ov.getBoundingClientRect(); return list.map(([x, y]) => { const [px, py] = pv.tf.apply(x, y); return { x: o.x + px, y: o.y + py }; }); }, [page, list]);
    };
    const pt = async (page, x, y) => (await pts(page, [[x, y]]))[0];
    const textPt = async (q, f = 0.5) => { const { page, r } = await E((q) => { const hit = window.__margin.app.doc.search(q)[0]; return { page: hit.page, r: hit.rects[0] }; }, q); return pt(page, r.l + (r.r - r.l) * f, (r.b + r.t) / 2); };
    const annotPt = async (page, index) => { const r = await E(([p, i]) => window.__margin.app.doc.annots(p).find((a) => a.index === i).rect, [page, index]); return pt(page, (r.l + r.r) / 2, (r.b + r.t) / 2); };
    const fieldPt = async (name) => { const r = await E((n) => { const { viewer } = window.__margin; return viewer.fieldsOf(viewer.views[1]).find((f) => f.name === n).rect; }, name); return pt(1, (r.l + r.r) / 2, (r.b + r.t) / 2); };
    const fieldL = (name) => E((n) => { const { viewer } = window.__margin; viewer.views[1].fields = null; return Math.round(viewer.fieldsOf(viewer.views[1]).find((f) => f.name === n).rect.l); }, name);
    const tool = (t) => E((t) => window.__margin.app.setTool(t), t).then(() => w(300));
    const top = () => E(() => window.__margin.viewer.el.scrollTop);
    const sel = () => E(() => window.__margin.arrange.sel?.key || null);
    const has = (q) => E((q) => !!document.querySelector(q), q);
    const reset = async () => {
      for (let i = 0; i < 2; i++) { await P.keyboard.press('Escape'); await w(120); }
      // panels back as they were (placing a note opens the comments)
      await E((was) => ['#btn-pages', '#btn-comments'].forEach((b, i) => { const el = document.querySelector(b); if (el.getAttribute('aria-pressed') !== was.split(',')[i]) el.click(); }), panels0);
      await E(async (base) => {
        const { app, ix, arrange, viewer } = window.__margin;
        if (ix.editor) ix.cancelEditor();
        if (ix.textbox?.open) await ix.textbox.open.done(false);
        app.setTool('select'); arrange.clear(); ix.texts.clear(); ix.doubles.forget();
        while (app.undoStack.length > base) app.undo();
        document.activeElement?.blur?.();
        viewer.el.scrollTop = 0;
      }, base);
      await w(500);
    };
    return { c, P, E, pts, pt, textPt, annotPt, fieldPt, fieldL, tool, top, sel, has, reset };
  };
  const results = {};
  // ---- mouse on a desktop
  {
    const S = await setup(false), { P, E, pts, pt, textPt, annotPt, fieldPt, fieldL, tool, sel, has } = S;
    const click = async (p) => { await P.mouse.click(p.x, p.y); await w(500); };
    const dbl = async (p) => { await P.mouse.dblclick(p.x, p.y); await w(600); };
    const drag = async (p, dx, dy) => { await P.mouse.move(p.x, p.y); await P.mouse.down(); await P.mouse.move(p.x + dx, p.y + dy, { steps: 8 }); await P.mouse.up(); await w(700); };
    const noteL = () => E(() => Math.round(window.__margin.app.doc.annots(0).find((a) => a.index === 1).rect.l));
    const checks = {
      'S-M1': async () => { await click(await annotPt(0, 1)); return (await sel()) === 'a1' && (await has('.oframe')) || 'selected ' + await sel(); },
      'S-M2': async () => { const l = await noteL(); await drag(await annotPt(0, 1), 40, 20); return (await noteL()) - l > 10 || 'moved ' + ((await noteL()) - l); },
      'S-M3': async () => {
        const [a, z] = await pts(2, [[120, 300], [320, 250]]);
        await P.keyboard.press('b'); await drag(a, z.x - a.x, z.y - a.y); await P.keyboard.type('Box'); await click(await pt(2, 400, 150));
        await dbl(await pt(2, 200, 280)); return (await has('.live .ftedit')) || 'no text box editor';
      },
      'S-M4': async () => { const p = await textPt('Choose Text (T)', 0.02), q = await textPt('Choose Text (T)', 0.97); await drag(p, q.x - p.x, 0); const t = await E(() => window.__margin.ix.texts.sel?.text || ''); return /^Choose Text/.test(t) || 'selected ' + JSON.stringify(t); },
      'S-M5': async () => { await dbl(await textPt('Draw and shapes')); return (await E(() => window.__margin.app.tool)) === 'edittext' && (await has('.live .editor')) || 'no editor'; },
      'S-M6': async () => {
        await E(async () => { const { app } = window.__margin; await app.mutate('imgs', { pages: [2] }, () => { for (const x of [120, 220]) app.doc.addImage(2, [40, 0, 0, 30, x, 230], { rgba: new Uint8ClampedArray(16).fill(90), w: 2, h: 2 }); }); });
        const [a, z] = await pts(2, [[100, 300], [300, 210]]); await drag(a, z.x - a.x, z.y - a.y);
        return (await E(() => window.__margin.arrange.selected().length)) === 2 || 'selected ' + await E(() => window.__margin.arrange.selected().length);
      },
      'S-M7': async () => { await click(await annotPt(0, 1)); await click(await pt(0, 515, 325)); return (await sel()) === null || 'still ' + await sel(); },
      'T-M1': async () => { await tool('edittext'); await click(await textPt('Pages ', 0.3)); return /^(object|para)$/.test(await E(() => window.__margin.ix.editor?.kind)) && (await has('.live .editor')) || 'editor ' + await E(() => window.__margin.ix.editor?.kind); },
      'T-M2': async () => { await tool('edittext'); const l = await E(() => window.__margin.app.doc.search('Russian')[0].rects[0].l); await drag(await textPt('Russian', 0.3), 60, 30); const d = await E((l) => window.__margin.app.doc.search('Russian')[0].rects[0].l - l, l); return d > 20 && !(await has('.editor')) || 'moved ' + Math.round(d); },
      'T-M3': async () => { await tool('edittext'); await click(await pt(2, 300, 250)); return (await E(() => window.__margin.ix.editor?.kind)) === 'new' || 'no new text'; },
      'T-M4': async () => { await tool('edittext'); const [a, z] = await pts(2, [[100, 250], [300, 250]]); await drag(a, z.x - a.x, 0); return (await E(() => Math.round(window.__margin.ix.editor?.rd.width || 0))) > 150 || 'width ' + await E(() => window.__margin.ix.editor?.rd.width); },
      'T-M5': async () => { await tool('edittext'); await click(await textPt('Pages ', 0.3)); await P.keyboard.press('End'); await P.keyboard.type('Zq'); await click(await pt(0, 515, 325)); return !(await has('.editor')) && (await E(() => window.__margin.app.doc.search('Zq').length)) > 0 || 'not saved'; },
      'T-M6': async () => {
        const l0 = await E(() => window.__margin.app.doc.search('Highlights, notes')[0].rects[0].l);
        await tool('edittext'); await click(await textPt('Highlights, notes and drawings', 0.1));
        const g = await E(() => { const r = document.querySelector('.live .edwidth').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
        await drag(g, -250, 0); await P.keyboard.press('Control+Enter'); await P.waitForTimeout(1200);
        const r = await E((l0) => { const { app } = window.__margin; const a = app.doc.search('Highlights, notes')[0]?.rects[0], b = app.doc.search('Comments panel')[0]?.rects[0]; return a && b ? [Math.round(a.b - b.b) > 5, Math.abs(a.l - l0) < 2].join() : 'missing'; }, l0);
        return r === 'true,true' || r;
      },
      'T-M7': async () => {
        // a word processor's paragraphs (tests/fixtures/paragraphs.pdf), then the welcome document again
        const welcome = await E(() => Array.from(window.__margin.app.doc.save()));
        await E((bytes) => window.__margin.app.open(new Uint8Array(bytes), 'paragraphs.pdf'), [...fs.readFileSync(new URL('./fixtures/paragraphs.pdf', import.meta.url))]); await P.waitForTimeout(1200);
        await tool('edittext');
        const ys = () => E(() => ['Margin edits PDFs', 'paragraphs arrive as', 'before it can rewrap'].map((q) => Math.round(window.__margin.app.doc.search(q)[0].rects[0].b)));
        const y0 = await ys(), p = await textPt('Margin edits PDFs', 0.3); await drag(p, 0, 60);
        const y1 = await ys(), d = y1.map((y, i) => y0[i] - y);
        await E((bytes) => window.__margin.app.open(new Uint8Array(bytes), 'Welcome to Margin.pdf'), welcome); await P.waitForTimeout(1200);
        return d[0] > 20 && d.every((v) => Math.abs(v - d[0]) < 1) || 'moved ' + d.join(' ');
      },
      'F-M1': async () => { await tool('form'); await click(await fieldPt('email')); return (await has('.modal')) || 'no settings'; },
      'F-M2': async () => { await tool('form'); const l = await fieldL('full_name'); await drag(await fieldPt('full_name'), 50, 20); return (await fieldL('full_name')) - l > 15 && !(await has('.modal')) || 'moved ' + ((await fieldL('full_name')) - l); },
      'F-M3': async () => { await tool('form'); const [a, z] = await pts(2, [[120, 220], [280, 200]]); await drag(a, z.x - a.x, z.y - a.y); return (await has('.modal')) || 'no new field'; },
      'L-M1': async () => { await E(async () => { const { app } = window.__margin; await app.mutate('link', { pages: [2] }, () => app.doc.addLink(2, { l: 100, b: 600, r: 250, t: 630 }, { uri: 'https://example.com/' })); }); await tool('link'); await click(await pt(2, 175, 615)); return (await has('.modal')) || 'no settings'; },
      'D-M1': async () => { await tool('draw'); const n = await E(() => window.__margin.app.doc.annots(2).length); const [a] = await pts(2, [[150, 250]]); await drag(a, 80, 40); return (await E(() => window.__margin.app.doc.annots(2).length)) === n + 1 || 'no stroke'; },
      'P-M1': async () => { await tool('note'); await click(await pt(2, 300, 250)); await w(300); const r = await E(() => { const { app, arrange } = window.__margin; const n = app.doc.annots(2).find((a) => a.subtype === 1); return [!!n, app.tool, arrange.sel?.key === 'a' + n?.index].join(); }); return r === 'true,select,true' || r; },
    };
    for (const { id, mouse } of ids) if (mouse) {
      if (!checks[id]) { results[id] = 'no check'; continue; }
      try { results[id] = await checks[id](); } catch (e) { results[id] = 'threw ' + e.message.split('\n')[0]; }
      await S.reset();
    }
    for (const id of Object.keys(checks)) if (!ids.some((r) => r.id === id)) results[id] = 'not in the table';
    await S.c.close();
  }
  // ---- a finger on a phone
  {
    const S = await setup(true), { c, P, E, pts, pt, textPt, annotPt, fieldPt, fieldL, tool, top, sel, has } = S;
    const cdp = await c.newCDPSession(P), T = (type, list) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: list.map(([x, y], id) => ({ x, y, id })) });
    const tap = async (p, after = 500) => { await T('touchStart', [[p.x, p.y]]); await T('touchEnd', []); await w(after); };
    const fdrag = async (p, dx, dy, n = 10) => { await T('touchStart', [[p.x, p.y]]); for (let i = 1; i <= n; i++) { await T('touchMove', [[p.x + dx * i / n, p.y + dy * i / n]]); await w(16); } await T('touchEnd', []); await w(600); };
    // a swipe up (the page scrolls down), or down near the end of the document
    const swipe = (p, down = false) => fdrag(p, 0, down ? 160 : -160, 8);
    const scrolled = (t0, t1) => Math.abs(t1 - t0) > 40;
    const hold = async (p, ms = 750) => { await T('touchStart', [[p.x, p.y]]); await w(ms); };
    const noteL = () => E(() => Math.round(window.__margin.app.doc.annots(0).find((a) => a.index === 1).rect.l));
    const openOn = async (q) => { await tool('edittext'); await tap(await textPt(q, 0.2), 800); };
    const checks = {
      'S-F1': async () => { await tap(await annotPt(0, 1)); return (await sel()) === 'a1' || 'selected ' + await sel(); },
      'S-F2': async () => { const l = await noteL(); await fdrag(await annotPt(0, 1), 50, 30); return (await noteL()) - l > 10 || 'moved ' + ((await noteL()) - l); },
      'S-F3': async () => { await hold(await annotPt(0, 1)); await T('touchEnd', []); await w(300); return (await sel()) === 'a1' && (await has('.ctxmenu')) || 'menu ' + await has('.ctxmenu'); },
      'S-F4': async () => { await tap(await annotPt(0, 1)); const p = await textPt('Choose Text (T)'), t0 = await top(); await swipe(p); return (await top()) > t0 + 40 && (await sel()) === 'a1' || 'scrolled ' + ((await top()) - t0) + ' selection ' + await sel(); },
      'S-F5': async () => {
        const p = await textPt('Choose Text (T)', 0.05), t0 = await top(); await hold(p, 700);
        const word = await E(() => window.__margin.ix.texts.sel?.text || '');
        for (let i = 1; i <= 6; i++) { await T('touchMove', [[p.x + i * 25, p.y]]); await w(30); } await T('touchEnd', []); await w(400);
        const all = await E(() => window.__margin.ix.texts.sel?.text || '');
        return word === 'Choose' && all.length > word.length && (await top()) === t0 || [word, all, (await top()) - t0].join('|');
      },
      'S-F6': async () => { const p = await textPt('Draw and shapes'); await tap(p, 120); await tap({ x: p.x + 5, y: p.y + 3 }, 700); return (await E(() => window.__margin.app.tool)) === 'edittext' && (await has('.live .editor')) || 'no editor'; },
      'S-F7': async () => { await tap(await annotPt(0, 0)); return (await sel()) === 'a0' || 'selected ' + await sel(); },
      'S-F8': async () => { const p = await annotPt(0, 0), t0 = await top(); await swipe(p); return (await top()) > t0 + 40 || 'scrolled ' + ((await top()) - t0); },
      'S-F9': async () => { await tap(await annotPt(0, 1)); await tap(await pt(0, 515, 325)); return (await sel()) === null || 'still ' + await sel(); },
      'S-F10': async () => { await tap(await annotPt(0, 1)); const p = await pt(0, 515, 325), t0 = await top(); await swipe(p); return (await top()) > t0 + 40 && (await sel()) === 'a1' || 'scrolled ' + ((await top()) - t0) + ' selection ' + await sel(); },
      'S-F12': async () => {
        // a filled square drawn in page 3's content
        await E(async () => { const { app } = window.__margin, d = app.doc, P = d.P; await app.mutate('square', { pages: [2] }, () => d.withPage(2, (page) => { const o = P.FPDFPageObj_CreateNewRect(400, 500, 60, 40); P.FPDFPageObj_SetFillColor(o, 200, 80, 40, 255); P.FPDFPath_SetDrawMode(o, 1, false); P.FPDFPage_InsertObject(page, o); P.FPDFPage_GenerateContent(page); })); });
        await w(500);
        const p = await pt(2, 430, 520), t0 = await top(); await swipe(p, true);
        const swiped = [scrolled(t0, await top()), await sel()];
        await tap(await pt(2, 430, 520));
        const tapped = await sel();
        return swiped[0] && swiped[1] === null && /^d/.test(tapped || '') || `scrolled ${swiped[0]}, selection ${swiped[1]}, tap selects ${tapped}`;
      },
      'S-F11': async () => {
        await tap(await fieldPt('email'), 200);
        const el = await E(() => { window.__gestureField = document.activeElement; return document.activeElement?.className; });
        await P.setViewportSize({ width: 412, height: 520 }); await w(800);
        await E(() => window.__margin.ix.refreshOverlays()); await w(200);
        await P.keyboard.insertText('Amon'); await w(300);
        const r = await E(() => [document.activeElement === window.__gestureField, document.activeElement?.value].join());
        await P.setViewportSize(devices['Pixel 7'].viewport); await w(600);
        return el === 'fld' && r === 'true,Amon' || [el, r].join('|');
      },
      'T-F1': async () => {
        await openOn('Welcome to Margin'); const r = await E(() => { window.__gestureEditor = document.querySelector('.live .editor'); return [!!window.__gestureEditor, document.querySelectorAll('.live .edgrip').length, document.activeElement === window.__gestureEditor].join(); });
        // the keyboard opening makes the window shorter and the pages redraw: the same editor keeps the focus
        await P.setViewportSize({ width: 412, height: 520 }); await w(800); await E(() => window.__margin.ix.refreshOverlays()); await w(200);
        const kept = await E(() => document.activeElement === window.__gestureEditor && window.__gestureEditor.isConnected);
        await P.setViewportSize(devices['Pixel 7'].viewport); await w(600);
        return r === 'true,1,true' && kept || r + ' kept ' + kept;
      },
      'T-F2': async () => { await tool('edittext'); const p = await textPt('Choose Text (T)'), t0 = await top(); await swipe(p); return (await top()) > t0 + 40 && !(await has('.editor')) || 'scrolled ' + ((await top()) - t0); },
      'T-F3': async () => {
        const r0 = await E(() => window.__margin.app.doc.search('Welcome to Margin')[0].rects[0]);
        await openOn('Welcome to Margin');
        const g = await E(() => { const r = document.querySelector('.edgrip').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
        await T('touchStart', [[g.x, g.y]]); await T('touchMove', [[g.x + 10, g.y + 12]]); await w(100);
        const covered = await has('.live .edpatch');
        for (let i = 2; i <= 10; i++) { await T('touchMove', [[g.x + i * 5, g.y + i * 12]]); await w(16); } await T('touchEnd', []); await w(300);
        // each repaint of the page after the edit: was the cover there just before, and still after?
        await E(() => { const v = window.__margin.viewer, own = v.renderView; window.__paints = []; v.renderView = function (view) { const before = !!view.live.querySelector('.edpatch'); own.call(this, view); window.__paints.push([view.index, before, !!view.live.querySelector('.edpatch')]); }; });
        const p = await pt(0, 515, 325);
        await tap(p, 1200);
        const paints = await E(() => { const v = window.__margin.viewer; delete v.renderView; return window.__paints.filter((x) => x[0] === 0).map((x) => x.slice(1).join('>')); });
        const cover = paints[0] === 'true>false' && !(await has('.edpatch')) ? 'cover goes with the repaint' : 'repaints (cover before>after) ' + paints.join(' ');
        const d = await E((r0) => { const r = window.__margin.app.doc.search('Welcome to Margin')[0].rects[0]; return [Math.round(r.l - r0.l), Math.round(r0.t - r.t)]; }, r0);
        return covered && d[0] > 10 && d[1] > 30 && !(await has('.editor')) && cover === 'cover goes with the repaint' || ['covered ' + covered, 'moved ' + d, cover].join('|');
      },
      'T-F4': async () => { await openOn('Welcome to Margin'); await tap(await pt(0, 515, 325), 900); return !(await has('.editor')) || 'still open'; },
      'T-F5': async () => { await openOn('Welcome to Margin'); const p = await pt(0, 515, 325), t0 = await top(); await swipe(p); return (await top()) > t0 + 40 && (await has('.live .editor')) || 'scrolled ' + ((await top()) - t0) + ' open ' + await has('.editor'); },
      'T-F6': async () => { await tool('edittext'); await tap(await pt(0, 515, 325), 700); return (await E(() => window.__margin.ix.editor?.kind)) === 'new' || 'no new text'; },
      'T-F7': async () => {
        const l0 = await E(() => window.__margin.app.doc.search('Highlights, notes')[0].rects[0].l);
        await openOn('Highlights, notes and drawings');
        const g = await E(() => { const r = document.querySelector('.live .edwidth').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
        await fdrag(g, -180, 0); await tap(await pt(0, 515, 325), 1200);
        const r = await E((l0) => { const { app } = window.__margin; const a = app.doc.search('Highlights, notes')[0]?.rects[0], b = app.doc.search('Comments panel')[0]?.rects[0]; return a && b ? [Math.round(a.b - b.b) > 5, Math.abs(a.l - l0) < 2].join() : 'missing'; }, l0);
        return r === 'true,true' || r;
      },
      'F-F1': async () => { await tool('form'); await tap(await fieldPt('email')); return (await has('.modal')) || 'no settings'; },
      'F-F2': async () => { await tool('form'); const l = await fieldL('full_name'); await fdrag(await fieldPt('full_name'), 40, 20); return (await fieldL('full_name')) - l > 10 && !(await has('.modal')) || 'moved ' + ((await fieldL('full_name')) - l); },
      'F-F3': async () => { await tool('form'); const [a, z] = await pts(2, [[120, 220], [280, 200]]), t0 = await top(); await fdrag(a, z.x - a.x, z.y - a.y); return (await has('.modal')) && (await top()) === t0 || 'dialog ' + await has('.modal') + ' scrolled ' + ((await top()) - t0); },
      'L-F1': async () => { await E(async () => { const { app } = window.__margin; await app.mutate('link', { pages: [2] }, () => app.doc.addLink(2, { l: 100, b: 600, r: 250, t: 630 }, { uri: 'https://example.com/' })); }); await tool('link'); await tap(await pt(2, 175, 615)); return (await has('.modal')) || 'no settings'; },
      'D-F1': async () => { await tool('draw'); const n = await E(() => window.__margin.app.doc.annots(2).length), p = await pt(2, 150, 250), t0 = await top(); await fdrag(p, 80, -60); return (await E(() => window.__margin.app.doc.annots(2).length)) === n + 1 && (await top()) === t0 || 'stroke ' + ((await E(() => window.__margin.app.doc.annots(2).length)) - n) + ' scrolled ' + ((await top()) - t0); },
      'P-F1': async () => { await tool('note'); await tap(await pt(2, 300, 250), 800); const r = await E(() => { const { app, arrange } = window.__margin; const n = app.doc.annots(2).find((a) => a.subtype === 1); return [!!n, app.tool, arrange.sel?.key === 'a' + n?.index].join(); }); return r === 'true,select,true' || r; },
      'X-F1': async () => {
        if (!(await E(() => { const t = document.querySelector('#thumbs'); return t.getBoundingClientRect().right > 0 && getComputedStyle(t).display !== 'none'; }))) { await E(() => document.querySelector('#btn-pages').click()); await w(500); }
        const p = await E(() => { const r = document.querySelector('#thumbs .thumb').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
        await hold(p); await T('touchEnd', []); await w(300); const r = await has('.ctxmenu');
        return r || 'no page menu';
      },
      'Z-F1': async () => {
        const p = await annotPt(0, 1), l = await noteL(), z = await E(() => window.__margin.viewer.zoom);
        await T('touchStart', [[p.x, p.y]]); await T('touchMove', [[p.x + 3, p.y + 2]]); await w(30);
        await T('touchStart', [[p.x + 3, p.y + 2], [p.x - 80, p.y]]);
        for (let i = 1; i <= 10; i++) { await T('touchMove', [[p.x + 3 + 2 * i, p.y + 2], [p.x - 80 - 6 * i, p.y]]); await w(16); }
        await T('touchEnd', []); await w(700);
        const r = await E(([z]) => window.__margin.viewer.zoom > z * 1.2 || [z, window.__margin.viewer.zoom].join('→'), [z]), moved = (await noteL()) - l;
        await E(() => { const v = window.__margin.viewer; v.fit = 'width'; v.applyFit(); }); await w(400);
        return r === true && moved === 0 || 'zoomed ' + r + ' note moved ' + moved;
      },
    };
    for (const { id, mouse } of ids) if (!mouse) {
      if (!checks[id]) { results[id] = 'no check'; continue; }
      try { results[id] = await checks[id](); } catch (e) { results[id] = 'threw ' + e.message.split('\n')[0]; }
      await S.reset();
    }
    for (const id of Object.keys(checks)) if (!ids.some((r) => r.id === id)) results[id] = 'not in the table';
    await c.close();
  }
  log('gestures: rows', ids.length);
  for (const [id, r] of Object.entries(results)) log('gesture ' + id, r === true ? 'ok' : r);
}

log('errors', errors);
await b.close();
