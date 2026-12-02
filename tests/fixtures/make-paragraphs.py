"""Builds paragraphs.pdf: text laid out by a word processor (ReportLab), for paragraph detection tests.
Two paragraphs back to back, a justified one, a double-spaced one, a bulleted list and a two-column table.
Run: python3 tests/fixtures/make-paragraphs.py (needs reportlab)."""
from pathlib import Path
from reportlab.lib.pagesizes import letter
from reportlab.platypus import Paragraph, Spacer, Table, ListFlowable, ListItem, Frame, PageTemplate, BaseDocTemplate
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_JUSTIFY

ss = getSampleStyleSheet()
body = ParagraphStyle('b', parent=ss['BodyText'], fontName='Helvetica', fontSize=11, leading=14)
just = ParagraphStyle('j', parent=body, alignment=TA_JUSTIFY)
dbl = ParagraphStyle('d', parent=body, leading=22)
one = "Margin edits PDFs in the browser. When a document comes from a word processor, its paragraphs arrive as separate lines, and an editor has to work out which lines belong together before it can rewrap them as you type."
two = "The second paragraph follows straight after the first one with the same font and the same left edge, so only the short last line of the first paragraph and the spacing tell them apart from each other."
doc = BaseDocTemplate(str(Path(__file__).with_name('paragraphs.pdf')), pagesize=letter)
w, h = letter
doc.addPageTemplates([PageTemplate(id='one', frames=[Frame(72, 72, w - 144, h - 144)])])
doc.build([
    Paragraph(one, body), Paragraph(two, body), Spacer(1, 10), Paragraph(one, just), Spacer(1, 10), Paragraph(two, dbl), Spacer(1, 10),
    ListFlowable([ListItem(Paragraph("First point of a bulleted list that is long enough to wrap onto a second line here.", body)),
                  ListItem(Paragraph("Second point, short.", body)), ListItem(Paragraph("Third point.", body))], bulletType='bullet'),
    Spacer(1, 10), Table([["Name", "Amon"], ["Email", "amon@example.com"], ["Plan", "Team"], ["Seats", "12"]], colWidths=[100, 200]),
])
