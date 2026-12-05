import { IMAGE_MAX_EDGE, IMAGE_QUALITY } from '../model';

/** The size an image is sent at: its own when it fits, else scaled so its longest edge does. */
export function fittedSize(width: number, height: number, maxEdge = IMAGE_MAX_EDGE) {
  const scale = Math.min(1, maxEdge / Math.max(width, height));

  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** A photo as a JPEG data URL small enough to send: a phone camera's original is several megabytes. */
export async function resizedImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const { width, height } = fittedSize(bitmap.width, bitmap.height);

  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return canvas.toDataURL('image/jpeg', IMAGE_QUALITY);
}

/** An image at a URL as a data URL, or null when it cannot be loaded. */
export async function imageDataUrl(url: string): Promise<string | null> {
  const response = await fetch(url).catch(() => null);

  if (!response?.ok) {
    return null;
  }

  const image = await response.blob();

  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(image);
  });
}
