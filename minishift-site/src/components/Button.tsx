interface ButtonProps {
  children: React.ReactNode;
  href: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'inverse';
  className?: string;
  label?: string;
}

const baseClasses =
  'group inline-flex min-h-12 items-center justify-center gap-3 border-2 px-6 py-2 font-display text-[1.4rem] uppercase leading-none tracking-[0.04em] no-underline transition-[background-color,color,border-color,transform] duration-150 active:translate-y-px';

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'border-ink bg-ink text-canary hover:border-carbon hover:bg-carbon hover:text-white',
  secondary:
    'border-ink bg-transparent text-ink hover:bg-ink hover:text-canary',
  outline:
    'border-current bg-transparent text-current hover:bg-ink hover:text-canary hover:border-ink',
  inverse: 'border-canary bg-canary text-ink hover:border-white hover:bg-white',
};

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
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
    >
      <span className="text-center [text-wrap:balance]">{children}</span>
      <svg
        className="h-4 w-4 flex-none transition-transform duration-150 group-hover:translate-x-1"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        aria-hidden="true"
      >
        <path d="M1 8h13M9 3l5 5-5 5" strokeLinecap="square" />
      </svg>
    </a>
  );
}
