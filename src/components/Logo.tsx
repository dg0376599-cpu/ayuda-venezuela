export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <clipPath id="app-logo-clip">
          <rect width="32" height="32" rx="7" ry="7" />
        </clipPath>
      </defs>
      <g clipPath="url(#app-logo-clip)">
        <rect width="32" height="32" fill="#FCD116" />
        <rect y="10.667" width="32" height="10.667" fill="#003893" />
        <rect y="21.333" width="32" height="10.667" fill="#CF142B" />
      </g>
    </svg>
  );
}
