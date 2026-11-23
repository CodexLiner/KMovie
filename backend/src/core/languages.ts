// Central Language Enums and Constants for KMovie Platform

export enum LanguageCode {
  ENGLISH = 'en',
  HINDI = 'hi',
  SPANISH = 'es',
  FRENCH = 'fr',
  GERMAN = 'de',
  ITALIAN = 'it',
  JAPANESE = 'ja',
  KOREAN = 'ko',
  CHINESE = 'zh',
  RUSSIAN = 'ru',
  PORTUGUESE = 'pt',
  ARABIC = 'ar',
  TAMIL = 'ta',
  TELUGU = 'te',
  MALAYALAM = 'ml',
  KANNADA = 'kn',
  BENGALI = 'bn',
  PUNJABI = 'pa',
  MARATHI = 'mr',
  GUJARATI = 'gu',
  TURKISH = 'tr',
  INDONESIAN = 'id',
  VIETNAMESE = 'vi',
  THAI = 'th',
  DUTCH = 'nl',
  POLISH = 'pl',
  SWEDISH = 'sv',
  UNKNOWN = 'und',
}

export interface LanguageDefinition {
  code: LanguageCode;
  iso639_1: string;
  iso639_2: string[];
  name: string;
}

export const LANGUAGE_REGISTRY: Record<LanguageCode, LanguageDefinition> = {
  [LanguageCode.ENGLISH]: { code: LanguageCode.ENGLISH, iso639_1: 'en', iso639_2: ['eng'], name: 'English' },
  [LanguageCode.HINDI]: { code: LanguageCode.HINDI, iso639_1: 'hi', iso639_2: ['hin'], name: 'Hindi' },
  [LanguageCode.SPANISH]: { code: LanguageCode.SPANISH, iso639_1: 'es', iso639_2: ['spa'], name: 'Spanish' },
  [LanguageCode.FRENCH]: { code: LanguageCode.FRENCH, iso639_1: 'fr', iso639_2: ['fra', 'fre'], name: 'French' },
  [LanguageCode.GERMAN]: { code: LanguageCode.GERMAN, iso639_1: 'de', iso639_2: ['deu', 'ger'], name: 'German' },
  [LanguageCode.ITALIAN]: { code: LanguageCode.ITALIAN, iso639_1: 'it', iso639_2: ['ita'], name: 'Italian' },
  [LanguageCode.JAPANESE]: { code: LanguageCode.JAPANESE, iso639_1: 'ja', iso639_2: ['jpn'], name: 'Japanese' },
  [LanguageCode.KOREAN]: { code: LanguageCode.KOREAN, iso639_1: 'ko', iso639_2: ['kor'], name: 'Korean' },
  [LanguageCode.CHINESE]: { code: LanguageCode.CHINESE, iso639_1: 'zh', iso639_2: ['zho', 'chi'], name: 'Chinese' },
  [LanguageCode.RUSSIAN]: { code: LanguageCode.RUSSIAN, iso639_1: 'ru', iso639_2: ['rus'], name: 'Russian' },
  [LanguageCode.PORTUGUESE]: { code: LanguageCode.PORTUGUESE, iso639_1: 'pt', iso639_2: ['por'], name: 'Portuguese' },
  [LanguageCode.ARABIC]: { code: LanguageCode.ARABIC, iso639_1: 'ar', iso639_2: ['ara'], name: 'Arabic' },
  [LanguageCode.TAMIL]: { code: LanguageCode.TAMIL, iso639_1: 'ta', iso639_2: ['tam'], name: 'Tamil' },
  [LanguageCode.TELUGU]: { code: LanguageCode.TELUGU, iso639_1: 'te', iso639_2: ['tel'], name: 'Telugu' },
  [LanguageCode.MALAYALAM]: { code: LanguageCode.MALAYALAM, iso639_1: 'ml', iso639_2: ['mal'], name: 'Malayalam' },
  [LanguageCode.KANNADA]: { code: LanguageCode.KANNADA, iso639_1: 'kn', iso639_2: ['kan'], name: 'Kannada' },
  [LanguageCode.BENGALI]: { code: LanguageCode.BENGALI, iso639_1: 'bn', iso639_2: ['ben'], name: 'Bengali' },
  [LanguageCode.PUNJABI]: { code: LanguageCode.PUNJABI, iso639_1: 'pa', iso639_2: ['pan'], name: 'Punjabi' },
  [LanguageCode.MARATHI]: { code: LanguageCode.MARATHI, iso639_1: 'mr', iso639_2: ['mar'], name: 'Marathi' },
  [LanguageCode.GUJARATI]: { code: LanguageCode.GUJARATI, iso639_1: 'gu', iso639_2: ['guj'], name: 'Gujarati' },
  [LanguageCode.TURKISH]: { code: LanguageCode.TURKISH, iso639_1: 'tr', iso639_2: ['tur'], name: 'Turkish' },
  [LanguageCode.INDONESIAN]: { code: LanguageCode.INDONESIAN, iso639_1: 'id', iso639_2: ['ind'], name: 'Indonesian' },
  [LanguageCode.VIETNAMESE]: { code: LanguageCode.VIETNAMESE, iso639_1: 'vi', iso639_2: ['vie'], name: 'Vietnamese' },
  [LanguageCode.THAI]: { code: LanguageCode.THAI, iso639_1: 'th', iso639_2: ['tha'], name: 'Thai' },
  [LanguageCode.DUTCH]: { code: LanguageCode.DUTCH, iso639_1: 'nl', iso639_2: ['nld', 'dut'], name: 'Dutch' },
  [LanguageCode.POLISH]: { code: LanguageCode.POLISH, iso639_1: 'pl', iso639_2: ['pol'], name: 'Polish' },
  [LanguageCode.SWEDISH]: { code: LanguageCode.SWEDISH, iso639_1: 'sv', iso639_2: ['swe'], name: 'Swedish' },
  [LanguageCode.UNKNOWN]: { code: LanguageCode.UNKNOWN, iso639_1: 'und', iso639_2: ['und'], name: 'Original' },
};

// Fast lookup map for any code (2-letter or 3-letter)
const CODE_LOOKUP_MAP: Map<string, LanguageDefinition> = new Map();

for (const def of Object.values(LANGUAGE_REGISTRY)) {
  CODE_LOOKUP_MAP.set(def.code.toLowerCase(), def);
  CODE_LOOKUP_MAP.set(def.iso639_1.toLowerCase(), def);
  for (const code3 of def.iso639_2) {
    CODE_LOOKUP_MAP.set(code3.toLowerCase(), def);
  }
}

export function resolveLanguage(rawCode?: string | null): LanguageDefinition {
  if (!rawCode) {
    return LANGUAGE_REGISTRY[LanguageCode.UNKNOWN];
  }
  const normalized = rawCode.trim().toLowerCase();
  const found = CODE_LOOKUP_MAP.get(normalized) || CODE_LOOKUP_MAP.get(normalized.substring(0, 3)) || CODE_LOOKUP_MAP.get(normalized.substring(0, 2));
  if (found) {
    return found;
  }
  return {
    code: LanguageCode.UNKNOWN,
    iso639_1: normalized.substring(0, 2),
    iso639_2: [normalized.substring(0, 3)],
    name: normalized.toUpperCase(),
  };
}

export const TEXT_SUBTITLE_CODECS = [
  'mov_text',
  'subrip',
  'srt',
  'webvtt',
  'ass',
  'ssa',
  'text',
] as const;

