import { Check, Copy, Download, ExternalLink, Share2, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/translations';
import { getMemeDownloadUrl } from '../services/api';
import type { MemeRecord } from '../types/meme';

interface ShareModalProps {
  meme: MemeRecord | null;
  onClose: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function ShareModal({ meme, onClose, onNotify }: ShareModalProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  if (!meme) return null;

  const shareUrl = `${window.location.origin}/meme/${meme.id}`;
  const shareText = `${meme.title || 'Check out my meme!'} — MemeForge`;

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);

  const socialLinks = [
    {
      name: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      classes: 'bg-slate-900 hover:bg-black border-slate-700 text-white',
    },
    {
      name: 'WhatsApp',
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      classes: 'bg-emerald-600/20 hover:bg-emerald-600/35 border-emerald-500/40 text-emerald-200',
    },
    {
      name: 'Reddit',
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}`,
      classes: 'bg-orange-600/20 hover:bg-orange-600/35 border-orange-500/40 text-orange-200',
    },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      classes: 'bg-sky-600/20 hover:bg-sky-600/35 border-sky-500/40 text-sky-200',
    },
  ];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onNotify('success', t('copiedLinkToast'));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('error', 'Clipboard unavailable');
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: meme.title,
        text: shareText,
        url: shareUrl,
      });
    } catch {
      // User cancelled share dialog
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Share2 className="h-5 w-5 text-indigo-400" />
            <h3 className="text-base font-bold text-white">{t('shareModalTitle')}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-col gap-4 p-5">
          <div className="flex justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950 p-2">
            <img
              src={meme.meme_url}
              alt={meme.title}
              className="max-h-56 rounded-lg object-contain"
            />
          </div>

          {/* Share URL copy box */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-400">
              {t('shareLinkLabel')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {t('copyLink')}
              </button>
            </div>
          </div>

          {/* Social Share Links */}
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-400">
              {t('shareOnSocial')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {socialLinks.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${item.classes}`}
                >
                  <span>{item.name}</span>
                  <ExternalLink className="h-3 w-3 opacity-75" />
                </a>
              ))}
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
            <div className="flex gap-2">
              <a
                href={getMemeDownloadUrl(meme.id)}
                download
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                {t('downloadBtn')}
              </a>

              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  {t('nativeShare')}
                </button>
              )}
            </div>

            <Link
              to={`/meme/${meme.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
            >
              {t('openFullPage')}
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
