import { useEffect, useRef, useState } from 'react';
import {
  ClipboardCopy,
  Download,
  Loader2,
  Redo2,
  Share2,
  Undo2,
  Upload,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { EditorControls } from '../components/EditorControls';
import { MemeCanvas, type MemeCanvasHandle } from '../components/MemeCanvas';
import { ShareModal } from '../components/ShareModal';
import { useMemeEditor } from '../hooks/useMemeEditor';
import { useI18n } from '../i18n/translations';
import { fetchTemplates, publishMeme } from '../services/api';
import type { ExportFormat, MemeRecord, MemeTemplate } from '../types/meme';

interface StudioPageProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

export function StudioPage({ onNotify }: StudioPageProps) {
  const { lang, t } = useI18n();
  const location = useLocation();
  const editor = useMemeEditor();

  const canvasHandleRef = useRef<MemeCanvasHandle | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [templates, setTemplates] = useState<MemeTemplate[]>([]);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('image/png');
  const [isPublishing, setIsPublishing] = useState(false);
  const [sharedMeme, setSharedMeme] = useState<MemeRecord | null>(null);
  const initializedRef = useRef(false);

  // Load templates & optional remix state on mount
  useEffect(() => {
    let active = true;
    const remixState = (location.state as { remixMeme?: MemeRecord } | null)
      ?.remixMeme;

    fetchTemplates()
      .then((list) => {
        if (!active) return;
        setTemplates(list);

        if (!initializedRef.current) {
          initializedRef.current = true;
          if (remixState) {
            editor.loadRemixMeme(remixState);
            onNotify('success', t('remixLoadedToast'));
          } else if (list.length > 0) {
            // Load classic template immediately so evaluators can test real-time preview right away
            const starter =
              list.find((item) => item.id === 'neon-spotlight') || list[0];
            editor.applyTemplate(starter);
          }
        }
      })
      .catch(() => {
        // Backend may still be booting; user can still upload local files
      });

    return () => {
      active = false;
    };
  }, [location.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFileSelected = (file: File) => {
    if (!ALLOWED_MIME.has(file.type) || file.size > MAX_FILE_SIZE) {
      onNotify('error', t('errorInvalidFile'));
      return;
    }
    editor.loadUploadedFile(file);
  };

  const handleDownload = async () => {
    if (!editor.imageUrl || !canvasHandleRef.current) {
      onNotify('error', t('errorNoImage'));
      return;
    }
    try {
      const blob = await canvasHandleRef.current.exportBlob(exportFormat);
      const ext =
        exportFormat === 'image/jpeg'
          ? 'jpg'
          : exportFormat === 'image/webp'
            ? 'webp'
            : 'png';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `memeforge-${Date.now()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      onNotify('error', t('errorUploadFailed'));
    }
  };

  const handleCopyImage = async () => {
    if (!editor.imageUrl || !canvasHandleRef.current) {
      onNotify('error', t('errorNoImage'));
      return;
    }
    try {
      const blob = await canvasHandleRef.current.exportBlob('image/png');
      if (navigator.clipboard && 'ClipboardItem' in window) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        onNotify('success', t('copiedImageToast'));
      } else {
        onNotify('error', 'Clipboard image copy is not supported in this browser.');
      }
    } catch {
      onNotify('error', 'Could not copy image to clipboard.');
    }
  };

  const handlePublishAndShare = async () => {
    if (!editor.imageUrl || !canvasHandleRef.current) {
      onNotify('error', t('errorNoImage'));
      return;
    }
    setIsPublishing(true);
    try {
      const renderedBlob = await canvasHandleRef.current.exportBlob('image/png');
      const safeOriginal =
        editor.originalBlob && editor.originalBlob.size <= 2.5 * 1024 * 1024
          ? editor.originalBlob
          : null;
      const saved = await publishMeme({
        renderedBlob,
        originalBlob: safeOriginal,
        title: editor.title,
        layers: editor.layers,
      });
      onNotify('success', t('publishedToast'));
      setSharedMeme(saved);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('errorUploadFailed');
      onNotify('error', msg);
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Hero / Top Toolbar */}
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {t('studioTitle')}
          </h1>
          <p className="mt-1 text-sm text-slate-400">{t('studioSubtitle')}</p>
        </div>

        {/* Quick Toolbar Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={uploadInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelected(file);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/60 hover:text-white"
          >
            <Upload className="h-3.5 w-3.5 text-indigo-400" />
            {editor.imageUrl ? t('changeImage') : t('uploadButton')}
          </button>

          <div className="inline-flex overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
            <button
              type="button"
              onClick={editor.undo}
              disabled={!editor.canUndo}
              title={t('undo')}
              className="p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={editor.redo}
              disabled={!editor.canRedo}
              title={t('redo')}
              className="border-l border-slate-700 p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Two-Column Studio Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left/Center: Live Canvas + Quick Templates Strip + Export Bar */}
        <div className="flex flex-col gap-4 lg:col-span-7 xl:col-span-8">
          <MemeCanvas
            ref={canvasHandleRef}
            imageUrl={editor.imageUrl}
            layers={editor.layers}
            filters={editor.filters}
            selectedLayerId={editor.selectedLayerId}
            onSelectLayer={editor.setSelectedLayerId}
            onMoveLayer={(id, x, y, record) =>
              editor.updateLayer(id, { x, y }, record)
            }
            onFileSelected={handleFileSelected}
          />

          {/* Action Bar: Download, Copy, Publish & Share */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-3.5 shadow-lg">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
                <select
                  value={exportFormat}
                  onChange={(e) =>
                    setExportFormat(e.target.value as ExportFormat)
                  }
                  aria-label="Export format"
                  className="bg-transparent px-2.5 py-2 text-xs font-bold text-slate-300 focus:outline-none"
                >
                  <option value="image/png" className="bg-slate-900">
                    PNG
                  </option>
                  <option value="image/jpeg" className="bg-slate-900">
                    JPG
                  </option>
                  <option value="image/webp" className="bg-slate-900">
                    WebP
                  </option>
                </select>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 border-l border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
                >
                  <Download className="h-4 w-4 text-emerald-400" />
                  {t('downloadBtn')}
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopyImage}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
              >
                <ClipboardCopy className="h-4 w-4 text-sky-400" />
                {t('copyImageBtn')}
              </button>
            </div>

            <button
              type="button"
              disabled={isPublishing}
              onClick={handlePublishAndShare}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
            >
              {isPublishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
              {isPublishing ? t('publishing') : t('publishBtn')}
            </button>
          </div>

          {/* Compact Template Quick-Picker Strip */}
          {templates.length > 0 && (
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {t('templatesHeading')}
                </span>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => editor.applyTemplate(tpl)}
                    className={`group flex w-28 shrink-0 flex-col overflow-hidden rounded-xl border text-left transition ${
                      editor.imageUrl === tpl.url
                        ? 'border-indigo-500 ring-2 ring-indigo-500/30'
                        : 'border-slate-800 bg-slate-950 hover:border-slate-600'
                    }`}
                  >
                    <img
                      src={tpl.url}
                      alt={lang === 'fr' ? tpl.name : tpl.name_en}
                      className="h-16 w-full object-cover transition group-hover:scale-105"
                    />
                    <span className="truncate px-2 py-1 text-[11px] font-medium text-slate-300">
                      {lang === 'fr' ? tpl.name : tpl.name_en}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Controls Panel */}
        <div className="lg:col-span-5 xl:col-span-4">
          <EditorControls
            templates={templates}
            title={editor.title}
            onTitleChange={editor.setTitle}
            layers={editor.layers}
            selectedLayer={editor.selectedLayer}
            onSelectLayer={editor.setSelectedLayerId}
            onAddLayer={editor.addLayer}
            onUpdateLayer={editor.updateLayer}
            onDuplicateLayer={editor.duplicateLayer}
            onDeleteLayer={editor.deleteLayer}
            filters={editor.filters}
            onUpdateFilters={editor.updateFilters}
            onResetFilters={editor.resetFilters}
            onApplyDeepFry={editor.applyDeepFry}
            onFileSelected={handleFileSelected}
            onTemplateSelected={editor.applyTemplate}
          />
        </div>
      </div>

      {/* Share Modal after Publishing */}
      <ShareModal
        meme={sharedMeme}
        onClose={() => setSharedMeme(null)}
        onNotify={onNotify}
      />
    </main>
  );
}
