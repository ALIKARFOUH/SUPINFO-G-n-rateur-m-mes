import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent,
} from 'react';
import { Move, Upload } from 'lucide-react';
import { useI18n } from '../i18n/translations';
import type { ExportFormat, ImageFilters, TextLayer } from '../types/meme';
import {
  exportCanvasToBlob,
  renderMemeToCanvas,
  type LayerBounds,
} from '../utils/canvasRenderer';

export interface MemeCanvasHandle {
  exportBlob: (format?: ExportFormat) => Promise<Blob>;
}

interface MemeCanvasProps {
  imageUrl: string | null;
  layers: TextLayer[];
  filters: ImageFilters;
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  onMoveLayer: (id: string, x: number, y: number, recordHistory?: boolean) => void;
  onFileSelected: (file: File) => void;
}

export const MemeCanvas = forwardRef<MemeCanvasHandle, MemeCanvasProps>(
  function MemeCanvas(
    {
      imageUrl,
      layers,
      filters,
      selectedLayerId,
      onSelectLayer,
      onMoveLayer,
      onFileSelected,
    },
    ref
  ) {
    const { t } = useI18n();
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const loadedImageRef = useRef<HTMLImageElement | null>(null);
    const boundsRef = useRef<LayerBounds[]>([]);

    const [imageVersion, setImageVersion] = useState(0);
    const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(null);
    const [isDragOver, setIsDragOver] = useState(false);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [snapGuides, setSnapGuides] = useState<{ x: boolean; y: boolean }>({
      x: false,
      y: false,
    });
    const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
    const dragRecordedHistoryRef = useRef(false);

    // Load base image cleanly with crossOrigin anonymous
    useEffect(() => {
      if (!imageUrl) {
        loadedImageRef.current = null;
        setImageVersion(0);
        setDimensions(null);
        return;
      }

      let cancelled = false;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        loadedImageRef.current = img;
        setDimensions({ w: img.naturalWidth, h: img.naturalHeight });
        setImageVersion((v) => v + 1);
      };
      img.onerror = () => {
        if (cancelled) return;
        loadedImageRef.current = null;
        setImageVersion(0);
      };
      img.src = imageUrl;

      return () => {
        cancelled = true;
      };
    }, [imageUrl]);

    // Real-time redraw whenever image, layers, filters, selection, or fonts update
    const redraw = useCallback(
      (showOverlay = true) => {
        const canvas = canvasRef.current;
        const img = loadedImageRef.current;
        if (!canvas || !img) return;
        boundsRef.current = renderMemeToCanvas(canvas, img, layers, filters, {
          selectedLayerId,
          showOverlay,
          snapX: snapGuides.x,
          snapY: snapGuides.y,
        });
      },
      [layers, filters, selectedLayerId, snapGuides]
    );

    useEffect(() => {
      if (imageVersion === 0) return;
      redraw(true);
      // Also redraw once web fonts finish loading
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => redraw(true));
      }
    }, [imageVersion, redraw]);

    // Expose clean export (without selection box or snap guides)
    useImperativeHandle(
      ref,
      () => ({
        exportBlob: async (format: ExportFormat = 'image/png') => {
          const canvas = canvasRef.current;
          const img = loadedImageRef.current;
          if (!canvas || !img) {
            throw new Error('No image loaded');
          }
          // Render clean frame without editor overlay
          renderMemeToCanvas(canvas, img, layers, filters, {
            showOverlay: false,
          });
          const blob = await exportCanvasToBlob(canvas, format);
          // Restore editor overlay immediately
          redraw(true);
          return blob;
        },
      }),
      [layers, filters, redraw]
    );

    const getCanvasCoords = (e: PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        px: (e.clientX - rect.left) * scaleX,
        py: (e.clientY - rect.top) * scaleY,
        nx: (e.clientX - rect.left) / rect.width,
        ny: (e.clientY - rect.top) / rect.height,
      };
    };

    const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
      const coords = getCanvasCoords(e);
      if (!coords) return;

      // Hit-test topmost layer first
      const hit = [...boundsRef.current]
        .reverse()
        .find(
          (b) =>
            coords.px >= b.x &&
            coords.px <= b.x + b.width &&
            coords.py >= b.y &&
            coords.py <= b.y + b.height
        );

      if (hit) {
        const layer = layers.find((l) => l.id === hit.id);
        if (layer) {
          onSelectLayer(layer.id);
          setDraggingId(layer.id);
          dragOffsetRef.current = {
            dx: layer.x - coords.nx,
            dy: layer.y - coords.ny,
          };
          dragRecordedHistoryRef.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      } else {
        onSelectLayer(null);
      }
    };

    const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
      if (!draggingId) return;
      const coords = getCanvasCoords(e);
      if (!coords) return;

      let nextX = Math.max(0.04, Math.min(0.96, coords.nx + dragOffsetRef.current.dx));
      let nextY = Math.max(0.04, Math.min(0.96, coords.ny + dragOffsetRef.current.dy));

      // Gentle snap to horizontal / vertical center
      const snapX = Math.abs(nextX - 0.5) < 0.02;
      const snapY = Math.abs(nextY - 0.5) < 0.02;
      if (snapX) nextX = 0.5;
      if (snapY) nextY = 0.5;
      setSnapGuides({ x: snapX, y: snapY });

      const shouldRecord = !dragRecordedHistoryRef.current;
      dragRecordedHistoryRef.current = true;
      onMoveLayer(draggingId, nextX, nextY, shouldRecord);
    };

    const handlePointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
      if (draggingId) {
        setDraggingId(null);
        setSnapGuides({ x: false, y: false });
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // ignore if capture already released
        }
      }
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        onFileSelected(file);
      }
    };

    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`studio-grid-bg relative flex min-h-[420px] flex-col items-center justify-center rounded-2xl border-2 p-4 transition-colors sm:min-h-[540px] sm:p-6 ${
          isDragOver
            ? 'border-indigo-400 bg-indigo-950/30'
            : 'border-slate-800/90'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileSelected(file);
            e.target.value = '';
          }}
        />

        {!imageUrl ? (
          <div className="flex max-w-md flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
              <Upload className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-bold text-white">{t('uploadDropTitle')}</h3>
            <p className="mt-1.5 text-sm text-slate-400">{t('uploadDropSubtitle')}</p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-500"
            >
              <Upload className="h-4 w-4" />
              {t('uploadButton')}
            </button>
          </div>
        ) : (
          <div className="flex w-full flex-col items-center gap-3">
            <div className="relative flex max-h-[65vh] w-full items-center justify-center overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/10">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`max-h-[64vh] max-w-full touch-none object-contain select-none ${
                  draggingId ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/90 px-3 py-1">
                <Move className="h-3.5 w-3.5 text-indigo-400" />
                {t('dragHint')}
              </span>
              {dimensions && (
                <span className="rounded-full border border-slate-800 bg-slate-900/90 px-3 py-1 font-mono text-[11px] text-slate-300">
                  {dimensions.w} × {dimensions.h} px
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }
);
