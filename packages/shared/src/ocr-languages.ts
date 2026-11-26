export interface OcrLanguageSpec {
  label: string;
  tessCode: string;
}

/** Canonical 41-language OCR table shared between UI selector and backend Tesseract/BYOK route. */
export const OCR_LANGUAGE_CATALOG: readonly OcrLanguageSpec[] = [
  { label: 'English', tessCode: 'eng' },
  { label: 'Chinese (Simplified)', tessCode: 'chi_sim' },
  { label: 'Chinese (Traditional)', tessCode: 'chi_tra' },
  { label: 'Japanese', tessCode: 'jpn' },
  { label: 'Korean', tessCode: 'kor' },
  { label: 'Spanish', tessCode: 'spa' },
  { label: 'French', tessCode: 'fra' },
  { label: 'German', tessCode: 'deu' },
  { label: 'Portuguese', tessCode: 'por' },
  { label: 'Italian', tessCode: 'ita' },
  { label: 'Dutch', tessCode: 'nld' },
  { label: 'Russian', tessCode: 'rus' },
  { label: 'Arabic', tessCode: 'ara' },
  { label: 'Hindi', tessCode: 'hin' },
  { label: 'Indonesian', tessCode: 'ind' },
  { label: 'Vietnamese', tessCode: 'vie' },
  { label: 'Thai', tessCode: 'tha' },
  { label: 'Turkish', tessCode: 'tur' },
  { label: 'Polish', tessCode: 'pol' },
  { label: 'Ukrainian', tessCode: 'ukr' },
  { label: 'Greek', tessCode: 'ell' },
  { label: 'Swedish', tessCode: 'swe' },
  { label: 'Finnish', tessCode: 'fin' },
  { label: 'Danish', tessCode: 'dan' },
  { label: 'Norwegian', tessCode: 'nor' },
  { label: 'Hungarian', tessCode: 'hun' },
  { label: 'Czech', tessCode: 'ces' },
  { label: 'Slovak', tessCode: 'slk' },
  { label: 'Slovenian', tessCode: 'slv' },
  { label: 'Catalan', tessCode: 'cat' },
  { label: 'Hebrew', tessCode: 'heb' },
  { label: 'Persian', tessCode: 'fas' },
  { label: 'Bengali', tessCode: 'ben' },
  { label: 'Tamil', tessCode: 'tam' },
  { label: 'Urdu', tessCode: 'urd' },
  { label: 'Filipino', tessCode: 'fil' },
  { label: 'Afrikaans', tessCode: 'afr' },
  { label: 'Nepali', tessCode: 'nep' },
  { label: 'Sanskrit', tessCode: 'san' },
  { label: 'Serbian', tessCode: 'srp' },
  { label: 'Uzbek', tessCode: 'uzb' },
] as const;

const LABEL_TO_CODE = new Map<string, string>(OCR_LANGUAGE_CATALOG.map((l) => [l.label.toLowerCase(), l.tessCode]));
const VALID_CODES = new Set<string>(OCR_LANGUAGE_CATALOG.map((l) => l.tessCode));
const ISO_639_1_ALIASES: Record<string, string> = {
  en: 'eng', zh: 'chi_sim', 'zh-cn': 'chi_sim', 'zh-tw': 'chi_tra', 'zh-hk': 'chi_tra',
  ja: 'jpn', ko: 'kor', es: 'spa', fr: 'fra', de: 'deu', pt: 'por', it: 'ita', nl: 'nld',
  ru: 'rus', ar: 'ara', hi: 'hin', id: 'ind', vi: 'vie', th: 'tha', tr: 'tur', pl: 'pol',
  uk: 'ukr', el: 'ell', sv: 'swe', fi: 'fin', da: 'dan', no: 'nor', nb: 'nor', hu: 'hun',
  cs: 'ces', sk: 'slk', sl: 'slv', ca: 'cat', he: 'heb', iw: 'heb', fa: 'fas', bn: 'ben',
  ta: 'tam', ur: 'urd', tl: 'fil', fil: 'fil', af: 'afr', ne: 'nep', sa: 'san', sr: 'srp',
  uz: 'uzb',
};

/** Map human language labels or ISO-639-1/Tesseract codes into a clean `+`-joined Tesseract `lang` expression. */
export function resolveTesseractLangSpec(inputs: string[]): string {
  const resolved: string[] = [];
  for (const raw of inputs) {
    const clean = raw.trim().toLowerCase();
    if (!clean) continue;
    const mapped =
      LABEL_TO_CODE.get(clean) ??
      ISO_639_1_ALIASES[clean] ??
      (VALID_CODES.has(clean) ? clean : undefined);
    if (mapped && !resolved.includes(mapped)) {
      resolved.push(mapped);
    }
  }
  return resolved.length > 0 ? resolved.join('+') : 'eng';
}
