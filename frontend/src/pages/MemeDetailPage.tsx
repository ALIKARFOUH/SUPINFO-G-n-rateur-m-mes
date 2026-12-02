import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Heart,
  Loader2,
  Share2,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ShareModal } from '../components/ShareModal';
import { useI18n } from '../i18n/translations';
import { fetchMemeById, getMemeDownloadUrl, likeMeme } from '../services/api';
import type { MemeRecord } from '../types/meme';

interface MemeDetailPageProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function MemeDetailPage({ onNotify }: MemeDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const { lang, t } = useI18n();
  const navigate = useNavigate();

  const [meme, setMeme] = useState<MemeRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [showShare, setShowShare] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);
    fetchMemeById(id)
      .then((data) => setMeme(data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  const handleLike = async () => {
    if (!meme) return;
    try {
      const res = await likeMeme(meme.id);
      setMeme({ ...meme, likes: res.likes });
    } catch {
      onNotify('error', 'Failed to like meme');
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </main>
    );
  }

  if (notFound || !meme) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-white">{t('memeNotFound')}</h1>
        <p className="mt-2 text-sm text-slate-400">{t('memeNotFoundDesc')}</p>
        <Link
          to="/gallery"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('backToGallery')}
        </Link>
      </main>
    );
  }

  const createdStr = new Date(meme.created_at).toLocaleString(
    lang === 'fr' ? 'fr-FR' : 'en-US',
    { dateStyle: 'medium', timeStyle: 'short' }
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <Link
        to="/gallery"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('backToGallery')}
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Full Meme Display */}
        <div className="flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-8">
          <img
            src={meme.meme_url}
            alt={meme.title}
            className="max-h-[70vh] rounded-xl object-contain shadow-2xl"
          />
        </div>

        {/* Metadata & Actions Sidebar */}
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-4">
          <div className="flex flex-col gap-4">
            <h1 className="text-xl font-extrabold text-white">{meme.title}</h1>

            <dl className="flex flex-col gap-2.5 border-y border-slate-800 py-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-400">{t('createdOn')}</dt>
                <dd className="font-medium text-slate-200">{createdStr}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">{t('dimensions')}</dt>
                <dd className="font-mono text-slate-200">
                  {meme.width} × {meme.height} px
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">{t('likesLabel')}</dt>
                <dd className="font-bold text-rose-400">{meme.likes}</dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleLike}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-sm font-bold text-rose-200 transition hover:bg-rose-500/25"
            >
              <Heart className="h-4 w-4 text-rose-400" />
              {t('likesLabel')} ({meme.likes})
            </button>

            <a
              href={getMemeDownloadUrl(meme.id)}
              download
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500"
            >
              <Download className="h-4 w-4" />
              {t('downloadBtn')} (PNG)
            </a>

            <button
              type="button"
              onClick={() => setShowShare(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
            >
              <Share2 className="h-4 w-4" />
              {t('share')}
            </button>

            <button
              type="button"
              onClick={() => navigate('/', { state: { remixMeme: meme } })}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white"
            >
              <Sparkles className="h-4 w-4 text-indigo-400" />
              {t('remix')}
            </button>
          </div>
        </div>
      </div>

      <ShareModal
        meme={showShare ? meme : null}
        onClose={() => setShowShare(false)}
        onNotify={onNotify}
      />
    </main>
  );
}
