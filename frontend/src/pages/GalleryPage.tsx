import { useCallback, useEffect, useState } from 'react';
import { ImageOff, Loader2, Search, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { MemeCard } from '../components/MemeCard';
import { ShareModal } from '../components/ShareModal';
import { useI18n } from '../i18n/translations';
import { deleteMeme, fetchMemes, likeMeme } from '../services/api';
import type { MemeRecord } from '../types/meme';

interface GalleryPageProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function GalleryPage({ onNotify }: GalleryPageProps) {
  const { t } = useI18n();
  const navigate = useNavigate();

  const [memes, setMemes] = useState<MemeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sort, setSort] = useState<'newest' | 'popular'>('newest');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [shareTarget, setShareTarget] = useState<MemeRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchMemes({
        q: debouncedQuery,
        sort,
        page,
        limit: 12,
      });
      setMemes(data.items);
      setPages(data.pages);
      setTotal(data.total);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load gallery';
      onNotify('error', msg);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, sort, page, onNotify]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const handleLike = async (id: string) => {
    try {
      const res = await likeMeme(id);
      setMemes((prev) =>
        prev.map((m) => (m.id === id ? { ...m, likes: res.likes } : m))
      );
    } catch {
      onNotify('error', 'Failed to like meme');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await deleteMeme(id);
      onNotify('success', t('deletedToast'));
      loadGallery();
    } catch {
      onNotify('error', 'Failed to delete meme');
    }
  };

  const handleRemix = (meme: MemeRecord) => {
    navigate('/', { state: { remixMeme: meme } });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {t('galleryTitle')}
            <span className="ml-2.5 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-sm font-bold text-indigo-300">
              {total}
            </span>
          </h1>
          <p className="mt-1 text-sm text-slate-400">{t('gallerySubtitle')}</p>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-72 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900 py-2 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as 'newest' | 'popular');
              setPage(1);
            }}
            className="rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="newest">{t('sortNewest')}</option>
            <option value="popular">{t('sortPopular')}</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex min-h-[340px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
        </div>
      ) : memes.length === 0 ? (
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800/90 text-slate-400">
            <ImageOff className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-white">{t('galleryEmptyTitle')}</h3>
          <p className="mt-1 max-w-sm text-sm text-slate-400">
            {t('galleryEmptyDesc')}
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-500"
          >
            <Sparkles className="h-4 w-4" />
            {t('createFirstMeme')}
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {memes.map((meme) => (
              <MemeCard
                key={meme.id}
                meme={meme}
                onLike={handleLike}
                onShare={setShareTarget}
                onRemix={handleRemix}
                onDelete={handleDelete}
              />
            ))}
          </div>

          {pages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
              >
                {t('previous')}
              </button>
              <span className="text-xs font-medium text-slate-400">
                {page} / {pages}
              </span>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
              >
                {t('next')}
              </button>
            </div>
          )}
        </>
      )}

      <ShareModal
        meme={shareTarget}
        onClose={() => setShareTarget(null)}
        onNotify={onNotify}
      />
    </main>
  );
}
