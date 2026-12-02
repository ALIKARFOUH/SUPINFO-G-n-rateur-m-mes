import { useCallback, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ToastContainer, type ToastMessage } from './components/Toast';
import {
  I18nContext,
  translations,
  type TranslationKeys,
} from './i18n/translations';
import { GalleryPage } from './pages/GalleryPage';
import { MemeDetailPage } from './pages/MemeDetailPage';
import { StudioPage } from './pages/StudioPage';
import type { Lang } from './types/meme';

export default function App() {
  const [lang, setLang] = useState<Lang>('fr');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === 'fr'
        ? 'MemeForge — SUPINFO Générateur de Mèmes'
        : 'MemeForge — SUPINFO Meme Generator';
  }, [lang]);

  const i18nValue = useMemo(
    () => ({
      lang,
      setLang,
      t: (key: TranslationKeys) => translations[lang][key],
    }),
    [lang]
  );

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return (
    <I18nContext.Provider value={i18nValue}>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-950 text-slate-100">
          <Navbar />
          <Routes>
            <Route path="/" element={<StudioPage onNotify={notify} />} />
            <Route path="/gallery" element={<GalleryPage onNotify={notify} />} />
            <Route
              path="/meme/:id"
              element={<MemeDetailPage onNotify={notify} />}
            />
          </Routes>
          <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        </div>
      </BrowserRouter>
    </I18nContext.Provider>
  );
}
