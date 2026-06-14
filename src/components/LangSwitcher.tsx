import { LANGS, useI18n } from '@/i18n/I18nContext';
import clsx from 'clsx';

export function LangSwitcher() {
  const { lang, setLang } = useI18n();
  return (
    <div className="inline-flex overflow-hidden rounded-md border border-slate-300 text-xs font-medium">
      {LANGS.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code)}
          className={clsx(
            'px-2.5 py-1.5 transition',
            lang === l.code
              ? 'bg-brand-600 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-50',
          )}
          aria-pressed={lang === l.code}
          title={l.label}
        >
          {l.flag} {l.code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
