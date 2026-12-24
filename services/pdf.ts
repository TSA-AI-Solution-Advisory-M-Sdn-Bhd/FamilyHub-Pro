// A small PDF writer: text, lines and boxes on A4 pages. Enough for the tax
// worksheet and the meeting notes without adding a PDF library to the app.

const WIDTH = 595.28;
const HEIGHT = 841.89;

// Widths of Helvetica's characters 32 to 126, in 1/1000 of the font size
const WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556,
  556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
// Characters outside Latin-1 that the built-in fonts have, at their WinAnsi codes
const EXTRA: Record<string, number> = { '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '–': 0x96, '—': 0x97, '…': 0x85, '€': 0x80 };

const encode = (text: string): string | null => {
  let out = '';
  for (const char of text) {
    const code = EXTRA[char] ?? char.codePointAt(0)!;
    if (code < 32 || code > 255 || (code > 126 && code < 160 && !EXTRA[char])) return null;
    out += String.fromCharCode(code);
  }
  return out;
};

export const textWidth = (text: string, size: number, bold = false) =>
  [...text].reduce((sum, char) => sum + (WIDTHS[char.codePointAt(0)! - 32] ?? (char.codePointAt(0)! > 0x2e80 ? 1000 : 556)), 0) / 1000 * size * (bold ? 1.06 : 1);

export interface TextOptions { size?: number; bold?: boolean; gray?: number; align?: 'left' | 'right' }

export class Pdf {
  private pages: string[][] = [];
  private images: { width: number; height: number; data: string }[] = [];

  addPage() { this.pages.push([]); }
  get pageCount() { return this.pages.length; }

  private draw(command: string, page = this.pages.length - 1) { this.pages[page].push(command); }

  /** x and y are in points from the top left corner; y is the text's baseline. Digits are as wide in bold as in regular. */
  text(x: number, y: number, text: string, { size = 9, bold = false, gray = 0.1, align = 'left' }: TextOptions = {}, page?: number) {
    const left = align === 'right' ? x - textWidth(text, size, bold && /[a-z]/.test(text)) : x;
    const encoded = encode(text);
    if (encoded === null) return this.textAsImage(left, y, text, size, bold, page);
    const escaped = encoded.replace(/[\\()]/g, char => `\\${char}`);
    this.draw(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${gray} g ${left.toFixed(2)} ${(HEIGHT - y).toFixed(2)} Td (${escaped}) Tj ET`, page);
  }

  // The built-in fonts only cover Western European letters. Chinese, Tamil and
  // so on are drawn by the browser and placed as a picture.
  private textAsImage(x: number, y: number, text: string, size: number, bold: boolean, page?: number) {
    const scale = 4;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const font = `${bold ? 'bold ' : ''}${size * scale}px "Noto Sans SC", system-ui, sans-serif`;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) || 1;
    canvas.height = Math.ceil(size * scale * 1.4);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = font; // Resizing a canvas resets its settings
    ctx.fillStyle = '#1a1a1a';
    ctx.fillText(text, 0, size * scale * 1.05);
    this.images.push({ width: canvas.width, height: canvas.height, data: atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]) });
    const [width, height] = [canvas.width / scale, canvas.height / scale];
    this.draw(`q ${width.toFixed(2)} 0 0 ${height.toFixed(2)} ${x.toFixed(2)} ${(HEIGHT - y - size * 0.35).toFixed(2)} cm /I${this.images.length} Do Q`, page);
  }

  line(x1: number, y1: number, x2: number, y2: number, gray = 0.8) {
    this.draw(`${gray} G 0.5 w ${x1} ${(HEIGHT - y1).toFixed(2)} m ${x2} ${(HEIGHT - y2).toFixed(2)} l S`);
  }

  box(x: number, y: number, width: number, height: number, gray: number) {
    this.draw(`${gray} g ${x} ${(HEIGHT - y - height).toFixed(2)} ${width} ${height} re f`);
  }

  toBytes(title: string): Uint8Array {
    const objects: string[] = [];
    const add = (body: string) => objects.push(body); // Returns the object's number
    const stream = (dictionary: string, data: string) => `<< ${dictionary} /Length ${data.length} >>\nstream\n${data}\nendstream`;

    add('<< /Type /Catalog /Pages 2 0 R >>');
    add(''); // Pages: filled in below, when the page numbers are known
    const regular = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const bold = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const images = this.images.map(image => add(stream(
      `/Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, image.data)));
    const xObjects = images.map((number, i) => `/I${i + 1} ${number} 0 R`).join(' ');
    const pages = this.pages.map(commands => {
      const content = add(stream('', commands.join('\n')));
      return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${HEIGHT}] /Contents ${content} 0 R /Resources << /Font << /F1 ${regular} 0 R /F2 ${bold} 0 R >> /XObject << ${xObjects} >> >> >>`);
    });
    objects[1] = `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map(number => `${number} 0 R`).join(' ')}] >>`;
    const info = add(`<< /Title (${encode(title)?.replace(/[\\()]/g, char => `\\${char}`) ?? ''}) /Producer (FamilyHub) >>`);

    let file = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    const offsets = objects.map((body, i) => {
      const offset = file.length;
      file += `${i + 1} 0 obj\n${body}\nendobj\n`;
      return offset;
    });
    const xref = file.length;
    file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`;
    file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return Uint8Array.from(file, char => char.charCodeAt(0));
  }
}

/** Breaks text into lines that fit the width */
const wrap = (text: string, size: number, width: number, bold = false) => {
  const lines = [''];
  // Chinese and similar scripts have no spaces, so they may break anywhere
  for (const word of text.match(/[\u2e80-\uffef]|[^\s\u2e80-\uffef]+\s*|\s+/g) ?? []) {
    const longer = lines[lines.length - 1] + word;
    if (lines[lines.length - 1] && textWidth(longer.trimEnd(), size, bold) > width) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines.map(line => line.trimEnd());
};

export interface Cell extends TextOptions {
  text: string;
  /** Distance from the left margin. Right-aligned cells end at the right margin unless this is set. */
  x?: number;
  width?: number;
}

/** Adds text from top to bottom and starts a new page when one is full */
export class PdfSheet extends Pdf {
  static readonly LEFT = 48;
  static readonly RIGHT = 547;
  y = 0;

  constructor(title: string) {
    super();
    this.newPage();
    this.text(PdfSheet.LEFT, this.y, title, { size: 16, bold: true });
    this.y += 18;
  }

  newPage() { this.addPage(); this.y = 56; }

  /** Starts a new page unless this height still fits */
  room(height: number) { if (this.y + height > 785) this.newPage(); }

  heading(text: string) {
    this.room(60);
    this.y += 22;
    this.text(PdfSheet.LEFT, this.y, text, { size: 12, bold: true });
    this.y += 8;
  }

  paragraph(text: string, { size = 9, gray = 0.35, bold = false }: TextOptions = {}) {
    text.split('\n').forEach(part => wrap(part, size, PdfSheet.RIGHT - PdfSheet.LEFT, bold).forEach(line => {
      this.room(13);
      this.text(PdfSheet.LEFT, this.y, line, { size, gray, bold });
      this.y += size * 1.4;
    }));
  }

  /** One table row with a line under it */
  row(cells: Cell[], shaded = false) {
    const lines = cells.map(cell => (cell.width ? wrap(cell.text, cell.size ?? 9, cell.width, cell.bold) : [cell.text]));
    const height = Math.max(...lines.map(list => list.length)) * 11 + 5;
    const { LEFT, RIGHT } = PdfSheet;
    this.room(height);
    if (shaded) this.box(LEFT, this.y, RIGHT - LEFT, height, 0.94);
    cells.forEach(({ x, text: _, width, ...options }, i) => {
      const at = LEFT + (x ?? (options.align === 'right' ? RIGHT - LEFT - 6 : 4));
      lines[i].forEach((line, n) => this.text(at, this.y + 11 + n * 11, line, options));
    });
    this.y += height;
    this.line(LEFT, this.y, RIGHT, this.y, 0.88);
  }

  /** Call last: writes the note and page number on every page */
  footer(note: string) {
    for (let page = 0; page < this.pageCount; page++) {
      this.text(PdfSheet.LEFT, 815, note, { size: 7.5, gray: 0.5 }, page);
      this.text(PdfSheet.RIGHT, 815, `${page + 1} / ${this.pageCount}`, { size: 7.5, gray: 0.5, align: 'right' }, page);
    }
  }
}
