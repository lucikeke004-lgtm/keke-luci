export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  hitCanvas: HTMLCanvasElement;
  width: number;
  height: number;
}

const spriteCache = new Map<string, ProcessedSprite | 'loading' | 'error'>();

/**
 * Tách nền trắng bên ngoài bằng thuật toán loang từ 4 cạnh (Edge Flood-Fill)
 * để giữ nguyên phần lông trắng của Chiến Mã ở bên trong đường viền nhân vật.
 */
function buildTransparentSprite(
  img: HTMLImageElement,
  removeInteriorWhite = false
): ProcessedSprite {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = w;
  rawCanvas.height = h;
  const rctx = rawCanvas.getContext('2d')!;
  rctx.drawImage(img, 0, 0, w, h);

  const imgData = rctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let qHead = 0;
  let qTail = 0;

  const isBgPixel = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return minC >= 224 && maxC - minC <= 26;
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (!isBgPixel(idx)) return;
    visited[idx] = 1;
    queue[qTail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % w;
    const y = (idx - x) / w;
    data[idx * 4 + 3] = 0;

    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Optional pass for sprites with enclosed pure-white gaps (between ribs/legs/weapon)
  if (removeInteriorWhite) {
    for (let i = 0; i < w * h; i++) {
      if (visited[i]) continue;
      const p = i * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      if (minC >= 242 && maxC - minC <= 12) {
        data[p + 3] = 0;
        visited[i] = 1;
      }
    }
  }

  // Soft 1px feather on foreground pixels touching transparent background
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (visited[idx]) continue;
      if (
        visited[idx - 1] ||
        visited[idx + 1] ||
        visited[idx - w] ||
        visited[idx + w]
      ) {
        const p = idx * 4;
        const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
        if (lum > 180) {
          data[p + 3] = Math.round(data[p + 3] * 0.45);
        }
      }
    }
  }

  rctx.putImageData(imgData, 0, 0);

  // Tightly crop transparent margins so sx, sy anchors right beneath hooves/feet
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cw = Math.max(1, maxX - minX + 1);
  const ch = Math.max(1, maxY - minY + 1);

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d')!;
  cctx.drawImage(rawCanvas, minX, minY, cw, ch, 0, 0, cw, ch);

  // Pre-build red hurt-flash silhouette canvas for 'hit' state
  const hitCanvas = document.createElement('canvas');
  hitCanvas.width = cw;
  hitCanvas.height = ch;
  const hctx = hitCanvas.getContext('2d')!;
  hctx.drawImage(cropped, 0, 0);
  hctx.globalCompositeOperation = 'source-atop';
  hctx.fillStyle = 'rgba(239, 68, 68, 0.58)';
  hctx.fillRect(0, 0, cw, ch);

  return { canvas: cropped, hitCanvas, width: cw, height: ch };
}

export function getProcessedSprite(
  url: string,
  options?: { removeInteriorWhite?: boolean }
): ProcessedSprite | null {
  const key = `${url}${options?.removeInteriorWhite ? '#clean' : ''}`;
  const cached = spriteCache.get(key);
  if (cached && cached !== 'loading' && cached !== 'error') {
    return cached;
  }
  if (!cached && typeof Image !== 'undefined') {
    spriteCache.set(key, 'loading');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        spriteCache.set(key, buildTransparentSprite(img, Boolean(options?.removeInteriorWhite)));
      } catch {
        spriteCache.set(key, 'error');
      }
    };
    img.onerror = () => spriteCache.set(key, 'error');
    img.src = url;
  }
  return null;
}

const rawSheetCache = new Map<string, ProcessedSprite | 'loading' | 'error'>();

/**
 * Tải trực tiếp sprite sheet PNG đã tách nền sẵn (không chạy flood-fill lúc runtime)
 * và tạo sẵn hitCanvas nháy đỏ cho trạng thái trúng đòn.
 */
export function getProcessedSpriteSheet(url: string): ProcessedSprite | null {
  const cached = rawSheetCache.get(url);
  if (cached && cached !== 'loading' && cached !== 'error') {
    return cached;
  }
  if (!cached && typeof Image !== 'undefined') {
    rawSheetCache.set(url, 'loading');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const cctx = canvas.getContext('2d')!;
        cctx.drawImage(img, 0, 0, w, h);

        const hitCanvas = document.createElement('canvas');
        hitCanvas.width = w;
        hitCanvas.height = h;
        const hctx = hitCanvas.getContext('2d')!;
        hctx.drawImage(canvas, 0, 0);
        hctx.globalCompositeOperation = 'source-atop';
        hctx.fillStyle = 'rgba(239, 68, 68, 0.56)';
        hctx.fillRect(0, 0, w, h);

        rawSheetCache.set(url, { canvas, hitCanvas, width: w, height: h });
      } catch {
        rawSheetCache.set(url, 'error');
      }
    };
    img.onerror = () => rawSheetCache.set(url, 'error');
    img.src = url;
  }
  return null;
}
