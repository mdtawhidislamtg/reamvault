import { NextRequest, NextResponse } from 'next/server';
import { buildCleanPdfBytes, type PdfSettings } from '@docscanner/shared';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      pages?: Array<{ title: string; lines: string[] }>;
      pdf_settings?: PdfSettings;
    };

    const settings: PdfSettings = body.pdf_settings ?? {
      page_size: 'A4',
      orientation: 'portrait',
      margin_mm: 10,
      show_page_numbers: true,
    };

    const pdfBytes = buildCleanPdfBytes(
      body.pages ?? [{ title: body.title ?? 'DocScanner Export', lines: ['Generated watermark-free at full resolution.'] }],
      settings,
      body.title ?? 'DocScanner Export',
    );

    return new NextResponse(Buffer.from(pdfBytes), {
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
