import type { NavigationIcon as NavigationIconName } from "../navigation.types";

type NavigationIconProps = {
  name: NavigationIconName;
  className?: string;
};

export function NavigationIcon({ name, className }: NavigationIconProps) {
  const paths = {
    droplets: (
      <>
        <path d="M7 16.3c-1.7 0-3-1.4-3-3.1C4 11 7 7.5 7 7.5s3 3.5 3 5.7c0 1.7-1.3 3.1-3 3.1Z" />
        <path d="M15.5 21a5.5 5.5 0 0 1-5.5-5.5C10 11.8 15.5 4 15.5 4S21 11.8 21 15.5a5.5 5.5 0 0 1-5.5 5.5Z" />
      </>
    ),

    mountain: (
      <>
        <path d="m3 19 7-13 5 9 3-5 4 9H3Z" />
        <path d="m8 10 2 2 2-2" />
      </>
    ),

    leaf: (
      <>
        <path d="M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 11-6 10-16Z" />
        <path d="M4 21 15 10" />
      </>
    ),

    utensils: (
      <>
        <path d="M5 3v7a3 3 0 0 0 6 0V3" />
        <path d="M8 3v18" />
        <path d="M18 3c-3 3-4 6-4 10h4" />
        <path d="M18 3v18" />
      </>
    ),

    tag: (
      <>
        <path d="M3 3h8l10 10-8 8L3 11V3Z" />
        <circle cx="7.5" cy="7.5" r="1" />
      </>
    ),

    building: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M10 21v-3h4v3" />
      </>
    ),

    truck: (
      <>
        <path d="M3 5h12v12H3zM15 10h4l3 4v3h-7" />
        <circle cx="7" cy="18" r="2" />
        <circle cx="18" cy="18" r="2" />
      </>
    ),

    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),
  } satisfies Record<NavigationIconName, React.ReactNode>;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}
