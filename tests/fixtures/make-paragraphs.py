"""Builds paragraphs.pdf: text laid out by a word processor (ReportLab), for paragraph detection tests.
Page 1: two paragraphs back to back, a justified one, a double-spaced one, a bulleted list and a two-column table.
Page 2: drawing in the page content (a rectangle, a line, a filled square) and a reusable graphic (form XObject).
Run: python3 tests/fixtures/make-paragraphs.py (needs reportlab)."""
from pathlib import Path
from reportlab.lib.pagesizes import letter
from reportlab.platypus import PageBreak, Flowable, Paragraph, Spacer, Table, ListFlowable, ListItem, Frame, PageTemplate, BaseDocTemplate
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_JUSTIFY

ss = getSampleStyleSheet()
body = ParagraphStyle('b', parent=ss['BodyText'], fontName='Helvetica', fontSize=11, leading=14)
just = ParagraphStyle('j', parent=body, alignment=TA_JUSTIFY)
dbl = ParagraphStyle('d', parent=body, leading=22)
one = "Margin edits PDFs in the browser. When a document comes from a word processor, its paragraphs arrive as separate lines, and an editor has to work out which lines belong together before it can rewrap them as you type."
two = "The second paragraph follows straight after the first one with the same font and the same left edge, so only the short last line of the first paragraph and the spacing tell them apart from each other."
class Drawing(Flowable):
    """Vector shapes in the page content, and a small logo drawn once as a form XObject."""
    def wrap(self, aw, ah):
        return aw, 300
    def draw(self):
        c = self.canv
        c.setStrokeColorRGB(0.2, 0.3, 0.8); c.setLineWidth(2); c.rect(0, 200, 150, 80)
        c.line(180, 200, 330, 280)
        c.setFillColorRGB(0.9, 0.4, 0.2); c.rect(360, 210, 60, 60, fill=1, stroke=0)
        c.beginForm('logo'); c.setFillColorRGB(0.1, 0.5, 0.3); c.circle(30, 30, 28, fill=1, stroke=0); c.setFillColorRGB(1, 1, 1); c.setFont('Helvetica-Bold', 22); c.drawCentredString(30, 22, 'M'); c.endForm()
        c.saveState(); c.translate(0, 60); c.doForm('logo'); c.restoreState()


doc = BaseDocTemplate(str(Path(__file__).with_name('paragraphs.pdf')), pagesize=letter)
w, h = letter
doc.addPageTemplates([PageTemplate(id='one', frames=[Frame(72, 72, w - 144, h - 144)])])
doc.build([
    Paragraph(one, body), Paragraph(two, body), Spacer(1, 10), Paragraph(one, just), Spacer(1, 10), Paragraph(two, dbl), Spacer(1, 10),
    ListFlowable([ListItem(Paragraph("First point of a bulleted list that is long enough to wrap onto a second line here.", body)),
                  ListItem(Paragraph("Second point, short.", body)), ListItem(Paragraph("Third point.", body))], bulletType='bullet'),
    Spacer(1, 10), Table([["Name", "Amon"], ["Email", "amon@example.com"], ["Plan", "Team"], ["Seats", "12"]], colWidths=[100, 200]),
    PageBreak(), Drawing(),
])
