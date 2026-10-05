interface LogoProps {
  className?: string;
}

/**
 * Two shift bars, the second pushed along: the first is solid, the second lit,
 * and the gap between them is the rest the product protects.
 */
export function LogoMark({ className = '' }: LogoProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 30 22"
      fill="none"
      aria-hidden="true"
    >
      <rect x="0" y="1" width="19" height="8" fill="currentColor" />
      <rect
        x="10"
        y="12"
        width="19"
        height="8"
        fill="var(--mark-lit, var(--color-lit))"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

export default function Logo({ className = '' }: LogoProps) {
  return (
    <a
      href="/"
      className={`logo inline-flex items-center gap-2.5 no-underline ${className}`}
      aria-label="Minishift home"
    >
      <LogoMark className="h-6 w-8" />
      <span className="text-[1.65rem] font-extrabold leading-none tracking-[-0.03em]">
        Minishift
      </span>
    </a>
  );
}
