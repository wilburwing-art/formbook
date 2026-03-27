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
