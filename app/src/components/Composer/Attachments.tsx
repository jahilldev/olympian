import { FileChips } from '../FileChips';
import { Icon } from '../Icon';

interface AttachmentsProps {
  /** Images as data URLs. */
  images: string[];
  /** Workspace paths of uploaded files. */
  files: string[];
  uploading: boolean;
  onRemoveImage: (index: number) => void;
  onRemoveFile: (path: string) => void;
}

export function Attachments(props: AttachmentsProps) {
  const { images, files, uploading, onRemoveImage, onRemoveFile } = props;

  if (images.length === 0 && files.length === 0 && !uploading) {
    return null;
  }

  return (
    <div class="flex flex-col gap-2 px-2 pt-2 pb-1.5">
      {images.length > 0 && (
        <ul class="flex gap-2">
          {images.map((image, index) => (
            <li key={image} class="relative">
              <img src={image} alt="" class="size-16 rounded-xl border border-line object-cover" />
              <button
                type="button"
                class="focus-ring absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-ink text-canvas"
                aria-label="Remove this image"
                onClick={() => onRemoveImage(index)}
              >
                <Icon name="close" class="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <FileChips files={files} onRemove={onRemoveFile} />
      {uploading && (
        <p class="flex items-center gap-2 text-xs text-muted">
          <span class="dot-pulse size-1.5 rounded-full bg-accent" />
          Uploading
        </p>
      )}
    </div>
  );
}
