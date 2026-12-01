import { SUPPORTED_22_LANGUAGES } from '../utils/constants';

export interface LanguageDetectionResult {
  language: string;
  languageCode: string;
  script: string;
  confidence: number;
  isMixed: boolean;
}

const detectionCache = new Map<string, LanguageDetectionResult>();

const SCRIPT_RULES: Array<{
  code: string;
  name: string;
  script: string;
  regex: RegExp;
}> = [
  { code: 'kn', name: 'Kannada', script: 'Kannada', regex: /[\u0C80-\u0CFF]/g },
  { code: 'te', name: 'Telugu', script: 'Telugu', regex: /[\u0C00-\u0C7F]/g },
  { code: 'ta', name: 'Tamil', script: 'Tamil', regex: /[\u0B80-\u0BFF]/g },
  { code: 'ml', name: 'Malayalam', script: 'Malayalam', regex: /[\u0D00-\u0D7F]/g },
  { code: 'gu', name: 'Gujarati', script: 'Gujarati', regex: /[\u0A80-\u0AFF]/g },
  { code: 'pa', name: 'Punjabi', script: 'Gurmukhi', regex: /[\u0A00-\u0A7F]/g },
  { code: 'or', name: 'Odia', script: 'Odia', regex: /[\u0B00-\u0B7F]/g },
  { code: 'bn', name: 'Bengali', script: 'Bengali-Assamese', regex: /[\u0980-\u09FF]/g },
  { code: 'hi', name: 'Hindi', script: 'Devanagari', regex: /[\u0900-\u097F]/g },
  { code: 'ur', name: 'Urdu', script: 'Perso-Arabic', regex: /[\u0600-\u06FF]/g },
  { code: 'sat', name: 'Santali', script: 'Ol Chiki', regex: /[\u1C50-\u1C7F]/g },
  { code: 'mni', name: 'Manipuri', script: 'Meitei Mayek', regex: /[\uABC0-\uABFF]/g },
];

const MARATHI_MARKERS = /(आहे|आहेत|माझ्या|माझे|पीक|पिकासाठी|खत|कांदा|कसे|किती|बाजारभाव|शेतकरी|विकायचे)/;
const NEPALI_MARKERS = /(छ|छन्|गर्नु|मेरो|बाली|कति|मूल्य)/;
const ASSAMESE_CHARS = /[ৰৱ]/;

export function getLanguageName(code: string): string {
  const found = SUPPORTED_22_LANGUAGES.find((l) => l.code === code);
  return found ? found.name : 'English';
}

export function detectLanguage(text: string): LanguageDetectionResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      language: 'English',
      languageCode: 'en',
      script: 'Latin',
      confidence: 0.5,
      isMixed: false,
    };
  }

  const cached = detectionCache.get(trimmed);
  if (cached) return cached;

  const counts: Array<{ code: string; name: string; script: string; count: number }> = [];
  for (const rule of SCRIPT_RULES) {
    const matches = trimmed.match(rule.regex);
    if (matches && matches.length > 0) {
      counts.push({ code: rule.code, name: rule.name, script: rule.script, count: matches.length });
    }
  }

  const latinMatches = trimmed.match(/[a-zA-Z]/g);
  const latinCount = latinMatches ? latinMatches.length : 0;

  let result: LanguageDetectionResult;

  if (counts.length > 0) {
    counts.sort((a, b) => b.count - a.count);
    const top = counts[0];
    let code = top.code;
    let name = top.name;

    // Refine Devanagari (Hindi vs Marathi vs Nepali) and Bengali-Assamese
    if (top.script === 'Devanagari') {
      if (MARATHI_MARKERS.test(trimmed)) {
        code = 'mr';
        name = 'Marathi';
      } else if (NEPALI_MARKERS.test(trimmed)) {
        code = 'ne';
        name = 'Nepali';
      }
    } else if (top.script === 'Bengali-Assamese' && ASSAMESE_CHARS.test(trimmed)) {
      code = 'as';
      name = 'Assamese';
    }

    const totalIndic = counts.reduce((sum, c) => sum + c.count, 0);
    const totalAlpha = totalIndic + latinCount;
    const isMixed = latinCount >= 3 || counts.length > 1;
    const confidence = totalAlpha > 0 ? Math.min(0.99, Math.max(0.65, top.count / totalAlpha + (isMixed ? 0.25 : 0))) : 0.85;

    result = {
      language: name,
      languageCode: code,
      script: top.script,
      confidence: Math.round(confidence * 100) / 100,
      isMixed,
    };
  } else if (latinCount > 0) {
    result = {
      language: 'English',
      languageCode: 'en',
      script: 'Latin',
      confidence: 0.92,
      isMixed: false,
    };
  } else {
    // Numbers/punctuation only — low confidence
    result = {
      language: 'English',
      languageCode: 'en',
      script: 'Common',
      confidence: 0.2,
      isMixed: false,
    };
  }

  if (detectionCache.size > 500) {
    detectionCache.clear();
  }
  detectionCache.set(trimmed, result);
  return result;
}

export function resolveResponseLanguage(params: {
  selectedLanguage?: string;
  detected: LanguageDetectionResult;
  conversationLanguage?: string;
  profileLanguage?: string;
}): {
  responseLanguageCode: string;
  responseLanguageName: string;
  prioritySource: 'explicit_selector' | 'detected_message' | 'conversation_history' | 'user_profile' | 'english_fallback';
} {
  const { selectedLanguage, detected, conversationLanguage, profileLanguage } = params;
  const isValidCode = (c?: string) => Boolean(c && c !== 'auto' && SUPPORTED_22_LANGUAGES.some((l) => l.code === c));

  // Priority 1: Explicit language selected by the user in the chatbot language selector (when not 'auto')
  if (isValidCode(selectedLanguage)) {
    return {
      responseLanguageCode: selectedLanguage!,
      responseLanguageName: getLanguageName(selectedLanguage!),
      prioritySource: 'explicit_selector',
    };
  }

  // Priority 2: Language detected from the current user message
  if (detected.confidence >= 0.55 && isValidCode(detected.languageCode)) {
    return {
      responseLanguageCode: detected.languageCode,
      responseLanguageName: detected.language,
      prioritySource: 'detected_message',
    };
  }

  // Priority 3: Conversation language established by previous messages
  if (isValidCode(conversationLanguage)) {
    return {
      responseLanguageCode: conversationLanguage!,
      responseLanguageName: getLanguageName(conversationLanguage!),
      prioritySource: 'conversation_history',
    };
  }

  // Priority 4: User profile preferred language
  if (isValidCode(profileLanguage)) {
    return {
      responseLanguageCode: profileLanguage!,
      responseLanguageName: getLanguageName(profileLanguage!),
      prioritySource: 'user_profile',
    };
  }

  // Priority 5: English fallback
  return {
    responseLanguageCode: 'en',
    responseLanguageName: 'English',
    prioritySource: 'english_fallback',
  };
}
