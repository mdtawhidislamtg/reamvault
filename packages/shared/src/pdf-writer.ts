import type { Orientation, PageSize, PdfSettings } from './types';

// Standard page dimensions in PostScript points (72 pt = 1 inch)
const PAGE_SIZES_PT: Record<PageSize, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
  Legal: [612, 1008],
  A3: [841.89, 1190.55],
  A5: [419.53, 595.28],
};

function sanitizePdfText(input: string): string {
  return input
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export interface PdfPageInput {
  title: string;
  lines: string[];
}

/**
 * Zero-dependency clean-room PDF 1.4 generator producing valid, watermark-free PDFs
 * honoring page size, orientation, margins, and optional page numbering.
 */
export function buildCleanPdfBytes(
  pages: PdfPageInput[],
  settings: PdfSettings,
  documentTitle = 'DocScanner Export',
): Uint8Array {
  const safePages = pages.length > 0 ? pages : [{ title: documentTitle, lines: ['Empty document'] }];
  const [baseW, baseH] = PAGE_SIZES_PT[settings.page_size] ?? PAGE_SIZES_PT.A4;
  const isLandscape = settings.orientation === 'landscape';
  const pageW = isLandscape ? baseH : baseW;
  const pageH = isLandscape ? baseW : baseH;
  const marginPt = Math.max(12, Math.min(72, settings.margin_mm * 2.8346));

  // Object numbering:
  // 1: Catalog
  // 2: Pages
  // 3: Helvetica Font
  // 4..: Page + Content pairs
  const objects: string[] = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const pageRefs: string[] = [];
  const pageObjects: string[] = [];
  let nextObjId = 4;

  safePages.forEach((pg, idx) => {
    const pageObjId = nextObjId++;
    const contentObjId = nextObjId++;
    pageRefs.push(`${pageObjId} 0 R`);

    const startY = pageH - marginPt - 24;
    const contentCmds: string[] = [
      'BT',
      '/F1 16 Tf',
      `1 0 0 1 ${marginPt.toFixed(1)} ${startY.toFixed(1)} Tm`,
      `(${sanitizePdfText(pg.title)}) Tj`,
      '/F1 11 Tf',
    ];

    let cursorY = startY - 26;
    for (const line of pg.lines.slice(0, 38)) {
      if (cursorY < marginPt + 24) break;
      contentCmds.push(`1 0 0 1 ${marginPt.toFixed(1)} ${cursorY.toFixed(1)} Tm`);
      contentCmds.push(`(${sanitizePdfText(line)}) Tj`);
      cursorY -= 16;
    }

    if (settings.show_page_numbers) {
      const footer = `Page ${idx + 1} of ${safePages.length}`;
      const centerX = (pageW / 2 - footer.length * 2.8).toFixed(1);
      contentCmds.push('/F1 9 Tf');
      contentCmds.push(`1 0 0 1 ${centerX} ${(marginPt / 2 + 6).toFixed(1)} Tm`);
      contentCmds.push(`(${footer}) Tj`);
    }

    contentCmds.push('ET');
    const streamStr = contentCmds.join('\n');

    pageObjects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
    );
    pageObjects.push(
      `${contentObjId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream\nendobj\n`,
    );
  });

  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageRefs.join(' ')}] /Count ${safePages.length} >>\nendobj\n`);
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  objects.push(...pageObjects);

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new TextEncoder().encode(pdf);
}

export function formatOrientationLabel(orientation: Orientation, size: PageSize): string {
  return `${size} · ${orientation === 'portrait' ? 'Portrait' : 'Landscape'}`;
}
