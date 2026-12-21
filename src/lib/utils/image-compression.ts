/**
 * Client-side image optimization used by every image upload in the portal.
 *
 * Gently resizes and re-encodes large photos before they are uploaded so the
 * portal stores and serves lighter images. Quality stays high ("compress a
 * little"), transparency is preserved, and the original file is returned
 * untouched whenever compression would not help or is not appropriate.
 */

export type CompressImageOptions = {
  /** Longest edge in pixels after resizing. Default 1920. */
  maxDimension?: number;
  /** Encoder quality 0–1. Default 0.85. */
  quality?: number;
  /** Files smaller than this (bytes) are left as-is. Default 150 KB. */
  minBytes?: number;
};

// Vector, animated or icon formats must never be rasterized/re-encoded.
const SKIP_TYPES = new Set([
  "image/svg+xml",
  "image/gif",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

async function loadImage(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // fall through to <img> decoding
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image"));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

function hasTransparency(ctx: CanvasRenderingContext2D, width: number, height: number) {
  try {
    const { data } = ctx.getImageData(0, 0, width, height);
    // Sample every 16th pixel: plenty to detect transparent areas cheaply.
    for (let i = 3; i < data.length; i += 64) {
      if (data[i] < 255) return true;
    }
  } catch {
    return true; // be safe: keep an alpha-capable format
  }
  return false;
}

function renameExtension(name: string, ext: string) {
  const base = name.replace(/\.[^./\\]+$/, "") || "image";
  return `${base}.${ext}`;
}

export async function compressImage(file: File, options: CompressImageOptions = {}): Promise<File> {
  const { maxDimension = 1920, quality = 0.85, minBytes = 150 * 1024 } = options;

  if (typeof window === "undefined" || typeof document === "undefined") return file;
  if (!file || !file.type.startsWith("image/") || SKIP_TYPES.has(file.type)) return file;
  if (/\.(svg|gif|ico)$/i.test(file.name)) return file;

  try {
    const { source, width, height, release } = await loadImage(file);
    if (!width || !height) {
      release();
      return file;
    }

    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const needsResize = scale < 1;
    // Small images that don't need resizing aren't worth re-encoding.
    if (!needsResize && file.size < minBytes) {
      release();
      return file;
    }

    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      release();
      return file;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, targetW, targetH);
    release();

    // Prefer WebP (small + keeps transparency). Browsers that can't encode
    // WebP return PNG instead, so fall back to JPEG for opaque images.
    let blob = await canvasToBlob(canvas, "image/webp", quality);
    let ext = "webp";
    if (!blob || blob.type !== "image/webp") {
      if (hasTransparency(ctx, targetW, targetH)) {
        blob = await canvasToBlob(canvas, "image/png", 1);
        ext = "png";
      } else {
        blob = await canvasToBlob(canvas, "image/jpeg", quality);
        ext = "jpg";
      }
    }

    // Only use the result when it is genuinely smaller.
    if (!blob || blob.size >= file.size) return file;

    return new File([blob], renameExtension(file.name, ext), {
      type: blob.type,
      lastModified: Date.now(),
    });
  } catch {
    return file; // never block an upload because optimization failed
  }
}

/**
 * Swap the file inside a native <input type="file"> so forms that submit the
 * input directly (server actions) upload the optimized image.
 */
export function replaceInputFile(input: HTMLInputElement | null, file: File) {
  if (!input || typeof DataTransfer === "undefined") return;
  try {
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
  } catch {
    // Older browsers: the original file is uploaded instead.
  }
}
