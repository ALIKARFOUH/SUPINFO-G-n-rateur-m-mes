import { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Copy,
  Flame,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { AVAILABLE_FONTS } from '../hooks/useMemeEditor';
import { useI18n } from '../i18n/translations';
import type { ImageFilters, MemeTemplate, TextAlign, TextLayer } from '../types/meme';

type PanelTab = 'image' | 'text' | 'filters';

interface EditorControlsProps {
  templates: MemeTemplate[];
  title: string;
  onTitleChange: (title: string) => void;
  layers: TextLayer[];
  selectedLayer: TextLayer | null;
  onSelectLayer: (id: string) => void;
  onAddLayer: () => void;
  onUpdateLayer: (id: string, patch: Partial<TextLayer>) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  filters: ImageFilters;
  onUpdateFilters: (patch: Partial<ImageFilters>) => void;
  onResetFilters: () => void;
  onApplyDeepFry: () => void;
  onFileSelected: (file: File) => void;
  onTemplateSelected: (tpl: MemeTemplate) => void;
}

export function EditorControls({
  templates,
  title,
  onTitleChange,
  layers,
  selectedLayer,
  onSelectLayer,
  onAddLayer,
  onUpdateLayer,
  onDuplicateLayer,
  onDeleteLayer,
  filters,
  onUpdateFilters,
  onResetFilters,
  onApplyDeepFry,
  onFileSelected,
  onTemplateSelected,
}: EditorControlsProps) {
  const { lang, t } = useI18n();
  const [activeTab, setActiveTab] = useState<PanelTab>('text');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <aside className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/70 shadow-xl backdrop-blur-sm">
      {/* Studio Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-800 p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('image')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition ${
            activeTab === 'image'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          <span className="truncate">{t('tabImage')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('text')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition ${
            activeTab === 'text'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
        >
          <Type className="h-4 w-4" />
          <span className="truncate">{t('tabText')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('filters')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition ${
            activeTab === 'filters'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
        >
          <Sliders className="h-4 w-4" />
          <span className="truncate">{t('tabFilters')}</span>
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex flex-1 flex-col gap-5 p-4 sm:p-5">
        {/* Title input always accessible */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            {t('memeTitleLabel')}
          </label>
          <input
            type="text"
            value={title}
            maxLength={140}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={t('memeTitlePlaceholder')}
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {/* IMAGE & TEMPLATES TAB */}
        {activeTab === 'image' && (
          <div className="flex flex-col gap-4">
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

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-500/60 bg-indigo-500/10 px-4 py-3 text-sm font-semibold text-indigo-300 transition hover:bg-indigo-500/20 hover:text-white"
            >
              <Upload className="h-4 w-4" />
              {t('uploadButton')}
            </button>

            <div>
              <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                {t('templatesHeading')}
              </h4>
              <div className="grid grid-cols-2 gap-2.5">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      onTemplateSelected(tpl);
                      setActiveTab('text');
                    }}
                    className="group overflow-hidden rounded-xl border border-slate-800 bg-slate-950/80 text-left transition hover:border-indigo-500/70"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
                      <img
                        src={tpl.url}
                        alt={lang === 'fr' ? tpl.name : tpl.name_en}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-2">
                      <p className="truncate text-xs font-semibold text-slate-200 group-hover:text-white">
                        {lang === 'fr' ? tpl.name : tpl.name_en}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TEXT LAYERS TAB */}
        {activeTab === 'text' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {t('layersHeading')} ({layers.length})
              </h4>
              <button
                type="button"
                onClick={onAddLayer}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/90 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('addTextLayer')}
              </button>
            </div>

            {/* Layer selector pills */}
            <div className="flex flex-wrap gap-1.5">
              {layers.map((layer, index) => {
                const isSelected = selectedLayer?.id === layer.id;
                const label = layer.text.trim()
                  ? layer.text.trim().slice(0, 18)
                  : `#${index + 1}`;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => onSelectLayer(layer.id)}
                    className={`max-w-[140px] truncate rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      isSelected
                        ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200'
                        : 'border-slate-700/80 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {index + 1}. {label}
                  </button>
                );
              })}
            </div>

            {!selectedLayer ? (
              <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
                {t('noLayerSelected')}
              </p>
            ) : (
              <div className="flex flex-col gap-3.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                {/* Caption textarea */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    {t('textContent')}
                  </label>
                  <textarea
                    rows={2}
                    value={selectedLayer.text}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, { text: e.target.value })
                    }
                    placeholder={t('textPlaceholder')}
                    className="w-full resize-none rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-semibold text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Font family */}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    {t('fontFamily')}
                  </label>
                  <select
                    value={selectedLayer.fontFamily}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, {
                        fontFamily: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {AVAILABLE_FONTS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Font size & Stroke width sliders */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-slate-300">
                      <span>{t('fontSize')}</span>
                      <span className="font-mono text-indigo-300">
                        {selectedLayer.fontSize}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={18}
                      max={110}
                      value={selectedLayer.fontSize}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, {
                          fontSize: Number(e.target.value),
                        })
                      }
                      className="w-full accent-indigo-500"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-xs text-slate-300">
                      <span>{t('strokeWidth')}</span>
                      <span className="font-mono text-indigo-300">
                        {selectedLayer.strokeWidth}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={14}
                      value={selectedLayer.strokeWidth}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, {
                          strokeWidth: Number(e.target.value),
                        })
                      }
                      className="w-full accent-indigo-500"
                    />
                  </div>
                </div>

                {/* Colors */}
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center justify-between rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300">
                    <span>{t('textColor')}</span>
                    <input
                      type="color"
                      value={selectedLayer.color}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, { color: e.target.value })
                      }
                      className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </label>

                  <label className="flex items-center justify-between rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300">
                    <span>{t('strokeColor')}</span>
                    <input
                      type="color"
                      value={selectedLayer.strokeColor}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, {
                          strokeColor: e.target.value,
                        })
                      }
                      className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </label>
                </div>

                {/* Rotation */}
                <div>
                  <div className="mb-1 flex justify-between text-xs text-slate-300">
                    <span>{t('rotation')}</span>
                    <span className="font-mono text-indigo-300">
                      {selectedLayer.rotation}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={selectedLayer.rotation}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, {
                        rotation: Number(e.target.value),
                      })
                    }
                    className="w-full accent-indigo-500"
                  />
                </div>

                {/* Alignment + toggles */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex overflow-hidden rounded-lg border border-slate-700 bg-slate-900">
                    {(
                      [
                        ['left', AlignLeft],
                        ['center', AlignCenter],
                        ['right', AlignRight],
                      ] as const
                    ).map(([align, Icon]) => (
                      <button
                        key={align}
                        type="button"
                        onClick={() =>
                          onUpdateLayer(selectedLayer.id, {
                            align: align as TextAlign,
                          })
                        }
                        className={`p-2 transition ${
                          selectedLayer.align === align
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        title={align}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(selectedLayer.id, {
                          uppercase: !selectedLayer.uppercase,
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                        selectedLayer.uppercase
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      AA
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(selectedLayer.id, {
                          shadow: !selectedLayer.shadow,
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        selectedLayer.shadow
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {t('shadow')}
                    </button>
                  </div>
                </div>

                {/* Layer Actions */}
                <div className="flex items-center justify-between border-t border-slate-800 pt-2.5">
                  <button
                    type="button"
                    onClick={() => onDuplicateLayer(selectedLayer.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {t('duplicate')}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteLayer(selectedLayer.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-400 transition hover:bg-rose-950/60 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t('delete')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* FILTERS TAB */}
        {activeTab === 'filters' && (
          <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-300">
                <span>{t('brightness')}</span>
                <span className="font-mono text-indigo-300">{filters.brightness}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={180}
                value={filters.brightness}
                onChange={(e) =>
                  onUpdateFilters({ brightness: Number(e.target.value) })
                }
                className="w-full accent-indigo-500"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-300">
                <span>{t('contrast')}</span>
                <span className="font-mono text-indigo-300">{filters.contrast}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={220}
                value={filters.contrast}
                onChange={(e) =>
                  onUpdateFilters({ contrast: Number(e.target.value) })
                }
                className="w-full accent-indigo-500"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-300">
                <span>{t('saturation')}</span>
                <span className="font-mono text-indigo-300">{filters.saturate}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={250}
                value={filters.saturate}
                onChange={(e) =>
                  onUpdateFilters({ saturate: Number(e.target.value) })
                }
                className="w-full accent-indigo-500"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200">
              <span>{t('grayscale')}</span>
              <input
                type="checkbox"
                checked={filters.grayscale}
                onChange={(e) => onUpdateFilters({ grayscale: e.target.checked })}
                className="h-4 w-4 accent-indigo-500"
              />
            </label>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onApplyDeepFry}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25"
              >
                <Flame className="h-3.5 w-3.5" />
                {t('deepFryPreset')}
              </button>

              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('resetFilters')}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
