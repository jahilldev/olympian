import { ICON_PATHS, type IconName } from './paths';

interface IconProps {
  name: IconName;
  class?: string;
}

export function Icon({ name, class: className = 'size-5' }: IconProps) {
  return (
    <svg
      class={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name].map((path) => (
        <path d={path} />
      ))}
    </svg>
  );
}
