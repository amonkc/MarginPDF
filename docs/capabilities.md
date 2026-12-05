# What Margin can do

The agreed list of everything Margin can do, and how. Change it first, then the code, like
[gestures.md](gestures.md) (how presses and taps are read), which this complements. `tests/e2e.mjs` checks it:
section AS tries every cell of table 1 and section AT finds every entry of table 2 on a desktop and on a phone,
and both fail for a row they have no check for.

Marks: **✓** works · **—** not supported, on purpose (the note says why) · **✗** missing: a gap still to fix or
to declare on purpose. A ✗ is checked like a —, so fixing one means changing its cell.

## 1. Things on a page × what you can do with them

With a mouse and keyboard, in the tool named (Select unless noted). *Restyle* is what the ribbon offers while it is
selected (checked for the things worked with Select). The PDF's own text (its lines and the
paragraphs they form) and Margin's paragraphs are worked with the Text tool, form fields with the Form field tool
and links with the Link tool; everything else with Select.

| Thing | Tool | Click | Drag | Resize | Edit | Restyle | Arrow keys | Delete key | Copy | Duplicate | Right-click |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PDF line | Text | edits it; Esc selects it instead | ✓ | ✓ width handle | ✓ | ✓ while editing | ✓ | ✓ | ✓ as Margin text | ✓ | ✓ edit, copy, duplicate, delete |
| PDF paragraph | Text | edits it; Esc selects it instead | ✓ | ✓ width handle | ✓ | ✓ while editing | ✓ | ✓ | ✓ as Margin text | ✓ | ✓ edit, copy, duplicate, delete |
| Margin paragraph | Text | edits it; Esc selects it instead | ✓ | ✓ width handle | ✓ | ✓ while editing | ✓ | ✓ | ✓ | ✓ | ✓ edit, copy, duplicate, delete |
| Text box | Select | selects | ✓ | ✓ | ✓ double-click | ✓ font, size, bold, italic, alignment, colour, fill, border | ✓ | ✓ | ✓ | ✓ | ✓ |
| Callout | Select | selects | ✓ | ✓ (tip: its own handle) | ✓ double-click | ✓ font, size, bold, italic, alignment, colour, fill, border | ✓ | ✓ | ✓ | ✓ | ✓ |
| Note | Select | selects | ✓ | — fixed-size icon | ✓ comment | ✓ colour | ✓ | ✓ | ✓ | ✓ | ✓ |
| Highlight | Select | selects | — stays on its text | — | ✓ comment | ✓ colour, opacity | — | ✓ | — tied to its text | — | ✓ |
| Underline | Select | selects | — stays on its text | — | ✓ comment | ✓ colour, opacity | — | ✓ | — tied to its text | — | ✓ |
| Strikeout | Select | selects | — stays on its text | — | ✓ comment | ✓ colour, opacity | — | ✓ | — tied to its text | — | ✓ |
| Redaction mark | Select | selects | — stays on what it marks | — | ✓ comment | ✓ colour | — | ✓ | — | — | ✓ |
| Rectangle | Select | selects | ✓ | ✓ | ✓ comment | ✓ outline, fill, width, dash, opacity | ✓ | ✓ | ✓ | ✓ | ✓ |
| Ellipse | Select | selects | ✓ | ✓ | ✓ comment | ✓ outline, fill, width, dash, opacity | ✓ | ✓ | ✓ | ✓ | ✓ |
| Line / arrow | Select | selects | ✓ | ✓ end handles | ✓ comment | ✓ colour, width, dash, arrowheads, opacity | ✓ | ✓ | ✓ | ✓ | ✓ |
| Drawing (ink) | Select | selects | ✓ | ✓ | ✓ comment | ✓ colour, width, dash, opacity | ✓ | ✓ | ✓ | ✓ | ✓ |
| Stamp | Select | selects | ✓ | ✓ | ✓ comment | ✓ stamp (another one, in the same place and size) | ✓ | ✓ | ✓ | ✓ | ✓ |
| Signature | Select | selects | ✓ | ✓ | ✓ comment | — | ✓ | ✓ | ✓ | ✓ | ✓ |
| Image | Select | selects | ✓ | ✓ | — | ✓ rotate, flip, crop, replace, align, order | ✓ | ✓ | ✓ | ✓ | ✓ |
| Graphic from the PDF | Select | selects | ✓ | ✓ | — | ✓ rotate, flip, align, order | ✓ | ✓ | ✓ | ✓ | ✓ |
| Form field | Form field | opens its settings | ✓ | ✓ | ✓ settings | ✓ settings | ✓ | ✓ | ✓ | ✓ | ✓ settings, copy, duplicate, delete |
| Link | Link | opens its settings | ✓ | ✓ | ✓ settings | — | ✓ | ✓ | ✓ | ✓ | ✓ open, copy address, copy, duplicate, settings, remove |
| Drawing from the PDF (lines, shapes) | Select | selects | ✓ | ✓ | — | ✓ rotate, flip, align, order | ✓ | ✓ | ✓ | ✓ | ✓ |

Across the whole table:
- Several things selected together: drag, arrow keys, Delete, Copy and Duplicate act on all of them, and Match
  width, height or size resizes text boxes and lines too (notes keep their fixed size).
- Text in the Text tool: a click edits it; Esc then drops the changes and leaves it selected, for the arrow keys,
  Delete, Ctrl+C and Ctrl+D (Esc again lets go). Copied text from the PDF is pasted as Margin text, in the closest
  font, like text you edit.
- Copying or duplicating something that can't be says what it is ("Redaction marks can't be copied"); for markup,
  that it belongs to its text. A copied form field gets a name of its own ("Email" → "Email 2"); a radio button
  joins its group with a value of its own. A graphic is copied as it is drawn (a one-page PDF on the clipboard), so it pastes into
  another document or window unchanged.
- Right-click on empty space with the Text, Form field or Link tool opens the page menu, as with Select.
- A drawing from the PDF is the lines and shapes in the page's content whose ink touches, as one thing (a table's
  rules, a logo of many shapes); it is picked only on its lines or fill, so a click inside a box or a table cell
  still selects text or starts a selection box. Shapes covering nearly the whole page (backgrounds) are left out, and so are all of them on a page of thousands
  (a plan, a map, text drawn as outlines).
  With a finger, a tap selects it and its frame then drags it (a swipe on it scrolls).
- With a finger (see gestures.md): a tap selects (or edits text, or opens a field's or link's settings); a drag
  moves what a finger can drag (not markup, which scrolls), text moves with the editor's grip and rewraps with its
  width handle; a long press opens the right-click menu, which stays open when the finger lifts (checked on a real
  phone; the desktop emulator's synthetic touches can close it, so don't trust it there).

## 2. Everything else

Where to find each feature on a desktop and on a phone. *Rail* is the tool column on a desktop and the bottom bar
on a phone, *bar* the top bar, *status* the status bar along the bottom (desktop), *File*, *Document*, *Pages* and
*Tools* the top bar's menus (desktop), *more* the phone's ☰ sheet, *pages* the pages sidebar, *right-click* /
*long press* the menu on a page or thumbnail. On a phone every menu opens as a sheet from the bottom of the screen
(rows a finger can hit, no keyboard shortcuts, scrolls when it is taller than the screen).

The rail groups Highlight, Underline and Strikeout as *Mark up*, and Line & arrow, Rectangle and Ellipse as
*Shapes*: the group's button picks the one used last, and the tool options switch between them. Their keys
(H, U, K, L, R, O) still pick each one.

| Feature | Desktop | Phone |
|---|---|---|
| Open a PDF or images (images become pages) | File: Open a PDF or images… | more: Open |
| Save a copy | bar: Save a copy (Ctrl+S) | bar: Save a copy (Ctrl+S) |
| Print | File: Print… | more: Print… |
| Undo / redo | bar: Undo, Redo | bar: Undo, Redo |
| Find | bar: search box | bar: Find in document |
| Find next / previous | bar: Next match, Previous match | bar: Next match, Previous match (once a search has matches) |
| Replace | bar: Find and replace | more: Find and replace |
| Zoom | status: Zoom in, Zoom out, Zoom, Fit width | pinch |
| Pages sidebar | bar: Hide pages | rail: Pages |
| Comments panel | bar: Hide comments | more: Comments |
| Bookmarks | pages: Bookmarks | pages: Bookmarks |
| Every page tool (Select … Crop pages) | rail | rail: All tools |
| Insert a blank page | pages: Insert blank page after | pages: Insert blank page after |
| Insert pages from files | Pages: Insert pages from PDF or images… | more: Insert pages from PDF or images… |
| Replace pages | Pages: Replace pages… | more: Replace pages… |
| Copy and paste pages | pages: Copy selected pages, Paste copied pages | pages: Copy selected pages, Paste copied pages |
| Extract or split pages | Pages: Extract or split pages… | pages: Extract or split pages |
| Rotate or delete a page | pages: Rotate left, Rotate right, Delete | pages: Rotate left, Rotate right, Delete |
| Reorder pages | pages: drag a thumbnail | pages: drag a thumbnail |
| Scan with the camera | Tools: Scan with camera… | more: Scan |
| Recognise text (OCR) | Tools: Recognise text (OCR)… | more: Recognise text (OCR)… |
| Compare with another PDF | Tools: Compare with another PDF… | more: Compare with another PDF… |
| Detect form fields | Tools: Detect form fields… | more: Detect form fields… |
| Export pages as images | File: Export pages as images… | more: Export pages as images… |
| Save all images | File: Save all images… | more: Save all images… |
| Save as Markdown or text | File: Save as Markdown or text… | more: Save as Markdown or text… |
| Save a repaired copy | File: Save a repaired copy | more: Save a repaired copy |
| Compress | File: Compress… | more: Compress… |
| Check spelling | Document: Check spelling… | more: Check spelling… |
| Password protection | Document: Password protection… | more: Password protection… |
| Watermark and background | Document: Watermark and background… | more: Watermark and background… |
| Header and footer | Document: Header and footer… | more: Header and footer… |
| Flatten | Document: Flatten… | more: Flatten… |
| What's new and open-source licences | status: What's new | more: What’s new and licences… |
| Source code | status: Source code on GitHub | more: Source code on GitHub |
| Keep unsaved work through a refresh | automatic | automatic |
| Notice a new version | automatic | automatic |
