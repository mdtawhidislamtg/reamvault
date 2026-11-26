import { runPythonWorkerJson } from './jobs';

/** Strip a raster data-URL header and reject truncated/SVG inputs. */
export function stripRasterImageBase64(val?: string | null): string | null {
  if (!val || typeof val !== 'string') return null;
  if (/^data:image\/svg\+xml/i.test(val)) return null;
  const cleaned = val.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/i, '').trim();
  if (!cleaned || !/^[A-Za-z0-9+/=]+$/.test(cleaned)) return null;
  // Reject tiny truncated base64 stubs such as 8-byte PNG headers.
  if (Buffer.from(cleaned, 'base64').byteLength < 64) return null;
  return cleaned;
}

/** Render title/lines cleanly into a multi-line raster PNG using the Python worker + Ghostscript. */
export async function renderTextAsPngBase64(title: string, lines: string[]): Promise<string> {
  const safeLines = lines.length ? lines.slice(0, 40) : ['DocScanner Worker Render'];
  const pdf = await runPythonWorkerJson<{ base64: string; size: number }>('office_to_pdf', {
    title: title || 'DocScanner',
    lines: safeLines,
  });
  const png = await runPythonWorkerJson<{ base64: string; size: number }>('pdf_to_long_image', {
    pdf_base64: pdf.base64,
  });
  return png.base64;
}

/** Optional BYOK LLM prompt runner supporting OpenAI and Google Gemini API keys from env. */
export async function callByokTextModel(
  systemPrompt: string,
  userPrompt: string,
): Promise<{ text: string; provider: string } | null> {
  if (process.env.OPENAI_API_KEY) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.2,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const txt = data.choices?.[0]?.message?.content?.trim();
        if (txt) return { text: txt, provider: 'openai_byok' };
      }
    } catch {
      // Fall back to next configured provider or local worker
    }
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const txt = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
        if (txt) return { text: txt, provider: 'gemini_byok' };
      }
    } catch {
      // Fall through cleanly to local fallback
    }
  }

  return null;
}

/** Optional BYOK DeepL translator when DEEPL_API_KEY is present. */
export async function callByokTranslate(
  text: string,
  targetLang: string,
): Promise<{ text: string; provider: string } | null> {
  if (!process.env.DEEPL_API_KEY || !text.trim()) return null;
  try {
    const endpoint = process.env.DEEPL_API_FREE === 'true'
      ? 'https://api-free.deepl.com/v2/translate'
      : 'https://api.deepl.com/v2/translate';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `DeepL-Auth-Key ${process.env.DEEPL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: [text],
        target_lang: targetLang.slice(0, 2).toUpperCase(),
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { translations?: Array<{ text?: string }> };
      const translated = data.translations?.[0]?.text?.trim();
      if (translated) return { text: translated, provider: 'deepl_byok' };
    }
  } catch {
    // Fallback cleanly
  }
  return null;
}
