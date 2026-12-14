import { GeminiError } from '../../api/gemini/errors';

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/bmp',
  'image/gif'
]);

export const IMAGE_MAX_DIMENSION = 2048;
export const JPEG_QUALITY = 0.92;

export function isSupportedImageFile(file: File): boolean {
  const mime = file.type.toLowerCase();
  return ALLOWED_IMAGE_MIMES.has(mime === 'image/jpg' ? 'image/jpeg' : mime);
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new GeminiError('unreadable_image'));
    reader.readAsDataURL(file);
  });
}

export async function optimizeImageForOcr(
  base64DataUrl: string,
  maxDimension = IMAGE_MAX_DIMENSION
): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (!width || !height) {
        reject(new GeminiError('unreadable_image'));
        return;
      }

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new GeminiError('unreadable_image'));
        return;
      }

      // Composite transparent pixels over white so dark text stays readable in JPEG.
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      const optimizedDataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
      canvas.width = 0;
      canvas.height = 0;

      resolve({
        dataUrl: optimizedDataUrl,
        mimeType: 'image/jpeg'
      });
    };
    img.onerror = () => reject(new GeminiError('unreadable_image'));
    img.src = base64DataUrl;
  });
}
