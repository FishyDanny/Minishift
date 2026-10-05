interface ButtonProps {
  children: React.ReactNode;
  href: string;
  variant?: 'primary' | 'secondary' | 'inverse';
  className?: string;
  label?: string;
}

/** A bar with one lit hour cell at its end. */
export default function Button({
  children,
  href,
  variant = 'primary',
  className = '',
  label,
}: ButtonProps) {
  return (
    <a
      href={href}
      aria-label={label}
      className={`btn btn-${variant} ${className}`}
    >
      <span className="btn-label">{children}</span>
      <span className="btn-cell" aria-hidden="true">
        <svg
          className="h-4 w-4"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
        >
          <path d="M1 8h13M9 3l5 5-5 5" strokeLinecap="square" />
        </svg>
      </span>
    </a>
  );
}
