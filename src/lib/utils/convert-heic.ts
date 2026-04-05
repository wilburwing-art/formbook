const HEIC_TYPES = ['image/heic', 'image/heif'];
const HEIC_EXTENSIONS = ['.heic', '.heif'];

function isHeic(file: File): boolean {
  if (HEIC_TYPES.includes(file.type)) return true;
  // iOS sometimes reports HEIC as empty or 'image/jpeg' — check extension
  const name = file.name.toLowerCase();
  return HEIC_EXTENSIONS.some((ext) => name.endsWith(ext));
}

/**
 * Convert HEIC/HEIF files to JPEG. Non-HEIC files pass through unchanged.
 * Returns a new File with .jpg extension and image/jpeg type.
 */
export async function ensureJpeg(file: File): Promise<File> {
  if (!isHeic(file)) return file;

  const heic2any = (await import('heic2any')).default;
  const blob = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
  const output = Array.isArray(blob) ? blob[0] : blob;
  const name = file.name.replace(/\.hei[cf]$/i, '.jpg');
  return new File([output], name, { type: 'image/jpeg' });
}

/**
 * Resize an image file to fit within maxDim x maxDim, output as JPEG.
 * Passes through unchanged if already small enough and already JPEG.
 */
export async function resizeImage(file: File, maxDim: number = 512, quality: number = 0.85): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;

  if (width <= maxDim && height <= maxDim && file.type === 'image/jpeg' && file.size < 500_000) {
    bitmap.close();
    return file;
  }

  const scale = Math.min(maxDim / width, maxDim / height, 1);
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);

  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
  const name = file.name.replace(/\.[^.]+$/, '.jpg');
  return new File([blob], name, { type: 'image/jpeg' });
}
