# Margin — notes for Claude

Margin is a browser PDF editor (PDFium-wasm + HarfBuzz, Vite + TypeScript) delivered as a website on Cloudflare
(deployed from GitHub `develop`).

## Layout
- `src/engine/` — PDF engine wrapper (`pdfium.ts`: `Pdfium`, `Doc`), text shaping/drawing (`text.ts`),
  rich text (`richtext.ts`), font subsetting (`subset.ts`), asset loading, growable file buffer, shared types (`types.ts`).
- Fonts: `text.ts` `FONTS`/`FONT_GROUPS`. Text the chosen font can't show is moved to the script's font
  (`splitByCoverage`; rich text per run), and embedded fonts are subset to the characters used. PDFium font handles
  are cached per `Doc.generation` (never by `doc.h`: a reopened document can reuse the address).
- `scripts/make-fonts.py` — builds the Noto CJK (everyday character sets) and Indic/Southeast Asian fonts in
  `public/fonts/` from the Google Fonts sources.
- `scripts/make-welcome.mjs` — builds `public/welcome.pdf` from `scripts/welcome/base.pdf` plus the "More languages"
  section on page 1, written by the built app (run against `serve:web`), and rewords base.pdf's tool instructions
  (`REWORD`) when tools change. Edit the script, not the PDF.
- `src/ui/` — viewer, tools (`interact.ts`, `arrange.ts`, `crop.ts`, `textbox.ts`, `links.ts`, `forms.ts`),
  panels, dialogs, context menu, clipboard.
- Select tool = `arrange.ts` (`Arrange`): selects/moves/resizes annotations and pictures (never text). Items are
  scoped per tool (`inScope`): Form field and Link tools move their fields/links with it (`press`), the Text tool
  (`edittext`: edit, drag, or click empty space for new text) drags lines; Esc in its editor leaves the text selected
  (`arrange.sel`), for the keys and the clipboard (`objectTool` in main.ts). The object clipboard (`ClipObj`) also holds
  graphics (a one-page PDF), form fields, links and text (rich text; `arrange.textRich`). Lines and shapes in the page
  content are items too ("Drawing from the PDF"): `Doc.pageDrawings` traces path objects on a 2-pt grid and joins
  those whose ink touches; they are hit only on their ink (`ArrangeItem.ink`, `stackAt`), never on their bounding box. `app.selectedAnnot` is a view of its selection (`app.annotSelection`), not separate state.
  A press on page text (not on an object) selects text instead: `textselect.ts` (`interact.texts`; copy, markup;
  on touch a long press, `hold`). The editor's grip (`editorGrip`, `shiftX/Y`) moves text being edited, and its width
  handle (`editorWidthGrip`, `editor.width`) sets the wrap width; both applied in `commitEditor`. The PDF's own lines
  are grouped into paragraphs (`paragraphOf`, `groupParagraphs`): one outline, one drag item and one editor per
  paragraph; `tests/fixtures/paragraphs.pdf` (made by `make-paragraphs.py`) is the detection test (e2e AR).
- What Margin can do: `docs/capabilities.md` is the maintained list: table 1, every kind of thing on a page × every
  operation (✓ / — on purpose / ✗ gap), checked cell by cell by e2e AS; table 2, every other feature and where it is on
  a desktop and on a phone, checked by e2e AT. A new feature, object kind or operation gets its row or cell first.
- Gestures: `docs/gestures.md` is the agreed table of tool × mouse/finger × gesture → result; change it before
  the behaviour. Recognition (tap, long press, double click, click-vs-drag slop) lives only in `src/ui/gesture.ts`
  (`fingerPress`, `Doubles`, `moveSlop`); don't add timers or thresholds elsewhere. e2e section AP reads the table
  and checks every row (a row without a check fails).
- Page layers: `PageView.ov` is rebuilt on every redraw; `PageView.live` never is. Anything being used (the text
  editor, grip and patch, the text box editor, form field controls) goes on `live`; field controls are reconciled
  by field index (`interact.fieldControls`), never recreated, so focus and typing survive redraws.
  Tools in `PLACES_ONCE` (main.ts) hand over to Select after placing (`interact.selectAfterPlacing`) unless
  `app.toolLocked` (double-click on the tool).
- Text boxes (FreeText): Margin's carry their data in `/MarginFT`; ones made elsewhere are read by `Doc.freeTextOf`
  (font/size/colour from `/DS` or `/DA`, fill `/C`, border `/BS` in the text colour, box inside `/RD`, callout tip from
  `/CL`, mixed formatting from `/RC`, alignment from `/Q`), so editing one keeps its look. Font names map through
  `fontKeyOf` (+ `setFontKeyResolver` in text.ts). Their text is rich text (`FreeTextData.paras`, the same runs as
  blocks): laid out with `layoutRich` and drawn as outlines by `richtext.ts` `renderFreeText`, which also writes
  `/RC`, `/DS` and `/Q` for Acrobat; the editor (`textbox.ts`) is contenteditable (Ctrl+B/I/U).
- Chrome (v2.61): the top bar's File / Document / Pages / Tools menus (`barMenus` in main.ts; no icon row), zoom in
  the status bar. The rail shows 14 buttons with names; `TOOL_GROUPS` (Mark up = highlight/underline/strike, Shapes =
  line/rect/ellipse) are one button each that picks the group's last tool (`groupPick`, localStorage `margin.groups`),
  switched in the ribbon (`.seg`); app tools and keys are unchanged. Phones (≤860 px): the rail is a bottom bar
  (Pages, `PHONE_TOOLS`, All tools sheet), ☰ (`#btn-more`) opens a sheet with everything in the menus, the ribbon
  floats above the bottom bar (`.ribbon.bare` hides it when it has only a hint; the hint shows in `.hint-pill`), and
  `openMenu` opens every menu as a sheet (`.ctxmenu.sheet`, a scrim, `tiles`). Tests pick commands with `menuPick`.
- `src/app.ts` — document state, settings, undo history. `src/main.ts` — boot, ribbon, menus, shortcuts.
- `src/session.ts` — keeps unsaved work (file buffers + undo history) in IndexedDB `margin-session` through a
  refresh or a closed tab; never stores passwords.
- `src/ui/ocr.ts` — Recognise text (Tesseract.js 7, lazy): pages rendered at ≤300 dpi, lines written as invisible text
  (`text.ts` `writeOcrText`, mark `MarginOCR`). Engine and `@tesseract.js-data/*` best_int models are copied by
  `scripts/web.mjs` from node_modules into one hashed folder (`ocr/` in the asset map); no binaries in git.
- `src/ui/imagepdf.ts`, `src/ui/scan.ts` + `scanimage.ts` — images to PDF; scan with camera (edge detection, warp, filters).
- `src/ui/detect.ts` — detect form fields (`Doc.pageRules`: lines/boxes from paths; `Doc.findTextRuns`: underscores, ☐).
- `src/ui/textexport.ts` — save as Markdown/plain text (`Doc.pageLines`: lines with size, bold, position; headings,
  lists and paragraphs by heuristic).
- `src/engine/repair.ts` — spots a damaged PDF on open (header, %%EOF, startxref target); saves are full rewrites, which repair it.
- `src/ui/compare.ts` + `diff.ts` — compare two PDFs (Myers word diff over `Doc.pageTokens`, and a pixel overlay).
- `src/updates.ts` — checks `/version.json` (emitted by `vite.config.ts` from the changelog, `no-cache`) when the tab
  regains focus and every 30 min; marks the version button and offers Reload.
- `src/changelog.ts` — `CHANGELOG` and `VERSION` (shown in the app).
- `src/vendor/harfbuzz/` — harfbuzzjs 1.6.4 with one change (explicit init); see its README.
- `public/` — pdfium.wasm, harfbuzz.wasm, fonts, spelling dictionary, welcome.pdf (content-hashed into `web/a/`).
- `site/` — favicon and home-screen icons ("M." in Fraunces ExtraBold as outlines), `og.png` (link preview, made by
  `scripts/make-og.mjs`) and the static About page `about/index.html`, copied to the site root by `scripts/web.mjs`.
- Search engines: `index.html` has the description, canonical link, Open Graph tags and JSON-LD; `scripts/web.mjs`
  writes `robots.txt` and `sitemap.xml`. The site address is `package.json` `homepage` (`__SITE__` in the HTML):
  change it there if the domain changes.

## Build, test, release
- `npm run build` (alias `build:web`, which Cloudflare runs) → `web/`: Vite build plus `scripts/web.mjs` (content-hashed
  assets under `web/a/`, `_headers`, `/licenses/`). Keep bandwidth in mind: large assets must stay lazy-loaded and
  content-hashed, and `index.html` stays `no-cache`.
- Tests: `npm run serve:web` (local stand-in for Cloudflare on port 8788), then
  `node tests/e2e.mjs http://localhost:8788/ > new.log`. It prints a deterministic log; diff it with
  `tests/e2e.expected.log` (only the version line, and anything the change intends, may differ), then commit the new
  log as the expected one. It must end with `errors []`. Also `node tests/web.mjs http://localhost:8788/` (downloads,
  licences, no third-party requests, first-visit size ≈ 2.65 MB, repeat visit a few KB).
- Pushing to `develop` deploys the website (Cloudflare Workers Builds). The old claude.ai artifact page and the
  single-file build were retired in v2.25.3 (owner's decision); don't publish artifacts or copy the source elsewhere.
- New third-party code or fonts: add their licence to `public/licenses/THIRD_PARTY_NOTICES.txt` (shown in the app
  from What's new → Open-source licences, and served at /licenses/ on the website).

## Release convention (owner's standing rule)
Every change bumps the version (minor for features, patch for fixes) in `src/changelog.ts` (`VERSION` plus a
new first `CHANGELOG` entry) and `package.json`, then build, test, and push (the push deploys the website). One commit per release on
`develop`, title starting with `vX.Y.Z`.
