/** One release in the in-app changelog. */
export interface ChangelogEntry {
  version: string;
  /** Release date, YYYY-MM-DD. */
  date: string;
  /** User-facing notes, one paragraph each. */
  notes: string[];
}

/** Release history shown by the version button, newest first. */
const CHANGELOG: ChangelogEntry[] = [
  {
    version: "2.61.0",
    date: "2026-12-05",
    notes: [
      "New look for the top bar: File, Document, Pages and Tools menus replace the row of small icons, zoom moved to the status bar, and the comments button shows how many there are.",
      "The tool column has a name under every tool. Highlight, Underline and Strikeout are one Mark up tool, and Line, Rectangle and Ellipse one Shapes tool: switch between them in the tool options (H, U, K, L, R and O still work).",
      "On a phone: a bottom bar with Pages, Select, Text, Mark up, Draw and All tools; menus open as sheets from the bottom of the screen with rows easy to tap; the tool options float just above your thumb; and the search field opens from the magnifier.",
      "Easier to read: hints and other secondary text are lighter, and the orange buttons are a deeper orange so their white text stands out.",
      "Fixed: lifting the finger of the long press that opened a menu can no longer pick the entry that appeared under it, and a menu closed straight after opening no longer makes its button ignore the next press.",
    ],
  },
  {
    version: "2.60.2",
    date: "2026-12-03",
    notes: ["Fixed: after moving text with the editor’s grip, part of it could look cut off for a moment once you tapped elsewhere (the cover hiding its old place stayed on a timer). The cover now goes in the same step as the page is redrawn."],
  },
  {
    version: "2.60.1",
    date: "2026-12-03",
    notes: ["Behind the scenes: the list of what Margin can do now records that a long press on a shape or drawing keeps its menu open on a real phone."],
  },
  {
    version: "2.60.0",
    date: "2026-12-03",
    notes: [
      "Select: lines and shapes drawn in the PDF itself (a box, a rule, a table’s grid, a logo) can be selected, moved, resized, rotated, deleted, copied and duplicated. Ones that touch are one drawing, so a table’s grid comes as a whole. Click on a line or a filled area to pick it up; clicking inside a box or a table cell still selects text or starts a selection box. Backgrounds covering the whole page are left alone.",
    ],
  },
  {
    version: "2.59.0",
    date: "2026-12-03",
    notes: [
      "Text tool: press Esc while editing and the text stays selected. Then the arrow keys move it, Delete removes it, and Ctrl+C, Ctrl+X and Ctrl+D copy, cut and duplicate it (also in its right-click menu). Copied text from the PDF is pasted as Margin text in the closest font, as when you edit it.",
      "Match width, height or size now resizes text boxes and lines too, not only shapes and pictures (notes keep their fixed size).",
    ],
  },
  {
    version: "2.58.0",
    date: "2026-12-03",
    notes: [
      "Form fields and links can be copied, cut, pasted and duplicated (Ctrl+C, X, V, D, or their right-click menu) with the Form field and Link tools. A copied field gets a name of its own (“Email” becomes “Email 2”); a copied radio button joins its group with a value of its own.",
      "Lines, arrows and drawings: their width, dashes and arrowheads are in the ribbon while one is selected, as well as in the right-click menu.",
      "Stamps can be changed after placing: pick another stamp in the ribbon and it is redrawn in the same place and size.",
    ],
  },
  {
    version: "2.57.0",
    date: "2026-12-03",
    notes: [
      "Graphics that came with the PDF (logos and other drawings stored as one piece) can be copied, cut, pasted and duplicated like pictures, into the same document or another one.",
      "Right-click works in the Text, Form field and Link tools: on text, Edit text and Delete text; on a field, its settings and Delete field; on a link, the link’s menu; on empty space, the page menu.",
      "When something can’t be copied or duplicated, the message now says what and why (highlights and other markup belong to their text).",
      "On a phone: Next and Previous match appear beside the search box once a search finds something, and Find and replace and What’s new are in the More menu (⋯). The find and replace panel has a close button.",
    ],
  },
  {
    version: "2.56.1",
    date: "2026-12-02",
    notes: ["Behind the scenes: a maintained list of everything Margin can do, for every kind of thing on a page and every feature on desktop and phone, checked by the automated tests."],
  },
  {
    version: "2.56.0",
    date: "2026-12-02",
    notes: [
      "Text tool: the editor has a width handle on its right edge. Drag it to change where the text wraps (with a mouse or a finger); a line from the PDF becomes a paragraph.",
      "Text tool: each paragraph of the PDF’s own text gets one outline and moves as one, matching what a click edits (before, the outlines showed single lines while a click opened the whole paragraph).",
      "Paragraph detection is more careful: table rows, labels, list items and short lines are no longer joined into one paragraph, and double-spaced paragraphs are recognised.",
    ],
  },
  {
    version: "2.55.1",
    date: "2026-12-02",
    notes: ["Text tool: Enter starts a new line in any text you edit, including lines that came with the PDF (before, Enter saved those, and only Shift+Enter added a line, which phone keyboards can’t do). Ctrl+Enter or clicking outside saves."],
  },
  {
    version: "2.55.0",
    date: "2026-12-02",
    notes: [
      "Text boxes: bold, italic, underline and strikethrough buttons in the ribbon. While you type they apply to the selected words and follow the cursor; on a selected box they apply to all of it.",
      "While a text box is being edited, the ribbon’s font, size, alignment and colours change that box, and it stays open.",
      "Text boxes saved by Margin store their background colour where Acrobat and other apps look for it, so they keep their look when edited there.",
    ],
  },
  {
    version: "2.54.0",
    date: "2026-12-02",
    notes: [
      "Text boxes can mix formatting: select words while typing and press Ctrl+B, Ctrl+I or Ctrl+U for bold, italic or underline. Text box comments made in other apps keep their mixed formatting (bold words, colours, sizes, fonts) when you edit them.",
      "Text boxes can be aligned left, centre or right, from the ribbon. A centred or right-aligned comment from another app stays that way when edited.",
      "Wrapped text no longer leaves an opening bracket at the end of a line, or puts a closing bracket or comma at the start of the next one.",
      "Text boxes saved by Margin carry their formatting and alignment the way Acrobat reads them, so they keep their look if they are edited there.",
    ],
  },
  {
    version: "2.53.2",
    date: "2026-12-02",
    notes: [
      "Text box comments made in other apps, such as Acrobat, keep their look when you edit them in Margin: font, size, bold or italic, text colour, background, border, and a callout’s arrow. Before, editing one turned it into plain text in Sarabun and dropped the background, the border and the arrow.",
      "Those text boxes now get the same ribbon as Margin’s own (font, size, colours, fill and border), and can be copied and duplicated.",
    ],
  },
  {
    version: "2.53.1",
    date: "2026-12-02",
    notes: ["Text tool: all editable text now has the same faint outline. Before, only text added in Margin had one, so text from the original PDF looked as if it couldn’t be edited."],
  },
  {
    version: "2.53.0",
    date: "2026-12-01",
    notes: ["Behind the scenes: Margin is now built with Vite 8 and TypeScript 7. Nothing changes in how it works, and the app’s script is slightly smaller."],
  },
  {
    version: "2.52.1",
    date: "2026-12-01",
    notes: ["Updated the text shaping engine to HarfBuzz 15.0 (harfbuzzjs 1.6.4)."],
  },
  {
    version: "2.52.0",
    date: "2026-12-01",
    notes: [
      "Touch and mouse work the same way in every tool. Taps, long presses, double taps and drags are now recognised in one place, so a tool can no longer treat a finger differently from the others.",
      "The text editor, the text box editor and form fields stay put while the page redraws (for example when the phone keyboard opens), so they keep the focus and what you typed.",
      "On phones: scrolling no longer clears what you selected, and only a tap does. A swipe on a highlight scrolls the page. A small wobble of the finger no longer nudges an object or field instead of tapping it. A note, stamp or signature is placed on a tap, so swiping with the tool doesn’t place one. Double taps allow a little more room between the two taps, and every long press takes half a second.",
    ],
  },
  {
    version: "2.51.4",
    date: "2026-12-01",
    notes: ["Fixed: on phones, tapping a form field showed the keyboard for a moment and then closed it, so you couldn’t fill the form in. The keyboard opening redrew the page under the field; now it doesn’t, and a field being typed in keeps its focus through any redraw."],
  },
  {
    version: "2.51.3",
    date: "2026-12-01",
    notes: ["Fixed: moving text with the grip while editing left the original showing at its old place until you finished. The old place now clears as soon as you start moving it."],
  },
  {
    version: "2.51.2",
    date: "2026-12-01",
    notes: ["Fixed: dragging the move grip up or down didn’t move the text being edited on screen (it only moved once editing finished). The text now follows the grip both ways."],
  },
  {
    version: "2.51.1",
    date: "2026-12-01",
    notes: [
      "Fixed: on phones, text opened for editing could lose the focus (and the keyboard) straight away, so you couldn’t type.",
      "Fixed: the move grip beside text being edited could only move wide text up and down; it now moves it sideways too.",
    ],
  },
  {
    version: "2.51.0",
    date: "2026-11-30",
    notes: [
      "Text on phones and tablets now works like it does with a mouse, except that a finger on text still scrolls the page.",
      "Select: press and hold on text to select a word, then keep your finger down and drag to select more; Copy, Highlight, Underline and Strikeout appear in the toolbar.",
      "Text tool: a tap edits text straight away (no more picking it up first). Drag the round grip beside the text being edited to move it. Tapping blank space only finishes editing; tap again to start new text. Scrolling while editing keeps the text open.",
      "Double-clicking text with Select says that it switched to the Text tool.",
    ],
  },
  {
    version: "2.50.3",
    date: "2026-11-30",
    notes: [
      "Fixed: on a phone, changing the size of selected words didn’t work: typing a size and tapping back into the text lost it. The typed size is now applied to the words that were selected.",
      "New − and + buttons beside the text size step through common sizes without opening the keyboard.",
      "The frame around text picked up with a tap goes away while you edit it.",
    ],
  },
  {
    version: "2.50.2",
    date: "2026-11-30",
    notes: ["Fixed: editing bold or italic text (after reopening the page, say) showed it in a lighter, narrower faked bold, so the text looked smaller and changed weight when editing began. The editor now loads the real bold and italic faces the text uses."],
  },
  {
    version: "2.50.1",
    date: "2026-11-30",
    notes: ["Fixed: editing large Thai text (and other fonts with tall ascenders) opened the editor lower than the text, so the two didn’t line up. The editor now sits exactly on the text’s baseline in every font."],
  },
  {
    version: "2.50.0",
    date: "2026-11-29",
    notes: ["Paste text from anywhere: Ctrl+V with text on the clipboard (from another app, or copied from a page with Select) puts it on the page you’re looking at as new text, open for editing with the Text tool. Long lines wrap at the page’s right margin. Before, pasting text did nothing."],
  },
  {
    version: "2.49.5",
    date: "2026-11-29",
    notes: ["Fixed: making a line of text longer, or typing new text near the right side, ran off the edge of the page. Text now wraps at the page’s right margin (as wide as the page’s other text). Edits that still fit are changed in place, as before."],
  },
  {
    version: "2.49.4",
    date: "2026-11-29",
    notes: ["Fixed: text, pictures and annotations could be dragged (or nudged with the arrow keys) right off the page, where they couldn’t be seen or picked up again. They now stop at the page edge."],
  },
  {
    version: "2.49.3",
    date: "2026-11-29",
    notes: ["Fixed: moving text with the Text tool left its highlights, underlines, strikeouts, links and redaction marks behind. They now move with the text."],
  },
  {
    version: "2.49.2",
    date: "2026-11-29",
    notes: ["Fixed: text dragged on top of other text in the same font joined it, so clicking either one picked up both. Text laid over other text now stays separate."],
  },
  {
    version: "2.49.1",
    date: "2026-11-29",
    notes: ["Fixed: on phones and tablets, dragging text with the Text tool moved it a little and then scrolled the page instead. Now a finger on text scrolls as usual; tap the text to pick it up, drag its frame to move it, and tap it again to edit."],
  },
  {
    version: "2.49.0",
    date: "2026-11-29",
    notes: ["Select text to copy it: with Select (V), drag across the page’s text (the pointer becomes an I-beam over it), then press Ctrl+C, or use the buttons or right-click to copy, highlight, underline or strike it out. A click on a highlight still selects the highlight; a drag across it selects its text."],
  },
  {
    version: "2.48.0",
    date: "2026-11-28",
    notes: ["All text now works the same way: the Text tool (T) edits and moves it, whether it was in the PDF or added in Margin. Select is for annotations and pictures; double-click any text with Select to edit it."],
  },
  {
    version: "2.47.0",
    date: "2026-11-26",
    notes: [
      "After you draw a rectangle, ellipse, line or text box, or place a signature, Margin switches to Select with it selected, so you can resize or move it straight away (as stamps, images and notes already did). Highlight, underline, strikeout, draw, redact, form fields and links stay on for the next one.",
      "Double-click a tool to keep it on and place several in a row; a dot marks it. Esc or V goes back to Select.",
    ],
  },
  {
    version: "2.46.0",
    date: "2026-11-26",
    notes: [
      "One Text tool (T) instead of Edit text and Add text: click text to edit it, drag it to move it, or click an empty spot to type new text. E still picks it too.",
      "Text box & callout: clicking an existing text box with the tool edits it instead of putting a new box on top.",
      "Fixed: some added text was left out of Select all and box selection.",
      "The welcome document describes the Text tool.",
    ],
  },
  {
    version: "2.45.0",
    date: "2026-11-26",
    notes: [
      "One Select tool (V) instead of Select and Move & resize. Click any annotation, picture or added text to select it, drag to move it and drag a handle to resize it; Shift-click or drag a box to select several, then align, distribute, copy or delete them together. Highlights and other markup can be selected (to restyle, comment on or delete) but stay on their text.",
      "Double-click to edit: a text box or added text opens for editing, an annotation opens its comment, and the page’s own text switches to Edit text right there.",
      "Form fields still fill in and links still open with Select. To move or resize them, use the Form field or Link tool: drag one to move it, click it to edit it (its handles then resize it).",
      "Edit text: drag a line of text to move it; click it to edit it as before.",
      "Paste puts objects on the page you’re looking at.",
    ],
  },
  {
    version: "2.44.0",
    date: "2026-11-23",
    notes: ["The More menu links to Margin’s source code on GitHub too, so it’s reachable on phones, where the status bar is hidden."],
  },
  {
    version: "2.43.0",
    date: "2026-11-23",
    notes: ["A GitHub link to Margin’s source code, next to the version number, in What’s new and on the About page."],
  },
  {
    version: "2.42.0",
    date: "2026-11-23",
    notes: ["Margin can now be found through search engines: the site has a description, a sitemap and a preview image for shared links, and a new About page (linked here) explains what Margin does."],
  },
  {
    version: "2.41.0",
    date: "2026-11-20",
    notes: ["Save as Markdown or text (More menu): the PDF’s text in reading order, with lines rejoined into paragraphs (Thai, Chinese and Japanese without stray spaces, hyphenated words mended) and page numbers left out. Markdown also keeps headings, from larger or bold text, and bulleted and numbered lists. Scans need Recognise text first."],
  },
  {
    version: "2.40.0",
    date: "2026-11-20",
    notes: ["Detect form fields (More menu): turns a printed form into a fillable one. Margin finds fill-in lines, typed underscores, empty boxes and checkboxes, names each field after the words beside it, and adds them all in one step (Undo removes them). Tables are left alone."],
  },
  {
    version: "2.39.0",
    date: "2026-11-20",
    notes: ["Damaged PDFs: when a file’s structure is broken (often after an interrupted download or a faulty program), Margin says so as it recovers it and offers to save a repaired copy that other apps can open. Save a repaired copy is also in the More menu."],
  },
  {
    version: "2.38.0",
    date: "2026-11-20",
    notes: ["Save all images (More menu): every picture in the PDF in one ZIP, photos kept in their original JPEG quality, others as PNG. Repeated pictures (a logo on every page) are saved once."],
  },
  {
    version: "2.37.0",
    date: "2026-11-20",
    notes: ["Open several files at once (PDFs and images, from Open or by dropping them on the page) and Margin combines them into one new PDF. Put them in order first, or leave some out."],
  },
  {
    version: "2.36.0",
    date: "2026-11-20",
    notes: [
      "Compare with another PDF (More menu): see what changed between two versions. Text changes shows them side by side, removed words in red on the earlier version and added words in green on the later one, with a list to step through (arrow keys work). Overlay lays the pages over each other and colours every difference, so changes to pictures and drawings show too. Thai and Chinese text is compared word by word.",
    ],
  },
  {
    version: "2.35.0",
    date: "2026-11-20",
    notes: [
      "Recognise text (OCR), in the More menu: makes scanned pages searchable, selectable and copyable. Choose the pages and the languages they use: English, Thai, Chinese, Japanese, Korean, Vietnamese, Russian, Hindi, Bengali, Tamil, Telugu, Lao, Khmer or Burmese. It runs on your device; the recogniser (about 1 MB) and each language (1–3.6 MB) download the first time they’re used.",
      "After scanning with the camera, Margin offers to recognise the text straight away.",
    ],
  },
  {
    version: "2.34.0",
    date: "2026-11-20",
    notes: [
      "Scan with camera (More menu): photograph paper pages with your phone, or choose photos. Margin finds the page’s edges, lets you drag the corners to adjust, straightens it and cleans it up (Colour, Clean or Black & white; Clean evens out shadows and whitens the paper). Scan as many pages as you like, then make a new PDF or add them to the open document. Photos never leave your device.",
    ],
  },
  {
    version: "2.33.0",
    date: "2026-11-20",
    notes: [
      "Images to PDF: open photos or pictures (JPG, PNG, WebP, GIF, BMP, AVIF) and Margin makes a PDF with one page per image. Choose A4, Letter or the image’s own shape, and a margin; pages turn sideways for landscape images.",
      "Insert pages from PDF or images: add pictures as new pages to the open document, from the Insert button or by dropping them on the Pages panel.",
    ],
  },
  {
    version: "2.32.1",
    date: "2026-11-20",
    notes: ["The welcome document lists the languages you can write in, each with a greeting set in its own font. Click one with Edit text to try it."],
  },
  {
    version: "2.32.0",
    date: "2026-11-19",
    notes: [
      "Write in more languages: Chinese (Simplified and Traditional, with pinyin), Japanese, Korean, Hindi and other Devanagari languages, Bengali, Tamil, Telugu, Lao, Khmer and Burmese, alongside Thai, Vietnamese, Russian and Greek. New fonts for them are in the font menu; the Chinese, Japanese and Korean ones download (about 1 MB) the first time you use them.",
      "When the font you chose can’t show some characters, Margin sets just those words in a font that can and says which. Mixed text such as Thai with Chinese works in one line.",
      "Saved PDFs are much smaller: Margin now embeds only the characters you typed, not whole font files (one line in Roboto used to add about 270 KB).",
      "Fixed a rare crash after many edits in one session.",
    ],
  },
  {
    version: "2.31.0",
    date: "2026-11-19",
    notes: ["Rotate and delete are now on the pages themselves in the Pages panel: hover over a page (or select it, on touch screens) for rotate left, rotate right and delete. If the page is part of a selection, they act on all the selected pages."],
  },
  {
    version: "2.30.0",
    date: "2026-11-19",
    notes: ["Margin has its own icon: an “M.” in the Margin lettering, shown on the browser tab, in bookmarks and when you add Margin to a phone’s home screen. On Android, the browser bar takes Margin’s dark colour."],
  },
  {
    version: "2.29.0",
    date: "2026-11-19",
    notes: [
      "Show or hide the Pages and Comments panels at any screen size with the two buttons next to Save PDF, or with Ctrl+Alt+P and Ctrl+Alt+C. Hiding them gives the document the room. Where the panels sit beside the page, Margin remembers your choice on this device.",
    ],
  },
  {
    version: "2.28.0",
    date: "2026-11-18",
    notes: [
      "Pinch to zoom on touch screens: zoom in and out with two fingers around the spot you’re pinching, with any tool. Starting a pinch cancels what the first finger began, so it never draws or moves anything.",
      "Click the zoom percentage for a zoom menu: Fit width, Fit page, or a set size from 50% to 400%.",
    ],
  },
  {
    version: "2.27.2",
    date: "2026-11-18",
    notes: ["Pressing the More button (⋯) again now closes its menu instead of opening it again."],
  },
  {
    version: "2.27.1",
    date: "2026-11-18",
    notes: ["Fixed the layout on tablets and unfolded phones in landscape (such as the Galaxy Z Fold): the top bar no longer runs off the screen and shrinks the whole app. At those widths, print, header & footer, watermark, protection, flatten and insert pages are in the More menu (⋯)."],
  },
  {
    version: "2.27.0",
    date: "2026-11-18",
    notes: [
      "Margin now notices when a new version comes out while it’s open: the version button in the status bar says “Update available” and a message offers Reload. Click the version button to see what’s new before updating. Reloading keeps your unsaved changes.",
      "After an update, Margin says once which version you’re on, with a link to what’s new.",
    ],
  },
  {
    version: "2.26.0",
    date: "2026-11-18",
    notes: [
      "Unsaved changes now survive a refresh: Margin keeps them in your browser and brings the document back with its undo history. If a tab with unsaved changes is closed or crashes, Margin offers them back the next time it opens.",
      "The changes stay on your device, in this browser only, and are removed as soon as you save, discard them or open another file. Password-protected documents ask for their password when they come back; the password itself is never stored.",
    ],
  },
  {
    version: "2.25.4",
    date: "2026-11-18",
    notes: ["Move & resize now selects the object you can see in front: clicking an image that covers text picks the image, not the text behind it. To reach something hidden behind, Alt-click (Option-click on a Mac) at the same spot."],
  },
  {
    version: "2.25.3",
    date: "2026-11-18",
    notes: ["Margin is now only a website: the single-page claude.ai version is retired, and the app no longer contains the code that version needed."],
  },
  {
    version: "2.25.2",
    date: "2026-11-18",
    notes: ["Margin itself is now open source under the MIT License, noted at the top of the open-source licences."],
  },
  {
    version: "2.25.1",
    date: "2026-11-18",
    notes: [
      "The open-source licences now open inside Margin (What's new → Open-source licences), in the claude.ai version as well as on the website, and the list is complete: it adds the notices for ICU, the Emscripten runtime, musl and Vite alongside PDFium and its libraries, HarfBuzz, the spelling dictionary and every font.",
    ],
  },
  {
    version: "2.25.0",
    date: "2026-11-18",
    notes: [
      "Margin can now be hosted as a normal website (on Cloudflare), updating itself whenever a new version is pushed. The site loads its interface fonts from itself rather than Google, so using it sends nothing to other companies, and your documents still never leave your device.",
      "On the website, Margin downloads about 2.5 MB once and is cached afterwards; fonts for PDFs and the spelling dictionary download only when first used. The What's new window links to the open-source licences.",
    ],
  },
  {
    version: "2.24.2",
    date: "2026-11-18",
    notes: [
      "Comments and text boxes: deleting a comment no longer leaves its pop-up note behind; text boxes with a border but no saved width keep their 1 pt border (also in other PDF viewers) and size and draw correctly.",
      "Links and forms: adding a link to another page loads that page properly and says clearly what went wrong if it fails; radio buttons with custom choice names no longer have unrelated “Yes” values renamed when saved.",
      "Editing: if reloading the document after an edit fails, Margin keeps it open instead of breaking every later action; find & replace no longer fails on text blocks without a stored style; rich text styles no longer land on the wrong characters after an emoji in older browsers.",
      "Panels and dialogs: moving a bookmark no longer collapses other bookmarks whose numbers start the same way; the Spelling panel no longer flags words with curly apostrophes after a replace; removing a header & footer or watermark no longer reports success when it failed; Print and Export as images no longer ask for “the pages to extract”.",
      "Smaller fixes: printing or exporting images frees its memory even if a page fails or you cancel; a cancelled touch drag while cropping an image puts the frame back; clearing redaction marks shows an error if it fails; Esc in the crop tool no longer reaches the browser; pasting an image when no page is shown no longer leaks memory.",
    ],
  },
  {
    version: "2.24.1",
    date: "2026-11-18",
    notes: [
      "Behind the scenes: Margin's source code was rebuilt as a proper TypeScript project after the original was lost. Everything works as before; this release is built from the rebuilt code.",
    ],
  },
  {
    version: "2.24.0",
    date: "2026-11-17",
    notes: [
      "Rectangles and ellipses: pick any outline or fill colour with the new custom colour swatch (rainbow), turn the outline or the fill off with None, and set transparency with an opacity slider. Select a shape to get these in the tool bar; they are also in its right-click menu (now with 10% opacity).",
      "The Rectangle and Ellipse tools take the same choices, so new shapes can start filled, without an outline, or see-through.",
      "Lines, arrows, drawings and highlights also get the custom colour swatch and the opacity slider when selected.",
    ],
  },
  {
    version: "2.23.2",
    date: "2026-10-18",
    notes: [
      "Fixed on phones and tablets: dragging a rectangle or other annotation with Select could make it vanish. The browser treated the drag as a scroll and cancelled it, and Margin moved the annotation to where the cancelled touch reported (often off the page). A finger on an annotation now drags it, a finger anywhere else still scrolls, and a drag the browser cancels leaves things where they were.",
    ],
  },
  {
    version: "2.23.1",
    date: "2026-10-09",
    notes: [
      "Fixed: Duplicate, Copy and Cut in the right-click menu (and Ctrl+D, Ctrl+C, Ctrl+X) did nothing with Select on an arrow, shape or other annotation drawn after you had used Move & resize. Select now always works from the page as it is.",
    ],
  },
  {
    version: "2.23.0",
    date: "2026-10-09",
    notes: [
      "Copy, cut and paste objects: select annotations or pictures (with Select, or several at once in Move & resize) and press Ctrl+C or Ctrl+X, then Ctrl+V on any page, in another PDF, or in another Margin window. Shapes, arrows, drawings, notes, text boxes, stamps, signatures and pictures keep their look, comment text and layout relative to each other.",
      "Pasting again on the same page steps each copy down and to the right; on another page it lands in the same spot, kept inside the page. Right-click empty page space for Paste here to put it where you clicked. Cut, Copy and Paste are also in the right-click menus; Ctrl+V pastes whichever you copied last, pages or objects (in the sidebar it always pastes pages).",
      "Page text and links can’t be copied this way yet, and copying respects a protected PDF’s permissions.",
    ],
  },
  {
    version: "2.22.0",
    date: "2026-10-09",
    notes: [
      "Right-click menus now fit each kind of object. Rectangles and ellipses: outline and fill color, line width, solid or dashed, opacity. Lines and arrows: color, width, dashes, arrowheads at either or both ends, open or filled heads, reverse direction, opacity. Drawings: color, width, dashes, opacity. Highlights and other markup: color and opacity. Text boxes: text color, fill, border and size.",
      "Duplicate (Ctrl+D) copies a shape, line, drawing, note, text box, stamp or signature, or a picture in Move & resize, a little down and to the right. Bring to front and Send to back are in the annotation menu too.",
      "Move & resize has its own right-click menu: align to the page or to each other, distribute, match size, stacking order, duplicate and delete for one or several objects; images add rotate, flip, crop, replace and Save image…. Right-click empty page space to add a note or text box right there, copy, rotate, insert or delete the page, or select all objects.",
    ],
  },
  {
    version: "2.21.0",
    date: "2026-10-09",
    notes: [
      "Select several objects in Move & resize: Shift- or Ctrl-click to add or remove one, drag a box across empty space to select what’s inside, or Ctrl+A for the whole page. Move them together (snapping to the page and other objects), nudge them with the arrow keys, or delete them in one step.",
      "Align (left, centre, right, top, middle, bottom; one object aligns to the page), distribute evenly across or down, and match width, height or size to the object you clicked last. Text, images, drawings and annotations can be mixed.",
      "Stacking order: bring to front or forward, send backward or to back (Ctrl+] and Ctrl+[, with Shift for all the way). Annotations stack among annotations, above the page’s content.",
    ],
  },
  {
    version: "2.20.0",
    date: "2026-10-09",
    notes: [
      "Replace pages: right-click selected pages (or More › Replace pages…), pick a PDF and which of its pages to use, and they take the place of the old ones in one undoable step. The counts don’t have to match; password-protected PDFs ask for their password.",
      "Bookmarks that pointed at the replaced pages now point at the new ones, and form fields on the new pages keep working. Also: a right-click menu no longer closes by itself when the list was still scrolling.",
    ],
  },
  {
    version: "2.19.0",
    date: "2026-10-09",
    notes: [
      "Check spelling (More menu or F7): scans the document’s English text and steps through possible misspellings, highlighted on the page, with suggestions. Click a suggestion to fix it in place, or Ignore, Ignore all, or Add to dictionary (kept in this browser). Acronyms and words like iPhone are skipped; Thai text is left alone.",
      "Spelling is also checked as you type when editing text, in text boxes, comments and form fields, using your browser’s own dictionary.",
    ],
  },
  {
    version: "2.18.0",
    date: "2026-10-09",
    notes: [
      "Compress (More menu): shrinks the file by downsampling and re-encoding images that are sharper than needed, with three presets (high quality 200 dpi, balanced 150 dpi, smallest 100 dpi), then rewrites the file without unused objects. Text and drawings are untouched.",
      "Shows the size before and after; undoable. Images with transparency keep it, images that wouldn’t get smaller are left alone, and an image used on several pages is kept as one shared copy.",
    ],
  },
  {
    version: "2.17.0",
    date: "2026-10-09",
    notes: [
      "Export pages as images: PNG or JPEG (with a quality setting) at 72, 150, 300 or 600 dpi, for all, current, selected or a range of pages, with or without comments. One page saves as an image; several save together as a .zip.",
      "New More menu (⋯) in the top bar gathers the document tools: print, export as images, password protection, watermark, header & footer, flatten, and inserting or extracting pages. On phones it’s the way to reach them. Export as images is also in the page right-click menu.",
    ],
  },
  {
    version: "2.16.0",
    date: "2026-10-09",
    notes: [
      "Bookmarks: a new Bookmarks tab in the left sidebar shows the PDF’s outline as a tree. Click one to go there; nested bookmarks expand and collapse.",
      "Add a bookmark for what’s on screen (named after the page’s title text, ready to rename), rename it (double-click or F2), point it at the current view, move it up or down, indent or outdent it (right-click menu or Alt+arrows), or delete it. Changes are saved in the PDF and can be undone.",
    ],
  },
  {
    version: "2.15.0",
    date: "2026-10-09",
    notes: [
      "Print (printer button or Ctrl+P): all pages, the current page, the selected pages or a range, with or without comments and markup, at standard or high quality. Pages print exactly as they look on screen, Thai text included; landscape pages fit the paper.",
      "If the browser can’t print from here, Margin says so; save the PDF and print it from your PDF viewer instead. Printing respects a protected PDF’s permissions.",
    ],
  },
  {
    version: "2.14.0",
    date: "2026-10-09",
    notes: [
      "Right-click an annotation on the page (with Select) for a menu: edit or add its comment, reply, copy the comment text, change its color, move & resize it, or delete it. Text boxes offer Edit text.",
      "Right-click a link to open it (or go to its page), copy its address, edit it, or remove it. Also opens with a long press on touch screens, or Shift+F10 / the Menu key on the selected annotation.",
    ],
  },
  {
    version: "2.13.0",
    date: "2026-10-09",
    notes: [
      "Right-click a page in the sidebar for a menu: copy, paste after or before, rotate, insert a blank page or pages from a PDF, extract, delete, and go to the page. It acts on all selected pages when you right-click inside a selection.",
      "Also opens with a long press on touch screens, and with Shift+F10 or the Menu key on a focused page (arrow keys to move, Esc to close). Delete now removes the focused page’s selection from the sidebar too. Items a protected PDF doesn’t allow are greyed out.",
    ],
  },
  {
    version: "2.12.0",
    date: "2026-10-09",
    notes: [
      "Copy and paste pages, including between Margin windows: select pages in the sidebar and press Ctrl+C (or the new Copy button), then Ctrl+V (or Paste) in this or another Margin window to insert them after the selected page. Undo removes them in one step.",
      "Pasted pages keep their comments, markup and working form fields; field names already in use get a _2 suffix. Copying respects a protected PDF’s permissions.",
    ],
  },
  {
    version: "2.11.0",
    date: "2026-10-09",
    notes: [
      "Password protection (lock button in the top bar): require a password to open the PDF, and/or limit printing, copying, commenting and editing with a separate permissions password. Files are encrypted with AES-256; replacing or removing protection is undoable.",
      "Protected PDFs open with their password (including Thai passwords), stay protected when saved, and their limits are honored: changes they don’t allow are blocked until you unlock them with the permissions password.",
      "Inserting pages from a password-protected PDF now asks for its password instead of refusing.",
    ],
  },
  {
    version: "2.10.1",
    date: "2026-10-09",
    notes: [
      "Faster undo and redo on large files: Margin now refreshes only the pages the edit touched, instead of re-reading every page for the comments list. On a 2.6 GB file, undoing a one-page edit takes about half a second instead of 2.5 seconds.",
      "Undoing a change to page order (inserting, deleting, moving or merging pages) still refreshes everything, since page numbers shift.",
    ],
  },
  {
    version: "2.10.0",
    date: "2026-10-09",
    notes: [
      "Much larger files: Margin now opens and edits PDFs up to 4 GB (tested at 2.6 GB), up from about 500 MB. The PDF engine reads the file in pieces as it needs them instead of keeping its own copy, and it lets go of pages you’ve scrolled past.",
      "Edits and undo stay quick on big files: each edit is added to the file as a small update (usually a few KB), and undo just steps back to an earlier point, without copying anything. On a 900 MB file an edit takes about a third of a second and undo about a quarter.",
      "Files over 600 MB are saved the way Acrobat’s Save does: the original with your changes added at the end. Smaller files are still fully rewritten. Redactions in a file over 600 MB can’t be saved, since removing the content needs a full rewrite; extract the pages first.",
    ],
  },
  {
    version: "2.9.1",
    date: "2026-10-09",
    notes: [
      "Faster edits on large files: undo steps now store only what changed (usually a few KB) instead of a full copy of the file. Each edit on a 100 MB file takes about half a second instead of over a second, and 40 undo steps no longer risk running the tab out of memory.",
      "The first edit after opening a large file takes a little longer while Margin prepares it. Undo history is also capped by memory, dropping the oldest steps first.",
      "Files too large for the browser’s PDF engine now say so instead of showing “Aborted”.",
    ],
  },
  {
    version: "2.9.0",
    date: "2026-10-08",
    notes: [
      "Signature fields: the Form field tool has a new Signature type. It saves as a real PDF signature field, so Acrobat and other apps offer to sign it, digital certificates included.",
      "In Margin, click Sign here on an empty signature field to put your drawn signature in it, fitted to the box. Signature fields survive moving, resizing, extracting and inserting pages.",
    ],
  },
  {
    version: "2.8.0",
    date: "2026-10-08",
    notes: [
      "Extracted and inserted pages keep working form fields: names, options, typed values, ticks and radio groups carry over, so the fields stay fillable in the new file.",
      "When inserted fields clash with names already in the document, they get a _2 suffix so they stay independent.",
    ],
  },
  {
    version: "2.7.0",
    date: "2026-10-08",
    notes: [
      "Font and size per selection: select words while editing and pick a font or size to change just those words; with nothing selected, the font and size apply to the whole block.",
      "Lines with larger text get taller automatically, and the bar shows the font and size of the selected words.",
    ],
  },
  {
    version: "2.6.0",
    date: "2026-10-08",
    notes: [
      "Replies on comments: every comment in the panel has a Reply link; replies show as a thread under it, can be edited or deleted, and are saved the standard way (Acrobat and other viewers show them as replies).",
      "Deleting a comment removes its replies too. Replies stay off the page itself.",
    ],
  },
  {
    version: "2.5.0",
    date: "2026-10-08",
    notes: [
      "Image tools in Move & resize: select a picture to rotate it left or right, flip it horizontally or vertically, crop it, or replace it with another file.",
      "Cropping trims the picture itself (the cut part leaves the file) and works on rotated pictures; Replace fits the new picture upright in the old one’s box. Rotate and flip also work on vector graphics.",
    ],
  },
  {
    version: "2.4.0",
    date: "2026-10-08",
    notes: [
      "Bulleted and numbered lists in text blocks: use the new list buttons while editing. Wrapped list items line up under their text, numbering counts automatically, and lists survive re-editing.",
    ],
  },
  {
    version: "2.3.0",
    date: "2026-10-08",
    notes: [
      "New Form field tool (F): add text fields, multi-line text, checkboxes, radio buttons, dropdowns and list boxes. Drag a box or click; name the field and, for choices, list the options.",
      "Radio buttons with the same group name work together, each with its own value. Click a field with the tool to rename it, change its options or delete it; move and resize fields in Move & resize.",
      "The tool bar on the left now scrolls when there are more tools than fit, on desktop and on phones.",
    ],
  },
  {
    version: "2.2.0",
    date: "2026-10-08",
    notes: [
      "New Redact tool (X): sweep across text or drag over an area to mark it, or mark every match of a word. Marks show as red outlines and nothing is removed until you apply.",
      "Apply removes the text, image pixels and drawings under the marks from the file (not just covered), plus comments and form fields mostly inside them, then covers the areas in black, white or nothing.",
    ],
  },
  {
    version: "2.1.0",
    date: "2026-10-08",
    notes: [
      "Flatten (top bar): draws comments, markup, shapes, stamps, text boxes and filled-in form fields into the page, so they look the same everywhere and can no longer be changed. Choose comments, form fields or both; links stay clickable; undo works until you close the file.",
    ],
  },
  {
    version: "2.0.0",
    date: "2026-10-08",
    notes: [
      "Mixed styles in one text block: select words and make them bold, italic, underlined, struck through or a different colour (Ctrl+B / I / U work too). Thai selections keep vowels and tone marks with their consonant.",
      "Paragraph reflow: Edit text now opens a whole paragraph of an existing PDF, and the text re-wraps as you edit. It uses the closest built-in font; a single line edited without style changes keeps its original font.",
      "Add text: drag across to set a width and the text wraps to it. Justify joins left, centre and right.",
      "In Move & resize, the side handles of wrapped text change its width and the text reflows; corners still scale it.",
      "Find & replace keeps the styles inside rich text blocks.",
    ],
  },
  {
    version: "1.16.0",
    date: "2026-10-08",
    notes: [
      "New Link tool (G): sweep across text (it snaps to the words) or drag a box, then link to a web address, an email, or a page in this document. Click a link with the tool to edit or remove it.",
      "With Select, clicking a link follows it: pages scroll into view, web links open in a new tab. Links can be moved and resized in Move & resize.",
    ],
  },
  {
    version: "1.15.0",
    date: "2026-10-08",
    notes: [
      "Find & replace (Ctrl+H, or the arrows button in the search box): replace the current match or every match, with Match case and Whole words. Thai works.",
      "Each changed line keeps its font, size, colour and position, like Edit text. Matches that cross a line break are skipped.",
    ],
  },
  {
    version: "1.14.0",
    date: "2026-10-08",
    notes: [
      "New Watermark & background (top bar): text (Thai works) or an image, with opacity, angle, size, over or behind the content, on all pages or a range, with a live preview.",
      "Optional page background colour. Applying again replaces the old watermark; Remove takes it out.",
    ],
  },
  {
    version: "1.13.0",
    date: "2026-10-08",
    notes: [
      "New Stamp tool (P): Approved, Rejected, Draft, Final, Confidential, For comment, Received, Paid, Void, Thai stamps (สำเนาถูกต้อง, อนุมัติ, ด่วน, ลับ) or your own text and colour.",
      "Optionally adds your name and the date and time under the stamp. Resize it from a corner in Move & resize.",
    ],
  },
  {
    version: "1.12.0",
    date: "2026-10-08",
    notes: [
      "New Text box & callout tool (B): drag a box and type, or switch to Callout, press on what to point at and drag to where the box goes. Text wraps by word, Thai included.",
      "Choose font, size, text colour, fill and border. Double-click a text box with Select to edit it, or restyle it from the tool bar.",
      "In Move & resize, resizing a text box re-wraps its text; a callout keeps pointing at its target, and its arrow tip has its own handle.",
    ],
  },
  {
    version: "1.11.0",
    date: "2026-10-08",
    notes: [
      "New Line & arrow tool (L): plain line, arrow or double arrow, in any colour and width. Hold Shift for 45° steps.",
      "In Move & resize, drag a line by its stroke, or drag either end to re-aim it.",
    ],
  },
  {
    version: "1.10.0",
    date: "2026-10-08",
    notes: [
      "Extract pages now takes a page range (like 1-3, 5, 8-) and can split into one PDF per page or a PDF every N pages; several files download together as a .zip.",
      "Optionally remove the extracted pages from the document afterwards (undoable).",
      "Fixed: extracting or inserting pages that contain form fields could produce a file other viewers flagged as damaged. Those fields now keep their look but are no longer fillable in the extracted copy.",
    ],
  },
  {
    version: "1.9.0",
    date: "2026-10-08",
    notes: [
      "New Crop pages tool (C): drag a rectangle, adjust its edges, then crop this page, the selected pages or every page.",
      "Uncrop restores a page to its full size; cropping only hides content, so nothing is lost.",
    ],
  },
  {
    version: "1.8.0",
    date: "2026-10-08",
    notes: [
      "New Image tool (I): click to place a picture at its natural size, or drag a box to size it. It then opens in Move & resize.",
      "Paste an image with Ctrl+V, or drop image files onto a page.",
      "Images become part of the page, so they look the same in every PDF viewer. Photos stay JPEG and large ones are scaled to 300 dpi to keep files small.",
    ],
  },
  {
    version: "1.7.0",
    date: "2026-10-08",
    notes: [
      "Picking the Signature tool asks which saved signature to place or lets you draw a new one.",
      "Keep up to six signatures, switch between them in the tool bar, and remove ones you no longer want.",
    ],
  },
  {
    version: "1.6.2",
    date: "2026-10-08",
    notes: [
      "Fixed: a placed signature faded out of its box when dragged; moving and resizing signatures now keeps the image in place.",
    ],
  },
  { version: "1.6.1", date: "2026-10-08", notes: ["Version number in the status bar, with this list of changes."] },
  {
    version: "1.6.0",
    date: "2026-10-08",
    notes: [
      "Move & resize tool (A): drag text, images and annotations, resize from handles, snap guides, arrow-key nudging.",
    ],
  },
  {
    version: "1.5.1",
    date: "2026-10-08",
    notes: ["Undo, redo and page operations keep your place instead of jumping to page 1."],
  },
  {
    version: "1.5.0",
    date: "2026-10-08",
    notes: [
      "Bold, italic, underline and strikethrough, alignment and line spacing for added and edited text.",
      "Real bold and italic font files for Sarabun, Kanit, Prompt, Bai Jamjuree, Chakra Petch and Poppins.",
    ],
  },
  { version: "1.4.2", date: "2026-10-08", notes: ["The insert slot between pages is a single + that opens a menu."] },
  { version: "1.4.1", date: "2026-10-08", notes: ["More space between page thumbnails."] },
  {
    version: "1.4.0",
    date: "2026-10-08",
    notes: [
      "Insert a blank page or pages from another PDF at any position in the page sidebar; drop PDFs between pages.",
    ],
  },
  { version: "1.3.0", date: "2026-10-08", notes: ["Live preview in the Header & footer dialog."] },
  { version: "1.2.0", date: "2026-10-08", notes: ["Images such as logos in header and footer positions."] },
  {
    version: "1.1.0",
    date: "2026-10-08",
    notes: ["Header & footer with page-number tokens, page ranges and Thai digits."],
  },
  { version: "1.0.2", date: "2026-10-08", notes: ["The tool bar no longer scrolls sideways."] },
  {
    version: "1.0.1",
    date: "2026-10-08",
    notes: ['The PDF engine and fonts are built into the page, fixing "Failed to fetch" on start.'],
  },
  {
    version: "1.0.0",
    date: "2026-10-08",
    notes: [
      "Rebuilt on PDFium with HarfBuzz Thai shaping: edit existing text, real annotations, forms, signatures and page management.",
    ],
  },
];
/** Current app version (matches the newest CHANGELOG entry). */
const VERSION = "2.61.0";

export { CHANGELOG, VERSION };
