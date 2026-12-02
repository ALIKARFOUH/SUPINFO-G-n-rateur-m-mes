import type { MemeListResponse, MemeRecord, MemeTemplate, TextLayer } from '../types/meme';

const API_BASE = '/api/v1';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.detail) {
        message = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export async function fetchTemplates(): Promise<MemeTemplate[]> {
  const res = await fetch(`${API_BASE}/templates`);
  return handleResponse<MemeTemplate[]>(res);
}

export async function fetchMemes(params: {
  q?: string;
  sort?: 'newest' | 'popular';
  page?: number;
  limit?: number;
}): Promise<MemeListResponse> {
  const searchParams = new URLSearchParams();
  if (params.q && params.q.trim()) searchParams.set('q', params.q.trim());
  if (params.sort) searchParams.set('sort', params.sort);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const res = await fetch(`${API_BASE}/memes?${searchParams.toString()}`);
  return handleResponse<MemeListResponse>(res);
}

export async function fetchMemeById(id: string): Promise<MemeRecord> {
  const res = await fetch(`${API_BASE}/memes/${encodeURIComponent(id)}`);
  return handleResponse<MemeRecord>(res);
}

export async function publishMeme(payload: {
  renderedBlob: Blob;
  originalBlob?: Blob | null;
  title: string;
  layers: TextLayer[];
}): Promise<MemeRecord> {
  const formData = new FormData();
  formData.append('image', payload.renderedBlob, 'meme.png');
  if (payload.originalBlob) {
    formData.append('original_image', payload.originalBlob, 'original.png');
  }
  formData.append('title', payload.title);
  formData.append('layers_json', JSON.stringify(payload.layers));

  const res = await fetch(`${API_BASE}/memes`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse<MemeRecord>(res);
}

export async function likeMeme(id: string): Promise<{ id: string; likes: number }> {
  const res = await fetch(`${API_BASE}/memes/${encodeURIComponent(id)}/like`, {
    method: 'POST',
  });
  return handleResponse<{ id: string; likes: number }>(res);
}

export async function deleteMeme(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/memes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return handleResponse<void>(res);
}

export function getMemeDownloadUrl(id: string): string {
  return `${API_BASE}/memes/${encodeURIComponent(id)}/download`;
}
