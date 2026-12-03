# What a press does

This table is the agreed behaviour of a mouse (or pen) and a finger on the pages, tool by tool. Change it
first, then the code: every row is checked by `tests/e2e.mjs` (section AP), which reads this file and fails
for a row it has no check for.

How a press is read lives in one place, `src/ui/gesture.ts`:

- **click / tap**: lifted within 2 px (mouse) or 8 px (finger) of where it went down; a finger the browser
  took over to scroll is not a tap.
- **drag**: moved further than that. With a mouse it never scrolls. A finger drags only what it can drag
  (objects with Select, fields and links with their tools, the editor's grip, drawing tools); anywhere
  else it **swipes**, which scrolls the page.
- **long press**: a finger held still for 500 ms.
- **double click / double tap**: a second press within 450 ms and 6 px (mouse) or 24 px (finger).
- **two fingers** always pinch-zoom, and cancel whatever the first finger had started.

Things being used on a page (the text editor and its grip, the text box editor, form field controls) sit on
the page's `live` layer, which redraws never rebuild: a page redrawing while you type can't take the focus
or the keyboard away.

| ID | Tool | Input | Where | Gesture | Result |
|---|---|---|---|---|---|
| S-M1 | Select | mouse | object | click | selects it (frame with handles) |
| S-M2 | Select | mouse | object | drag | moves it |
| S-M3 | Select | mouse | text box | double click | edits its text |
| S-M4 | Select | mouse | page text | drag | selects the text |
| S-M5 | Select | mouse | page text | double click | switches to Text and edits that text |
| S-M6 | Select | mouse | empty space | drag | a selection box selects the objects in it |
| S-M7 | Select | mouse | empty space | click | clears the selection |
| S-F1 | Select | finger | object | tap | selects it |
| S-F2 | Select | finger | object | drag | moves it |
| S-F3 | Select | finger | object | long press | selects it and opens its menu |
| S-F4 | Select | finger | page text | swipe | scrolls; the selection stays |
| S-F5 | Select | finger | page text | long press | selects the word; dragging on extends it, without scrolling |
| S-F6 | Select | finger | page text | double tap | switches to Text and edits that text |
| S-F7 | Select | finger | markup on text | tap | selects the markup |
| S-F8 | Select | finger | markup on text | swipe | scrolls |
| S-F9 | Select | finger | empty space | tap | clears the selection |
| S-F10 | Select | finger | empty space | swipe | scrolls; the selection stays |
| S-F11 | Select | finger | form field | tap | focuses it; it keeps the focus (and the keyboard) when the window resizes and the page redraws |
| S-F12 | Select | finger | a drawing from the PDF (lines, shapes) | swipe | scrolls (a tap selects it; its frame then drags it) |
| T-M1 | Text | mouse | text | click | edits it |
| T-M2 | Text | mouse | text | drag | moves it |
| T-M3 | Text | mouse | empty space | click | starts new text |
| T-M4 | Text | mouse | empty space | drag | starts new text that wraps at the dragged width |
| T-M5 | Text | mouse | outside the editor | click | saves the edit |
| T-M6 | Text | mouse | the editor's width handle | drag | changes where the text wraps (a line from the PDF becomes a paragraph); saved with the edit |
| T-M7 | Text | mouse | a paragraph from the PDF | drag | moves the whole paragraph (one outline per paragraph, as a click edits it) |
| T-F1 | Text | finger | text | tap | edits it, with a grip beside it, and keeps the focus |
| T-F2 | Text | finger | text | swipe | scrolls |
| T-F3 | Text | finger | the editor's grip | drag | moves the text being edited (its old place is covered at once); saved with the edit, the cover going in the same step as the page is redrawn (never over the moved text, never showing the old) |
| T-F4 | Text | finger | outside the editor | tap | saves the edit |
| T-F5 | Text | finger | outside the editor | swipe | scrolls; the editor stays open |
| T-F6 | Text | finger | empty space | tap | starts new text |
| T-F7 | Text | finger | the editor's width handle | drag | changes where the text wraps (a line from the PDF becomes a paragraph); saved with the edit |
| F-M1 | Form field | mouse | field | click | opens its settings |
| F-M2 | Form field | mouse | field | drag | moves it |
| F-M3 | Form field | mouse | empty space | drag | draws a new field |
| F-F1 | Form field | finger | field | tap | opens its settings |
| F-F2 | Form field | finger | field | drag | moves it |
| F-F3 | Form field | finger | empty space | drag | draws a new field (the Form field and Link tools draw with a finger: they don't scroll) |
| L-M1 | Link | mouse | link | click | opens its settings |
| L-F1 | Link | finger | link | tap | opens its settings |
| D-M1 | Draw | mouse | anywhere | drag | draws a stroke |
| D-F1 | Draw | finger | anywhere | drag | draws a stroke, without scrolling |
| P-M1 | Note | mouse | anywhere | click | places a note, then hands over to Select with it selected |
| P-F1 | Note | finger | anywhere | tap | places a note, then hands over to Select with it selected |
| Z-F1 | any | two fingers | anywhere | pinch | zooms, and cancels what the first finger started |
| X-F1 | Pages sidebar | finger | page thumbnail | long press | opens the page menu |
