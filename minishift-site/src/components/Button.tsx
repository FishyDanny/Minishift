interface ButtonProps {
  children: React.ReactNode;
  href: string;
  variant?: 'primary' | 'secondary' | 'outline';
  className?: string;
  label?: string;
}

const baseClasses =
  'inline-flex min-h-12 items-center justify-center border-2 px-6 py-3 text-sm font-bold tracking-tight transition-[background-color,color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 active:translate-y-px';

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'border-signal bg-signal text-white hover:border-signal-dark hover:bg-signal-dark focus-visible:outline-signal',
  secondary:
    'border-ink bg-ink text-paper hover:bg-moss hover:text-ink focus-visible:outline-ink',
  outline:
    'border-current bg-transparent text-current hover:bg-paper hover:text-ink focus-visible:outline-current',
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
