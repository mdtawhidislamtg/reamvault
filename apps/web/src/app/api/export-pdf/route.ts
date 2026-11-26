import { NextRequest, NextResponse } from 'next/server';
import { buildCleanPdfBytes, type PdfSettings } from '@docscanner/shared';
import { runPythonWorker } from '@/server/jobs';

const MIME_BY_FORMAT: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  zip: 'application/zip',
  png: 'image/png',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      pages?: Array<{ title: string; lines: string[] }>;
      pdf_settings?: PdfSettings;
      password?: string;
      compress_preset?: 'hd' | 'balanced' | 'compact';
      output_format?: 'pdf' | 'docx' | 'xlsx' | 'pptx' | 'zip' | 'png' | 'txt' | 'md';
    };

    const format = body.output_format && MIME_BY_FORMAT[body.output_format] ? body.output_format : 'pdf';
    const docTitle = body.title ?? 'DocScanner Export';
    const safePages = body.pages ?? [{ title: docTitle, lines: ['Generated watermark-free at full resolution.'] }];
    const flatLines = safePages.flatMap((p) => [p.title, ...p.lines]).filter(Boolean);
    const settings: PdfSettings = body.pdf_settings ?? {
      page_size: 'A4',
      orientation: 'portrait',
      margin_mm: 10,
      show_page_numbers: true,
    };

    let outBytes: Buffer;
    if (format === 'docx') {
      const res = await runPythonWorker('docx', { title: docTitle, paragraphs: flatLines });
      outBytes = Buffer.from(res.base64, 'base64');
    } else if (format === 'xlsx') {
      const rows = flatLines.map((line) => line.split(/[:|]/).map((s) => s.trim()));
      const res = await runPythonWorker('xlsx', { sheet: 'Extracted', rows });
      outBytes = Buffer.from(res.base64, 'base64');
    } else if (format === 'pptx') {
      const res = await runPythonWorker('pptx', { title: docTitle, slides: [flatLines.slice(0, 6)] });
      outBytes = Buffer.from(res.base64, 'base64');
    } else if (format === 'txt' || format === 'md') {
      outBytes = Buffer.from(flatLines.join('\n'), 'utf8');
    } else {
      let pdfBytes: Buffer = Buffer.from(buildCleanPdfBytes(safePages, settings, docTitle));
      if (format === 'zip') {
        const res = await runPythonWorker('pdf_to_jpg_zip', { pdf_base64: pdfBytes.toString('base64') });
        outBytes = Buffer.from(res.base64, 'base64');
      } else if (format === 'png') {
        const res = await runPythonWorker('pdf_to_long_image', { pdf_base64: pdfBytes.toString('base64') });
        outBytes = Buffer.from(res.base64, 'base64');
      } else {
        if (body.compress_preset && body.compress_preset !== 'hd') {
          const compressed = await runPythonWorker('compress_pdf', {
            pdf_base64: pdfBytes.toString('base64'),
            preset: body.compress_preset,
          });
          pdfBytes = Buffer.from(compressed.base64, 'base64');
        }
        if (body.password && body.password.length >= 4) {
          const encrypted = await runPythonWorker('encrypt_pdf', {
            pdf_base64: pdfBytes.toString('base64'),
            password: body.password,
          });
          pdfBytes = Buffer.from(encrypted.base64, 'base64');
        }
        outBytes = pdfBytes;
      }
    }

    const baseName = docTitle.replace(/[^a-zA-Z0-9_-]/g, '_') || 'document';
    return new NextResponse(new Uint8Array(outBytes), {
      status: 200,
      headers: {
        'Content-Type': MIME_BY_FORMAT[format],
        'Content-Disposition': `attachment; filename="${baseName}.${format}"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'PDF export failed' },
      { status: 400 },
    );
  }
}
