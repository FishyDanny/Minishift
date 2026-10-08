/** The Minishift mark: an M drawn as one continuous stroke on the accent. */
export default function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="flex-none"
    >
      <rect width="32" height="32" rx="6" fill="var(--color-accent)" />
      <path
        d="M8.5 23V9.5l7.5 8 7.5-8V23"
        stroke="var(--color-panel)"
        strokeWidth="3"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
