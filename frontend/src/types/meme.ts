export type Lang = 'fr' | 'en';

export type TextAlign = 'left' | 'center' | 'right';

export type ExportFormat = 'image/png' | 'image/jpeg' | 'image/webp';

export interface TextLayer {
  id: string;
  text: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  fontSize: number; // px at 900px reference width
  fontFamily: string;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  align: TextAlign;
  uppercase: boolean;
  rotation: number; // degrees -45..45
  shadow: boolean;
}

export interface ImageFilters {
  brightness: number; // 50..180 (default 100)
  contrast: number; // 50..220 (default 100)
  saturate: number; // 0..250 (default 100)
  grayscale: boolean;
}

export const DEFAULT_FILTERS: ImageFilters = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  grayscale: false,
};

export interface MemeRecord {
  id: string;
  title: string;
  meme_url: string;
  thumbnail_url: string;
  original_url: string | null;
  layers: TextLayer[];
  width: number;
  height: number;
  likes: number;
  created_at: string;
}

export interface MemeListResponse {
  items: MemeRecord[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface MemeTemplate {
  id: string;
  name: string;
  name_en: string;
  category: string;
  url: string;
  width: number;
  height: number;
  default_layers: TextLayer[];
}
