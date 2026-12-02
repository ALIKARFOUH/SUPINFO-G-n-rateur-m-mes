import { Download, Heart, Share2, Sparkles, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/translations';
import { getMemeDownloadUrl } from '../services/api';
import type { MemeRecord } from '../types/meme';

interface MemeCardProps {
  meme: MemeRecord;
  onLike: (id: string) => void;
  onShare: (meme: MemeRecord) => void;
  onRemix: (meme: MemeRecord) => void;
  onDelete: (id: string) => void;
}

export function MemeCard({
  meme,
  onLike,
  onShare,
  onRemix,
  onDelete,
}: MemeCardProps) {
  const { lang, t } = useI18n();
  const formattedDate = new Date(meme.created_at).toLocaleDateString(
    lang === 'fr' ? 'fr-FR' : 'en-US',
    { day: 'numeric', month: 'short', year: 'numeric' }
  );

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/75 shadow-lg transition hover:border-indigo-500/50 hover:shadow-indigo-500/10">
      <Link
        to={`/meme/${meme.id}`}
        className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-950"
      >
        <img
          src={meme.thumbnail_url}
          alt={meme.title}
          loading="lazy"
          className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <Link
            to={`/meme/${meme.id}`}
            className="line-clamp-1 text-sm font-bold text-white transition hover:text-indigo-300"
          >
            {meme.title}
          </Link>
          <p className="mt-0.5 text-xs text-slate-400">
            {formattedDate} · {meme.width}×{meme.height}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={() => onLike(meme.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300"
            title={t('likesLabel')}
          >
            <Heart className="h-3.5 w-3.5 text-rose-400" />
            <span>{meme.likes}</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onRemix(meme)}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-500/20 hover:text-indigo-300"
              title={t('remix')}
            >
              <Sparkles className="h-4 w-4" />
            </button>

            <a
              href={getMemeDownloadUrl(meme.id)}
              download
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-500/20 hover:text-emerald-300"
              title={t('downloadBtn')}
            >
              <Download className="h-4 w-4" />
            </a>

            <button
              type="button"
              onClick={() => onShare(meme)}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-sky-500/20 hover:text-sky-300"
              title={t('share')}
            >
              <Share2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onDelete(meme.id)}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-400"
              title={t('delete')}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
