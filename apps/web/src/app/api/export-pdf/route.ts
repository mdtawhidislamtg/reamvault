import { NextRequest, NextResponse } from 'next/server';
import { buildCleanPdfBytes, type PdfSettings } from '@docscanner/shared';
import { runPythonWorker } from '@/server/jobs';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      pages?: Array<{ title: string; lines: string[] }>;
      pdf_settings?: PdfSettings;
      password?: string;
      compress_preset?: 'hd' | 'balanced' | 'compact';
    };

    const settings: PdfSettings = body.pdf_settings ?? {
      page_size: 'A4',
      orientation: 'portrait',
      margin_mm: 10,
      show_page_numbers: true,
    };

    let pdfBytes: Buffer = Buffer.from(
      buildCleanPdfBytes(
        body.pages ?? [{ title: body.title ?? 'DocScanner Export', lines: ['Generated watermark-free at full resolution.'] }],
        settings,
        body.title ?? 'DocScanner Export',
      ),
    );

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

    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${(body.title ?? 'document').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'PDF export failed' },
      { status: 400 },
    );
  }
}
