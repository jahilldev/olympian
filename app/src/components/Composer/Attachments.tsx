import { Icon } from '../Icon';

interface AttachmentsProps {
  /** Images as data URLs. */
  images: string[];
  onRemove: (index: number) => void;
}

export function Attachments({ images, onRemove }: AttachmentsProps) {
  if (images.length === 0) {
    return null;
  }

  return (
    <ul class="flex gap-2 px-2 pt-2 pb-1.5">
      {images.map((image, index) => (
        <li key={image} class="relative">
          <img src={image} alt="" class="size-16 rounded-xl border border-line object-cover" />
          <button
            type="button"
            class="focus-ring absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-ink text-canvas"
            aria-label="Remove this image"
            onClick={() => onRemove(index)}
          >
            <Icon name="close" class="size-3" />
          </button>
        </li>
      ))}
    </ul>
  );
}
