export type SheetTone = 'white' | 'canary' | 'rose' | 'ink';

interface SheetProps {
  tone: SheetTone;
  /** The sheet above this one; its colour scallops in along the perforation. */
  above?: SheetTone;
  as?: 'section' | 'footer' | 'header' | 'div';
  id?: string;
  className?: string;
  children: React.ReactNode;
}

/** One carbonless sheet of the docket book: a full-bleed colour field. */
export default function Sheet({
  tone,
  above,
  as: Tag = 'section',
  id,
  className = '',
  children,
}: SheetProps) {
  return (
    <Tag
      id={id}
      data-above={above}
      className={`sheet sheet-${tone} ${tone === 'ink' ? 'on-ink' : ''} ${className}`}
    >
      {children}
    </Tag>
  );
}
