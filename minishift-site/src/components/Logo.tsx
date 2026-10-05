interface LogoProps {
  className?: string;
}

/** Two shift bars, the second pushed along: the rest gap between them is the product. */
export function LogoMark({ className = '' }: LogoProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 28 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="0" y="1" width="18" height="7" />
      <rect x="10" y="12" width="18" height="7" />
    </svg>
  );
}

export default function Logo({ className = '' }: LogoProps) {
  return (
    <a
      href="/"
      className={`inline-flex items-center gap-2.5 no-underline ${className || 'text-ink'}`}
      aria-label="Minishift home"
    >
      <LogoMark className="h-5 w-7" />
      <span className="font-display text-[1.9rem] uppercase leading-none tracking-[0.03em]">
        Minishift
      </span>
    </a>
  );
}
