import { ExternalLink, Images, Languages, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useI18n } from '../i18n/translations';

export function Navbar() {
  const { lang, setLang, t } = useI18n();
  const location = useLocation();

  const isStudio = location.pathname === '/';
  const isGallery = location.pathname.startsWith('/gallery');

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-lg shadow-indigo-500/25 transition-transform group-hover:scale-105">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-white">
              MemeForge
            </span>
            <span className="block text-[11px] font-medium text-indigo-300/90">
              {t('brandSubtitle')}
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            to="/"
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              isStudio
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>{t('navStudio')}</span>
          </Link>

          <Link
            to="/gallery"
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              isGallery
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <Images className="h-4 w-4" />
            <span>{t('navGallery')}</span>
          </Link>

          <a
            href="http://127.0.0.1:8000/docs"
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-slate-200 md:inline-flex"
            title="FastAPI Swagger Documentation"
          >
            <span>{t('navApiDocs')}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-200 transition-colors hover:border-indigo-500/60 hover:text-white"
            title="Switch language (FR / EN)"
          >
            <Languages className="h-3.5 w-3.5 text-indigo-400" />
            <span>{lang.toUpperCase()}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
