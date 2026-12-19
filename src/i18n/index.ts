import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.ts';
import { getLanguageMetadata, SUPPORTED_LANGUAGES, type SupportedLanguageCode } from './languages.ts';

export const LANGUAGE_STORAGE_KEY = 'electrapro-language';

const LOADED_BUNDLES = new Set<string>(['en']);

const LOCALE_LOADERS: Partial<Record<SupportedLanguageCode, () => Promise<{ default: Record<string, unknown> }>>> = {
  hi: () => import('./locales/hi.ts'),
  bn: () => import('./locales/bn.ts'),
};

export function readInitialLanguage(): SupportedLanguageCode {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved as SupportedLanguageCode;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function applyDocumentLanguageAttributes(code: SupportedLanguageCode): void {
  const meta = getLanguageMetadata(code);
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir;
}

export async function ensureLanguageBundleLoaded(code: SupportedLanguageCode): Promise<void> {
  if (LOADED_BUNDLES.has(code)) {
    return;
  }
  const loader = LOCALE_LOADERS[code];
  if (loader) {
    const mod = await loader();
    i18n.addResourceBundle(code, 'translation', mod.default, true, true);
    LOADED_BUNDLES.add(code);
  }
}

export async function changeAppLanguage(code: SupportedLanguageCode): Promise<void> {
  await ensureLanguageBundleLoaded(code);
  await i18n.changeLanguage(code);
  applyDocumentLanguageAttributes(code);
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    // Ignore storage write errors
  }
}

const initialLng = readInitialLanguage();

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

if (initialLng !== 'en') {
  void changeAppLanguage(initialLng);
} else {
  applyDocumentLanguageAttributes('en');
}

export default i18n;
