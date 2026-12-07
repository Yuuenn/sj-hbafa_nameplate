import { PDFDocument, PDFFont, PDFImage, PDFPage, clip, concatTransformationMatrix, degrees, endPath, popGraphicsState, pushGraphicsState, rectangle, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { loadSimSun } from './localFont';
import { DEFAULT_NAMEPLATE_OPTIONS, NameplateOptions } from './nameplateOptions';

const PT_PER_TWIP = 1 / 20;
const PT_PER_MM = 72 / 25.4;
const TEXT_SAFE_MARGIN = 5 * PT_PER_MM;
const layout = { pageWidth: 11906 * PT_PER_TWIP, pageHeight: 16838 * PT_PER_TWIP, left: 227 * PT_PER_TWIP, right: 159 * PT_PER_TWIP, tableWidth: 11223 * PT_PER_TWIP, tableTop: 1058 * PT_PER_TWIP, rowHeight: 5328 * PT_PER_TWIP, textWidth: 428.55, textHeight: 186 };

interface FontMetrics {
  unitsPerEm: number;
  layout(text: string): {
    glyphs: Array<{ bbox: { minX: number; minY: number; maxX: number; maxY: number } }>;
    positions: Array<{ xAdvance: number; xOffset: number; yOffset: number }>;
  };
}

export async function renderNameplates(names: string[], options: NameplateOptions = DEFAULT_NAMEPLATE_OPTIONS): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const fontBytes = await loadSimSun();
  const metrics = fontkit.create(new Uint8Array(fontBytes)) as FontMetrics;
  const font = await pdf.embedFont(fontBytes, { subset: true });
  const backgroundBytes = options.backgroundEnabled ? options.background?.bytes ?? await loadBackground() : undefined;
  const background = backgroundBytes ? await pdf.embedJpg(backgroundBytes) : undefined;
  for (const name of names.map(value => value.trim()).filter(Boolean)) {
    const page = pdf.addPage([layout.pageWidth, layout.pageHeight]);
    const left = layout.left + (layout.pageWidth - layout.left - layout.right - layout.tableWidth) / 2;
    const top = layout.pageHeight - layout.tableTop;
    const bottom = top - layout.rowHeight * 2;
    const textOffsetY = getTextOffsetY(options.textScale, options.textVerticalPosition);
    if (background) drawBackgrounds(page, background, left, bottom, options.backgroundScale);
    page.drawRectangle({ x: left, y: bottom, width: layout.tableWidth, height: layout.rowHeight * 2, borderColor: rgb(0, 0, 0), borderWidth: 1 });
    page.drawLine({ start: { x: left, y: top - layout.rowHeight }, end: { x: left + layout.tableWidth, y: top - layout.rowHeight }, thickness: 1, color: rgb(0, 0, 0) });
    drawCentered(page, font, metrics, name, left + layout.tableWidth / 2, top - layout.rowHeight / 2 - textOffsetY, options.textScale, 180);
    drawCentered(page, font, metrics, name, left + layout.tableWidth / 2, top - layout.rowHeight * 1.5 + textOffsetY, options.textScale, 0);
  }
  return pdf.save();
}

function getTextOffsetY(textScale: number, position: number): number {
  const textHeight = layout.textHeight * textScale;
  const maximumOffset = Math.max(0, (layout.rowHeight - textHeight) / 2 - TEXT_SAFE_MARGIN);
  return maximumOffset * Math.max(-1, Math.min(1, position));
}

async function loadBackground(): Promise<ArrayBuffer> {
  const response = await fetch(`${import.meta.env.BASE_URL}images/nameplate-background.jpg`);
  if (!response.ok) throw new Error('桌签背景图片加载失败');
  return response.arrayBuffer();
}

function drawBackgrounds(page: PDFPage, background: PDFImage, left: number, bottom: number, scale: number): void {
  const centerX = left + layout.tableWidth / 2;
  drawClippedImage(page, background, left, bottom, centerX, bottom + layout.rowHeight / 2, scale, 0);
  drawClippedImage(page, background, left, bottom + layout.rowHeight, centerX, bottom + layout.rowHeight * 1.5, scale, 180);
}

function drawClippedImage(page: PDFPage, image: PDFImage, frameLeft: number, frameBottom: number, centerX: number, centerY: number, scale: number, rotation: number): void {
  const width = layout.tableWidth * scale;
  const height = layout.rowHeight * scale;
  const upsideDown = Math.abs(rotation % 360) === 180;
  page.pushOperators(pushGraphicsState(), rectangle(frameLeft, frameBottom, layout.tableWidth, layout.rowHeight), clip(), endPath());
  page.drawImage(image, {
    x: upsideDown ? centerX + width / 2 : centerX - width / 2,
    y: upsideDown ? centerY + height / 2 : centerY - height / 2,
    width,
    height,
    rotate: degrees(rotation),
  });
  page.pushOperators(popGraphicsState());
}

function drawCentered(page: PDFPage, font: PDFFont, metrics: FontMetrics, text: string, centerX: number, centerY: number, textScale: number, rotation: number): void {
  const bounds = getTextBounds(metrics, text);
  const measurementSize = metrics.unitsPerEm;
  const textWidth = layout.textWidth * textScale;
  const textHeight = layout.textHeight * textScale;
  const scaleX = textWidth / (bounds.maxX - bounds.minX);
  const scaleY = textHeight / (bounds.maxY - bounds.minY);
  const upsideDown = Math.abs(rotation % 360) === 180;
  const left = centerX - textWidth / 2;
  const right = centerX + textWidth / 2;
  const bottom = centerY - textHeight / 2;
  const top = centerY + textHeight / 2;
  const matrix = upsideDown
    ? [-scaleX, 0, 0, -scaleY, right + scaleX * bounds.minX, top + scaleY * bounds.minY]
    : [scaleX, 0, 0, scaleY, left - scaleX * bounds.minX, bottom - scaleY * bounds.minY];

  page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...matrix as [number, number, number, number, number, number]));
  page.drawText(text, { x: 0, y: 0, size: measurementSize, font, color: rgb(0, 0, 0) });
  page.pushOperators(popGraphicsState());
}

function getTextBounds(font: FontMetrics, text: string): { minX: number; minY: number; maxX: number; maxY: number } {
  const run = font.layout(text);
  let cursorX = 0;
  let minX = Number.POSITIVE_INFINITY, minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY, maxY = Number.NEGATIVE_INFINITY;
  run.glyphs.forEach((glyph, index) => {
    const position = run.positions[index];
    if (!position) return;
    minX = Math.min(minX, cursorX + position.xOffset + glyph.bbox.minX);
    maxX = Math.max(maxX, cursorX + position.xOffset + glyph.bbox.maxX);
    minY = Math.min(minY, position.yOffset + glyph.bbox.minY);
    maxY = Math.max(maxY, position.yOffset + glyph.bbox.maxY);
    cursorX += position.xAdvance;
  });
  if (!Number.isFinite(minX) || maxX <= minX || maxY <= minY) throw new Error(`无法计算“${text}”的宋体字形边界`);
  return { minX, minY, maxX, maxY };
}
