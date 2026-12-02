import type { ExportFormat, ImageFilters, TextLayer } from '../types/meme';

export interface LayerBounds {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(' ');
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    lines.push(currentLine);
  }
  return lines;
}

export function buildFilterString(filters: ImageFilters): string {
  const parts = [
    `brightness(${filters.brightness}%)`,
    `contrast(${filters.contrast}%)`,
    `saturate(${filters.saturate}%)`,
  ];
  if (filters.grayscale) {
    parts.push('grayscale(100%)');
  }
  return parts.join(' ');
}

export function renderMemeToCanvas(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  layers: TextLayer[],
  filters: ImageFilters,
  options?: {
    selectedLayerId?: string | null;
    showOverlay?: boolean;
    snapX?: boolean;
    snapY?: boolean;
  }
): LayerBounds[] {
  const width = image.naturalWidth || image.width || 900;
  const height = image.naturalHeight || image.height || 675;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  ctx.clearRect(0, 0, width, height);

  // 1. Draw base image with live filters
  ctx.save();
  ctx.filter = buildFilterString(filters);
  ctx.drawImage(image, 0, 0, width, height);
  ctx.restore();

  // Scale font sizes proportionally to image width (900px reference)
  const scaleFactor = width / 900;
  const maxTextWidth = width * 0.92;
  const boundsList: LayerBounds[] = [];

  // Optional center snap guides while dragging
  if (options?.showOverlay && (options.snapX || options.snapY)) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = Math.max(2, 2 * scaleFactor);
    ctx.setLineDash([8 * scaleFactor, 6 * scaleFactor]);
    if (options.snapX) {
      ctx.beginPath();
      ctx.moveTo(width / 2, 0);
      ctx.lineTo(width / 2, height);
      ctx.stroke();
    }
    if (options.snapY) {
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Render each text layer
  for (const layer of layers) {
    const rawText = layer.text || '';
    const displayText = layer.uppercase ? rawText.toUpperCase() : rawText;
    if (!displayText.trim() && !(options?.showOverlay && options.selectedLayerId === layer.id)) {
      continue;
    }

    const pxFontSize = Math.max(14, Math.round(layer.fontSize * scaleFactor));
    const lineHeight = pxFontSize * 1.18;
    const strokePx = Math.max(0, layer.strokeWidth * scaleFactor);

    ctx.save();
    const cx = layer.x * width;
    const cy = layer.y * height;

    ctx.translate(cx, cy);
    if (layer.rotation) {
      ctx.rotate((layer.rotation * Math.PI) / 180);
    }

    const fontWeight = layer.fontFamily === 'Anton' ? '400' : '800';
    ctx.font = `${fontWeight} ${pxFontSize}px "${layer.fontFamily}", Impact, "Arial Black", sans-serif`;
    ctx.textAlign = layer.align;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    const lines = wrapTextLines(ctx, displayText || ' ', maxTextWidth);
    const totalHeight = lines.length * lineHeight;
    const maxLineWidth = Math.max(
      pxFontSize * 2,
      ...lines.map((line) => ctx.measureText(line).width)
    );

    // Compute anchor offset for box bounds
    let boxXOffset = -maxLineWidth / 2;
    if (layer.align === 'left') boxXOffset = 0;
    if (layer.align === 'right') boxXOffset = -maxLineWidth;

    const startY = -totalHeight / 2 + lineHeight / 2;

    if (layer.shadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = Math.max(4, 10 * scaleFactor);
      ctx.shadowOffsetX = 2 * scaleFactor;
      ctx.shadowOffsetY = 3 * scaleFactor;
    }

    lines.forEach((line, idx) => {
      const yPos = startY + idx * lineHeight;
      if (strokePx > 0) {
        ctx.strokeStyle = layer.strokeColor;
        ctx.lineWidth = strokePx * 2;
        ctx.strokeText(line, 0, yPos);
      }
      ctx.fillStyle = layer.color;
      ctx.fillText(line, 0, yPos);
    });

    // Draw interactive selection box in editor preview
    if (options?.showOverlay && options.selectedLayerId === layer.id) {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      const pad = 12 * scaleFactor;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = Math.max(2, 2.5 * scaleFactor);
      ctx.setLineDash([8 * scaleFactor, 5 * scaleFactor]);
      ctx.strokeRect(
        boxXOffset - pad,
        -totalHeight / 2 - pad,
        maxLineWidth + pad * 2,
        totalHeight + pad * 2
      );
    }

    ctx.restore();

    const pad = 16 * scaleFactor;
    boundsList.push({
      id: layer.id,
      x: cx + boxXOffset - pad,
      y: cy - totalHeight / 2 - pad,
      width: maxLineWidth + pad * 2,
      height: totalHeight + pad * 2,
    });
  }

  return boundsList;
}

export function exportCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: ExportFormat = 'image/png',
  quality = 0.94
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Canvas export failed'));
        }
      },
      format,
      quality
    );
  });
}
