import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { LANGS, translations, type Lang } from './translations';
import { setFormatLocale } from '@/lib/format';

const LANG_KEY = 'rb.lang';

type Vars = Record<string, string | number>;

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, vars?: Vars) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function resolve(tree: unknown, path: string[]): string | undefined {
  let cur: unknown = tree;
  for (const part of path) {
    if (cur && typeof cur === 'object' && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    name in vars ? String(vars[name]) : `{${name}}`,
  );
}

function readStoredLang(): Lang {
  const stored = localStorage.getItem(LANG_KEY);
  if (stored === 'vi' || stored === 'en') return stored;
  const browser = navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'vi';
  return browser;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const initial = readStoredLang();
    setFormatLocale(initial);
    return initial;
  });

  const setLang = useCallback((next: Lang) => {
    localStorage.setItem(LANG_KEY, next);
    setFormatLocale(next);
    setLangState(next);
  }, []);

  const t = useCallback(
    (key: string, vars?: Vars): string => {
      const path = key.split('.');
      const value = resolve(translations[lang], path) ?? resolve(translations.vi, path);
      return value !== undefined ? interpolate(value, vars) : key;
    },
    [lang],
  );

  const value = useMemo<I18nContextValue>(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within an I18nProvider');
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export { LANGS };
