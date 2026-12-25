export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  wasCompressed: boolean;
}

const MAX_PASS_1_DIM = 1280;
const MAX_PASS_2_DIM = 1024;
const TARGET_MAX_BYTES = 280 * 1024; // ~280 KB target before second pass

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memproses gambar.'));
    img.src = src;
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

function renderToDataUrl(
  img: HTMLImageElement,
  maxDim: number,
  mimeType: 'image/webp' | 'image/jpeg',
  quality: number
): string {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  let targetW = naturalW;
  let targetH = naturalH;
  if (targetW > maxDim || targetH > maxDim) {
    const ratio = Math.min(maxDim / targetW, maxDim / targetH);
    targetW = Math.max(1, Math.round(targetW * ratio));
    targetH = Math.max(1, Math.round(targetH * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas tidak tersedia untuk kompresi gambar.');
  }

  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  return canvas.toDataURL(mimeType, quality);
}

/**
 * Compresses an uploaded image file on the client so large camera photos (2-5 MB)
 * become lightweight (~80-250 KB) while remaining sharp on laptops and phones.
 * Falls back gracefully to the original data URL if compression isn't beneficial or fails.
 */
export async function compressImageFile(file: File): Promise<CompressedImageResult> {
  const originalDataUrl = await readFileAsDataUrl(file);
  const originalBytes = estimateDataUrlBytes(originalDataUrl);

  // Keep tiny SVG or animated GIF untouched so vector quality / animation stays intact
  if (
    file.type === 'image/svg+xml' ||
    (file.type === 'image/gif' && originalBytes <= 400 * 1024)
  ) {
    return {
      dataUrl: originalDataUrl,
      originalBytes,
      compressedBytes: originalBytes,
      wasCompressed: false,
    };
  }

  try {
    const img = await loadImage(originalDataUrl);
    // Prefer WebP (smaller + preserves PNG transparency). Fallback to JPEG if browser cannot encode WebP.
    let candidate = renderToDataUrl(img, MAX_PASS_1_DIM, 'image/webp', 0.8);
    let preferredMime: 'image/webp' | 'image/jpeg' = 'image/webp';

    if (!candidate.startsWith('data:image/webp')) {
      preferredMime = 'image/jpeg';
      candidate = renderToDataUrl(img, MAX_PASS_1_DIM, 'image/jpeg', 0.8);
    }

    let candidateBytes = estimateDataUrlBytes(candidate);

    if (candidateBytes > TARGET_MAX_BYTES) {
      const tighter = renderToDataUrl(img, MAX_PASS_2_DIM, preferredMime, 0.72);
      const tighterBytes = estimateDataUrlBytes(tighter);
      if (tighterBytes < candidateBytes) {
        candidate = tighter;
        candidateBytes = tighterBytes;
      }
    }

    if (candidateBytes < originalBytes) {
      return {
        dataUrl: candidate,
        originalBytes,
        compressedBytes: candidateBytes,
        wasCompressed: true,
      };
    }

    return {
      dataUrl: originalDataUrl,
      originalBytes,
      compressedBytes: originalBytes,
      wasCompressed: false,
    };
  } catch {
    return {
      dataUrl: originalDataUrl,
      originalBytes,
      compressedBytes: originalBytes,
      wasCompressed: false,
    };
  }
}
