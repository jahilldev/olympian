import { useCallback, useState } from 'preact/hooks';
import { MAX_IMAGES } from '../model';
import { resizedImage } from '../utility/image';

/** The images waiting to go with the next message, already scaled for sending. */
export function useAttachments() {
  const [images, setImages] = useState<string[]>([]);

  const add = useCallback(async (files: File[]) => {
    const resized = await Promise.all(
      files
        .filter((file) => file.type.startsWith('image/'))
        .map((file) => resizedImage(file).catch(() => null)),
    );

    setImages((current) =>
      [...current, ...resized.filter((image) => image !== null)].slice(0, MAX_IMAGES),
    );
  }, []);

  const remove = useCallback((removedIndex: number) => {
    setImages((current) => current.filter((_, index) => index !== removedIndex));
  }, []);

  const clear = useCallback(() => setImages([]), []);

  return { images, full: images.length >= MAX_IMAGES, add, remove, clear };
}
