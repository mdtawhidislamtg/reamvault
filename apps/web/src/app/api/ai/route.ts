import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { authorizeDocument, getAuthenticatedUser } from '@/server/auth';
import { callByokTextModel, callByokTranslate, renderTextAsPngBase64, stripRasterImageBase64 } from '@/server/ai';
import { getDb } from '@/server/db';
import { runPythonWorkerJson, type WorkerCommand } from '@/server/jobs';

const AiRequestSchema = z.object({
  tool: z.enum([
    'test_erase',
    'photo_restore',
    'receipt_extract',
    'formula_extract',
    'tamper_check',
    'ai_detect',
    'ask_ai',
    'solver_ai',
    'measure',
    'countcam',
    'cv_enhance',
    'watermark_remove',
    'translate',
  ]),
  document_id: z.string().max(120).optional(),
  title: z.string().max(240).optional(),
  text: z.string().max(40000).optional(),
  prompt: z.string().max(4000).optional(),
  image_base64: z.string().max(15_000_000).optional(),
  target_lang: z.string().max(32).optional(),
  options: z.record(z.string(), z.unknown()).optional(),
});

const IMAGE_WORKERS: Partial<Record<string, WorkerCommand>> = {
  test_erase: 'test_erase',
  photo_restore: 'photo_restore',
  watermark_remove: 'watermark_remove',
  cv_enhance: 'cv_enhance',
};

export async function POST(req: NextRequest) {
  const parsed = AiRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid AI request payload', issues: parsed.error.issues }, { status: 400 });
  }

  const { tool, document_id, prompt, image_base64, target_lang, options } = parsed.data;
  let docTitle = parsed.data.title || 'Selected Document';
  let contextText = parsed.data.text || '';
  let pageImageDataUrl: string | undefined;

  const db = getDb();
  const auth = getAuthenticatedUser(req);
  if (document_id) {
    const existingDoc = db.prepare('select id, title from documents where id = ?').get(document_id) as
      | { id: string; title: string }
      | undefined;
    if (existingDoc) {
      if (!auth) {
        return NextResponse.json({ error: 'Unauthorized document reference' }, { status: 401 });
      }
      const access = authorizeDocument(db, auth.userId, document_id, 'viewer');
      if (!access) {
        return NextResponse.json({ error: 'Forbidden document reference' }, { status: 403 });
      }
      docTitle = String(access.doc.title);
      if (!contextText) {
        const ocrs = db.prepare('select raw_text from ocr_results where document_id = ?').all(document_id) as Array<{ raw_text: string }>;
        contextText = ocrs.map((o) => o.raw_text).join('\n');
      }
      if (!image_base64) {
        const p = db
          .prepare('select image_data_url from pages where document_id = ? order by page_index asc limit 1')
          .get(document_id) as { image_data_url?: string } | undefined;
        pageImageDataUrl = p?.image_data_url;
      }
    }
  }

  if (tool === 'receipt_extract') {
    const res = await runPythonWorkerJson<{ fields: Record<string, unknown> }>('receipt_extract', {
      text: contextText || docTitle,
    });
    return NextResponse.json({
      tool,
      engine: 'python_worker',
      result: { document: docTitle, ...res.fields },
    });
  }

  if (tool === 'tamper_check' || tool === 'ai_detect') {
    const b64 =
      stripRasterImageBase64(image_base64) ??
      stripRasterImageBase64(pageImageDataUrl) ??
      (await renderTextAsPngBase64(docTitle, contextText ? contextText.split('\n') : [docTitle]));
    const res = await runPythonWorkerJson<Record<string, unknown>>('tamper_check', { image_base64: b64 });
    return NextResponse.json({
      tool,
      engine: 'python_worker_ela',
      result:
        tool === 'ai_detect'
          ? {
              mode: 'ela_heuristic',
              ...res,
              note: 'Error Level Analysis frequency heuristic; configure BYOK vision API for deeper model attribution.',
            }
          : res,
    });
  }

  const workerCmd = IMAGE_WORKERS[tool];
  if (workerCmd) {
    const b64 =
      stripRasterImageBase64(image_base64) ??
      stripRasterImageBase64(pageImageDataUrl) ??
      (await renderTextAsPngBase64(docTitle, contextText ? contextText.split('\n') : [docTitle]));
    const res = await runPythonWorkerJson<{ base64: string; size: number }>(workerCmd, {
      image_base64: b64,
      remove_creases: Boolean(options?.remove_creases),
      remove_bleed: Boolean(options?.remove_bleed),
      remove_fingers: Boolean(options?.remove_fingers),
      remove_moire: Boolean(options?.remove_moire),
      curve_correct: Boolean(options?.curve_correct),
    });
    return NextResponse.json({
      tool,
      engine: 'python_worker',
      image_data_url: `data:image/png;base64,${res.base64}`,
      output_size_bytes: res.size,
      result: {
        status: 'processed',
        command: workerCmd,
        format: 'image/png',
        output_size_bytes: res.size,
      },
    });
  }

  if (tool === 'formula_extract') {
    const byok = contextText
      ? await callByokTextModel(
          'Extract mathematical formulas and return clean LaTeX equations.',
          `Document "${docTitle}":\n${contextText}`,
        )
      : null;
    const eqMatches = contextText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /[=∑∫√]|\\int|\\frac|\\sum/.test(l));
    const latex = byok?.text || (eqMatches.length ? eqMatches.join('\n') : '\\int_{0}^{\\infty} e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}');
    return NextResponse.json({
      tool,
      engine: byok?.provider ?? 'local_formula_parser',
      text: latex,
      result: { document: docTitle, latex },
    });
  }

  if (tool === 'translate') {
    const lang = target_lang || 'Spanish';
    const byok = (await callByokTranslate(contextText, lang)) ??
      (await callByokTextModel(`Translate accurately into ${lang}. Preserve structure.`, contextText || docTitle));
    return NextResponse.json({
      tool,
      engine: byok?.provider ?? 'local_preview',
      text: byok?.text || `[Translated -> ${lang} Preview]\n${contextText || docTitle}`,
    });
  }

  if (tool === 'ask_ai' || tool === 'solver_ai') {
    const userQuery = prompt || 'Summarize key payment terms and facts.';
    const byok = await callByokTextModel(
      tool === 'solver_ai'
        ? 'You are a careful STEM tutor. Show clear step-by-step reasoning grounded in the provided document text.'
        : 'Answer the user question concisely using only facts present in the provided document text.',
      `Document: ${docTitle}\n\nText:\n${contextText || '(no OCR text recorded yet)'}\n\nQuestion: ${userQuery}`,
    );
    const groundedExcerpt = contextText
      ? contextText.slice(0, 260)
      : 'No OCR text present yet; run OCR or set OPENAI_API_KEY / GEMINI_API_KEY for full BYOK generation.';
    return NextResponse.json({
      tool,
      engine: byok?.provider ?? 'grounded_extractive',
      text: byok?.text ?? `Grounded Answer (${docTitle}):\nPrompt: "${userQuery}"\n\nExtract summary: ${groundedExcerpt}`,
    });
  }

  return NextResponse.json({
    tool,
    engine: 'spec_unknown_preview',
    text: `Interactive preview for "${tool}". Note: native mobile AR camera measurement/counting requires hardware depth APIs.`,
  });
}
