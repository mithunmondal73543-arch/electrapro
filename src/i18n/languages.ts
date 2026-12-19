export type SupportedLanguageCode =
  | 'en'
  | 'hi'
  | 'bn'
  | 'ta'
  | 'te'
  | 'mr'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'ar'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'ja';

export interface LanguageMetadata {
  code: SupportedLanguageCode;
  nativeName: string;
  englishName: string;
  region: string;
  dir: 'ltr' | 'rtl';
  intlLocale: string;
  translationStatus: 'complete' | 'prepared';
}

export const SUPPORTED_LANGUAGES: LanguageMetadata[] = [
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    region: 'Global',
    dir: 'ltr',
    intlLocale: 'en-US',
    translationStatus: 'complete',
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    region: 'India',
    dir: 'ltr',
    intlLocale: 'hi-IN',
    translationStatus: 'complete',
  },
  {
    code: 'bn',
    nativeName: 'বাংলা',
    englishName: 'Bengali',
    region: 'India / Bangladesh',
    dir: 'ltr',
    intlLocale: 'bn-IN',
    translationStatus: 'complete',
  },
  {
    code: 'ta',
    nativeName: 'தமிழ்',
    englishName: 'Tamil',
    region: 'India',
    dir: 'ltr',
    intlLocale: 'ta-IN',
    translationStatus: 'prepared',
  },
  {
    code: 'te',
    nativeName: 'తెలుగు',
    englishName: 'Telugu',
    region: 'India',
    dir: 'ltr',
    intlLocale: 'te-IN',
    translationStatus: 'prepared',
  },
  {
    code: 'mr',
    nativeName: 'मराठी',
    englishName: 'Marathi',
    region: 'India',
    dir: 'ltr',
    intlLocale: 'mr-IN',
    translationStatus: 'prepared',
  },
  {
    code: 'gu',
    nativeName: 'ગુજરાતી',
    englishName: 'Gujarati',
    region: 'India',
    dir: 'ltr',
    intlLocale: 'gu-IN',
    translationStatus: 'prepared',
  },
  {
    code: 'kn',
    nativeName: 'ಕನ್ನಡ',
    englishName: 'Kannada',
    region: 'India',
    dir: 'ltr',
    intlLocale: 'kn-IN',
    translationStatus: 'prepared',
  },
  {
    code: 'ml',
    nativeName: 'മലയാളം',
    englishName: 'Malayalam',
    region: 'India',
    dir: 'ltr',
    intlLocale: 'ml-IN',
    translationStatus: 'prepared',
  },
  {
    code: 'ar',
    nativeName: 'العربية',
    englishName: 'Arabic',
    region: 'Middle East & North Africa',
    dir: 'rtl',
    intlLocale: 'ar-SA',
    translationStatus: 'prepared',
  },
  {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    region: 'Global',
    dir: 'ltr',
    intlLocale: 'es-ES',
    translationStatus: 'prepared',
  },
  {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    region: 'Global',
    dir: 'ltr',
    intlLocale: 'fr-FR',
    translationStatus: 'prepared',
  },
  {
    code: 'de',
    nativeName: 'Deutsch',
    englishName: 'German',
    region: 'DACH',
    dir: 'ltr',
    intlLocale: 'de-DE',
    translationStatus: 'prepared',
  },
  {
    code: 'pt',
    nativeName: 'Português',
    englishName: 'Portuguese',
    region: 'Global',
    dir: 'ltr',
    intlLocale: 'pt-BR',
    translationStatus: 'prepared',
  },
  {
    code: 'ja',
    nativeName: '日本語',
    englishName: 'Japanese',
    region: 'Japan',
    dir: 'ltr',
    intlLocale: 'ja-JP',
    translationStatus: 'prepared',
  },
];

export function getLanguageMetadata(code: string): LanguageMetadata {
  return SUPPORTED_LANGUAGES.find((lang) => lang.code === code) || SUPPORTED_LANGUAGES[0];
}
