import { useCallback, useState } from 'preact/hooks';
import { IMAGE_FILE_TYPES, MAX_FILES, MAX_IMAGES, UPLOADS_DIRECTORY } from '../model';
import { getFileContent, uploadFiles } from '../service';
import { fileExtension, fileName, isImagePath } from '../utility/files';
import { resizedImage } from '../utility/image';

/**
 * What waits to go with the next message. An image is scaled and sent to the model itself; any
 * other file is put in the workspace at once, and its path goes with the message.
 */
export function useAttachments() {
  const [images, setImages] = useState<string[]>([]);
  const [files, setFiles] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addImages = useCallback(async (imageFiles: File[]) => {
    const resized = await Promise.all(
      imageFiles.map((file) => resizedImage(file).catch(() => null)),
    );

    setImages((current) =>
      [...current, ...resized.filter((image) => image !== null)].slice(0, MAX_IMAGES),
    );
  }, []);

  const add = useCallback(
    async (picked: File[]) => {
      const otherFiles = picked.filter((file) => !file.type.startsWith('image/'));

      setError(null);
      void addImages(picked.filter((file) => file.type.startsWith('image/')));

      if (otherFiles.length === 0) {
        return;
      }

      setUploading(true);

      const savedEntries = await uploadFiles(UPLOADS_DIRECTORY, otherFiles);

      setUploading(false);

      if (!savedEntries) {
        setError('That could not be uploaded. Files can be up to 50 MB each.');

        return;
      }

      setFiles((current) =>
        [...current, ...savedEntries.map((entry) => entry.path)].slice(0, MAX_FILES),
      );
    },
    [addImages],
  );

  /** Attaches files already in the workspace, as another app's share leaves them. */
  const addFromWorkspace = useCallback(
    async (paths: string[]) => {
      setFiles((current) => [...current, ...paths.filter((path) => !isImagePath(path))]);

      const sharedImages = await Promise.all(
        paths.filter(isImagePath).map(async (path) => {
          const content = await getFileContent(path, new AbortController().signal).catch(
            () => null,
          );

          return content
            ? new File([content], fileName(path), { type: IMAGE_FILE_TYPES[fileExtension(path)] })
            : null;
        }),
      );

      await addImages(sharedImages.filter((image) => image !== null));
    },
    [addImages],
  );

  const removeImage = useCallback((removedIndex: number) => {
    setImages((current) => current.filter((_, index) => index !== removedIndex));
  }, []);

  const removeFile = useCallback((removedPath: string) => {
    setFiles((current) => current.filter((path) => path !== removedPath));
  }, []);

  /** Puts back what a sent message carried, in place of whatever was waiting. */
  const restore = useCallback((carried: { images: string[]; files: string[] }) => {
    setImages(carried.images.slice(0, MAX_IMAGES));
    setFiles(carried.files.slice(0, MAX_FILES));
  }, []);

  const clear = useCallback(() => {
    setImages([]);
    setFiles([]);
  }, []);

  return {
    images,
    files,
    uploading,
    error,
    full: images.length >= MAX_IMAGES && files.length >= MAX_FILES,
    add,
    addFromWorkspace,
    removeImage,
    removeFile,
    restore,
    clear,
  };
}
