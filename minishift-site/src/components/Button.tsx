interface ButtonProps {
  children: React.ReactNode;
  href: string;
  variant?: 'primary' | 'outline' | 'inverse';
  className?: string;
  label?: string;
}

const baseClasses =
  'inline-flex min-h-12 items-center justify-center rounded-[4px] border px-5 py-3 text-[0.9375rem] font-semibold leading-tight tracking-[-0.005em] no-underline transition-colors duration-150 active:translate-y-px';

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'border-accent bg-accent text-white hover:border-accent-strong hover:bg-accent-strong',
  outline:
    'border-line-strong bg-panel text-ink hover:border-ink-3 hover:bg-band',
  inverse:
    'border-deep-text bg-deep-text text-deep hover:border-white hover:bg-white',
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
      {children}
    </a>
  );
}
