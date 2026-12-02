// Shared data shapes used across the engine and the UI. Coordinates are PDF user space (points, y up)
// unless a name says otherwise; "device"/"screen" boxes are CSS pixels with y down.

/** Rectangle in PDF space: left, right, top, bottom (t > b). */
export type Rect = { l: number; r: number; t: number; b: number };
/** Point in PDF space. */
export type Pt = { x: number; y: number };
/** Box in screen/device pixels (y down). */
export type Box = { x: number; y: number; w: number; h: number };
/** Colour as 0–255 red, green, blue, alpha. */
export type RGBA = [number, number, number, number];
/** A PDFium handle (FPDF_PAGE, FPDF_ANNOTATION, FPDF_PAGEOBJECT, …): a wasm pointer, 0 for none. */
export type Handle = number;
/** PDF matrix [a b c d e f]. */
export type Matrix = [number, number, number, number, number, number];

/** Line ending styles Margin draws. */
export type LineEnd = 'None' | 'OpenArrow' | 'ClosedArrow';

/** One annotation as listed by Doc.annots(). */
export type AnnotInfo = {
  index: number;
  subtype: number;
  rect: Rect;
  color: RGBA | null;
  contents: string;
  author: string;
  modified: string;
  isMargin: boolean;
  line?: [Pt, Pt];
  /** index of the annotation this one replies to */
  irt?: number;
  /** Margin text boxes: the box and the callout tip, if any */
  ft?: { box: Rect; tip?: Pt };
};

/** How an annotation is drawn: stroke width (pt), dashed or solid, interior fill, opacity 0–1, line arrowheads. */
export type AnnotStyle = { width: number; dashed: boolean; fill: RGBA | null; opacity: number; ends?: [LineEnd, LineEnd] };

/**
 * Border width (pt) of a Margin text box whose style has a border colour but no `borderWidth`: the width the
 * text box editor gives new boxes and the one Doc.readFreeText falls back to.
 */
export const DEFAULT_FT_BORDER_WIDTH = 1;

/** Style of a Margin text box / callout. */
export type FreeTextStyle = {
  fontKey: string;
  size: number;
  color: RGBA;
  fill: RGBA | null;
  border: RGBA | null;
  /** border width in points when `border` is set; 1 when missing (DEFAULT_FT_BORDER_WIDTH in engine/text) */
  borderWidth?: number;
  /** bold / italic text (kept from text box comments made in other apps; Margin's ribbon doesn't set them) */
  bold?: boolean;
  italic?: boolean;
  /** paragraph alignment (left when missing) */
  align?: "left" | "center" | "right";
  [k: string]: unknown;
};
/** A styled run of a text box (the same as a rich-text run, engine/richtext: b i u s flags, colour, font, size). */
export type FreeTextRun = { t: string; b?: boolean; i?: boolean; u?: boolean; s?: boolean; c?: string; f?: string; z?: number };
/** A Margin text box / callout as stored in its /MarginFT entry plus its /Contents. */
export type FreeTextData = {
  box: Rect;
  tip?: Pt;
  /** plain text (/Contents) */
  text: string;
  style: FreeTextStyle;
  /** paragraphs of styled runs (Margin's own boxes; the plain `text` when missing) */
  paras?: FreeTextRun[][];
  /** rich text of a box made in another app (/RC, XHTML), until Margin rewrites it as `paras` */
  rc?: string;
  [k: string]: unknown;
};

/** Pixels or a JPEG file for an image object. */
export type ImageSrc = { jpeg: Uint8Array } | { rgba: Uint8ClampedArray | Uint8Array; w: number; h: number };

/** Annotations and images as plain data (copy & paste between pages, documents and windows). */
export type ClipAnnot = {
  t: 'annot';
  subtype: number;
  rect: Rect;
  color: RGBA | null;
  contents: string;
  style: AnnotStyle;
  line?: [Pt, Pt];
  ink?: number[][];
  ap?: string;
  images?: { m: Matrix; rgba: Uint8ClampedArray; w: number; h: number }[];
};
/** `pdf`: a graphic (form XObject) as a one-page PDF holding only it, at its place on the page it came from. */
/**
 * `field`: a form field as Margin would create it (its kind, name, choices, a radio button's value, text size);
 * `link`: a link to a web address or a page.
 */
export type ClipObj = ClipAnnot | { t: 'ft'; data: FreeTextData } | { t: 'img'; m: Matrix; src: ImageSrc } | { t: 'pdf'; pdf: Uint8Array }
  | { t: 'field'; kind: 'text' | 'multiline' | 'signature' | 'checkbox' | 'radio' | 'dropdown' | 'list'; rect: Rect; name: string; options?: string[]; onValue?: string; size?: number }
  | { t: 'link'; rect: Rect; uri?: string; page?: number }
  /** text: its rich text (richtext.ts RichText; the PDF's own text as the editor would open it) */
  | { t: 'text'; rt: { bm: number[]; [k: string]: unknown } };

/** A bookmark (outline item). `path` is its position as child indices from the root. */
export type Bookmark = { title: string; page: number; top: number | null; uri: string | null; path: number[]; children: Bookmark[] };
