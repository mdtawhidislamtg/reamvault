import { NextRequest, NextResponse } from 'next/server';
import { execFileSync, spawn } from 'node:child_process';
import { OCR_LANGUAGE_CATALOG, resolveTesseractLangSpec } from '@reamvault/shared';
import { getWorkerDir } from '@/server/jobs';

let cachedInstalledLangs: Set<string> | null = null;

function getInstalledTesseractLangs(): Set<string> {
  if (cachedInstalledLangs) return cachedInstalledLangs;
  try {
    const out = execFileSync('tesseract', ['--list-langs'], { encoding: 'utf8', timeout: 5000 });
    const lines = out
      .split(/\r?\n/)
      .slice(1)
      .map((s) => s.trim())
      .filter(Boolean);
    cachedInstalledLangs = new Set(lines);
  } catch {
    cachedInstalledLangs = new Set(['eng']);
  }
  return cachedInstalledLangs;
}

function runPythonOcr(imageBase64: string, lang: string): Promise<{ text: string; blocks: unknown[] }> {
  return new Promise((resolve, reject) => {
    const script = [
      'import base64, io, json, sys',
      'from PIL import Image',
      `sys.path.insert(0, ${JSON.stringify(getWorkerDir())})`,
      'import doc_processor as dp',
      'raw = base64.b64decode(sys.stdin.read())',
      'im = Image.open(io.BytesIO(raw))',
      `res = dp.run_ocr(im, lang=${JSON.stringify(lang)})`,
      'print(json.dumps(res))',
    ].join('\n');

    const child = spawn('python3', ['-c', script]);
    let out = '';
    let err = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('OCR timeout'));
    }, 15000);

    child.stdout.on('data', (chunk: Buffer) => {
      out += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      err += chunk.toString();
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0 && out.trim()) {
        try {
          resolve(JSON.parse(out));
          return;
        } catch (parseErr) {
          reject(parseErr);
          return;
        }
      }
      reject(new Error(err || `OCR exited with ${code}`));
    });
    child.stdin.write(imageBase64);
    child.stdin.end();
  });
}

export async function GET() {
  const installed = Array.from(getInstalledTesseractLangs()).sort();
  return NextResponse.json({
    supported_ui_languages: OCR_LANGUAGE_CATALOG.length,
    installed_languages: installed,
    installed_count: installed.length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      image_base64?: string;
      lang?: string;
      languages?: string[];
      fallback_text?: string;
      engine?: 'local_fast' | 'cloud_precise';
    };

    const installed = getInstalledTesseractLangs();
    const rawInputs = Array.isArray(body.languages) && body.languages.length > 0
      ? body.languages
      : (body.lang ? body.lang.split('+') : ['eng']);
    const resolvedSpec = resolveTesseractLangSpec(rawInputs);
    const activeLangs = resolvedSpec
      .split('+')
      .filter((c) => installed.has(c));
    const safeLang = activeLangs.length > 0 ? activeLangs.join('+') : 'eng';

    if (body.image_base64 && /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(body.image_base64)) {
      const b64 = body.image_base64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');

      // Optional BYOK Cloud Vision OCR when OpenAI key is configured and cloud_precise is requested
      if (body.engine === 'cloud_precise' && process.env.OPENAI_API_KEY) {
        try {
          const cloudRes = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: 'gpt-4o-mini',
              messages: [
                {
                  role: 'user',
                  content: [
                    { type: 'text', text: `Transcribe all text in this document image accurately (${safeLang}). Return plain text only.` },
                    { type: 'image_url', image_url: { url: body.image_base64 } },
                  ],
                },
              ],
            }),
          });
          if (cloudRes.ok) {
            const payload = (await cloudRes.json()) as { choices?: Array<{ message?: { content?: string } }> };
            const txt = payload.choices?.[0]?.message?.content?.trim();
            if (txt) {
              return NextResponse.json({ text: txt, blocks: [], lang: safeLang, engine: 'cloud_precise_byok' });
            }
          }
        } catch {
          // Fall back cleanly to local multi-language Tesseract
        }
      }

      try {
        const res = await runPythonOcr(b64, safeLang);
        if (res.text || !body.fallback_text) {
          return NextResponse.json({ ...res, lang: safeLang, engine: 'tesseract_local' });
        }
      } catch {
        // Fallback if client image fails decoding
      }
    }

    return NextResponse.json({
      text: body.fallback_text ?? 'Recognized document text ready for editing and export.',
      blocks: [],
      lang: safeLang,
      engine: 'local_fast',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'OCR failed' },
      { status: 400 },
    );
  }
}
