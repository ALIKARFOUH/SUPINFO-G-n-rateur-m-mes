import { useCallback, useState } from 'react';
import {
  DEFAULT_FILTERS,
  type ImageFilters,
  type MemeRecord,
  type MemeTemplate,
  type TextLayer,
} from '../types/meme';

export const AVAILABLE_FONTS = [
  { label: 'Anton (Classique Mème)', value: 'Anton' },
  { label: 'Oswald Bold', value: 'Oswald' },
  { label: 'Montserrat Black', value: 'Montserrat' },
  { label: 'Comic Neue', value: 'Comic Neue' },
  { label: 'Inter Bold', value: 'Inter' },
];

export function createDefaultLayers(): TextLayer[] {
  return [
    {
      id: `layer-${Date.now()}-top`,
      text: 'QUAND TON CODE MARCHE',
      x: 0.5,
      y: 0.12,
      fontSize: 50,
      fontFamily: 'Anton',
      color: '#FFFFFF',
      strokeColor: '#000000',
      strokeWidth: 6,
      align: 'center',
      uppercase: true,
      rotation: 0,
      shadow: true,
    },
    {
      id: `layer-${Date.now()}-bottom`,
      text: 'DU PREMIER COUP',
      x: 0.5,
      y: 0.88,
      fontSize: 50,
      fontFamily: 'Anton',
      color: '#FFFFFF',
      strokeColor: '#000000',
      strokeWidth: 6,
      align: 'center',
      uppercase: true,
      rotation: 0,
      shadow: true,
    },
  ];
}

interface EditorSnapshot {
  layers: TextLayer[];
  filters: ImageFilters;
}

export function useMemeEditor() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [originalBlob, setOriginalBlob] = useState<Blob | null>(null);
  const [title, setTitle] = useState<string>('');
  const [layers, setLayers] = useState<TextLayer[]>(() => createDefaultLayers());
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(
    () => layers[0]?.id ?? null
  );
  const [filters, setFilters] = useState<ImageFilters>(DEFAULT_FILTERS);

  const [past, setPast] = useState<EditorSnapshot[]>([]);
  const [future, setFuture] = useState<EditorSnapshot[]>([]);

  const pushHistory = useCallback(
    (currentLayers: TextLayer[], currentFilters: ImageFilters) => {
      setPast((prev) => [
        ...prev.slice(-24),
        {
          layers: currentLayers.map((l) => ({ ...l })),
          filters: { ...currentFilters },
        },
      ]);
      setFuture([]);
    },
    []
  );

  const undo = useCallback(() => {
    setPast((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setFuture((f) => [
        { layers: layers.map((l) => ({ ...l })), filters: { ...filters } },
        ...f.slice(0, 24),
      ]);
      setLayers(previous.layers);
      setFilters(previous.filters);
      return prev.slice(0, -1);
    });
  }, [layers, filters]);

  const redo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      setPast((p) => [
        ...p.slice(-24),
        { layers: layers.map((l) => ({ ...l })), filters: { ...filters } },
      ]);
      setLayers(next.layers);
      setFilters(next.filters);
      return prev.slice(1);
    });
  }, [layers, filters]);

  const updateLayer = useCallback(
    (id: string, patch: Partial<TextLayer>, recordHistory = true) => {
      if (recordHistory) {
        pushHistory(layers, filters);
      }
      setLayers((prev) =>
        prev.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer))
      );
    },
    [layers, filters, pushHistory]
  );

  const addLayer = useCallback(() => {
    pushHistory(layers, filters);
    const newLayer: TextLayer = {
      id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: 'NOUVEAU TEXTE',
      x: 0.5,
      y: 0.5,
      fontSize: 46,
      fontFamily: 'Anton',
      color: '#FFFFFF',
      strokeColor: '#000000',
      strokeWidth: 6,
      align: 'center',
      uppercase: true,
      rotation: 0,
      shadow: true,
    };
    setLayers((prev) => [...prev, newLayer]);
    setSelectedLayerId(newLayer.id);
  }, [layers, filters, pushHistory]);

  const duplicateLayer = useCallback(
    (id: string) => {
      const target = layers.find((l) => l.id === id);
      if (!target) return;
      pushHistory(layers, filters);
      const copy: TextLayer = {
        ...target,
        id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        y: Math.min(0.92, target.y + 0.08),
      };
      setLayers((prev) => [...prev, copy]);
      setSelectedLayerId(copy.id);
    },
    [layers, filters, pushHistory]
  );

  const deleteLayer = useCallback(
    (id: string) => {
      pushHistory(layers, filters);
      setLayers((prev) => {
        const remaining = prev.filter((l) => l.id !== id);
        if (selectedLayerId === id) {
          setSelectedLayerId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
    },
    [layers, filters, selectedLayerId, pushHistory]
  );

  const updateFilters = useCallback(
    (patch: Partial<ImageFilters>) => {
      pushHistory(layers, filters);
      setFilters((prev) => ({ ...prev, ...patch }));
    },
    [layers, filters, pushHistory]
  );

  const resetFilters = useCallback(() => {
    pushHistory(layers, filters);
    setFilters(DEFAULT_FILTERS);
  }, [layers, filters, pushHistory]);

  const applyDeepFry = useCallback(() => {
    pushHistory(layers, filters);
    setFilters({
      brightness: 118,
      contrast: 210,
      saturate: 240,
      grayscale: false,
    });
  }, [layers, filters, pushHistory]);

  const loadUploadedFile = useCallback((file: File) => {
    const objectUrl = URL.createObjectURL(file);
    setImageUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return objectUrl;
    });
    setOriginalBlob(file);
  }, []);

  const applyTemplate = useCallback(async (tpl: MemeTemplate) => {
    setImageUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return tpl.url;
    });
    const clonedLayers = tpl.default_layers.map((l, idx) => ({
      ...l,
      id: `layer-${Date.now()}-${idx}`,
    }));
    setLayers(clonedLayers);
    setSelectedLayerId(clonedLayers[0]?.id ?? null);
    setFilters(DEFAULT_FILTERS);
    setPast([]);
    setFuture([]);

    try {
      const res = await fetch(tpl.url);
      if (res.ok) {
        setOriginalBlob(await res.blob());
      }
    } catch {
      setOriginalBlob(null);
    }
  }, []);

  const loadRemixMeme = useCallback(async (meme: MemeRecord) => {
    const baseImgUrl = meme.original_url || meme.meme_url;
    setImageUrl(baseImgUrl);
    setTitle(`${meme.title} (Remix)`);
    const clonedLayers =
      meme.layers && meme.layers.length > 0
        ? meme.layers.map((l, idx) => ({
            ...l,
            id: `layer-${Date.now()}-${idx}`,
          }))
        : createDefaultLayers();
    setLayers(clonedLayers);
    setSelectedLayerId(clonedLayers[0]?.id ?? null);
    setFilters(DEFAULT_FILTERS);
    setPast([]);
    setFuture([]);

    try {
      const res = await fetch(baseImgUrl);
      if (res.ok) {
        setOriginalBlob(await res.blob());
      }
    } catch {
      setOriginalBlob(null);
    }
  }, []);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null;

  return {
    imageUrl,
    originalBlob,
    title,
    setTitle,
    layers,
    selectedLayerId,
    selectedLayer,
    setSelectedLayerId,
    filters,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    updateLayer,
    addLayer,
    duplicateLayer,
    deleteLayer,
    updateFilters,
    resetFilters,
    applyDeepFry,
    loadUploadedFile,
    applyTemplate,
    loadRemixMeme,
  };
}
