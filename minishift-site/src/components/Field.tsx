export type FieldTone =
  'dawn' | 'morning' | 'noon' | 'afternoon' | 'dusk' | 'night';

interface FieldProps {
  tone: FieldTone;
  as?: 'section' | 'footer' | 'header' | 'div';
  id?: string;
  className?: string;
  children: React.ReactNode;
}

/** One full-bleed colour of the day. A field sets its colour once. */
export default function Field({
  tone,
  as: Tag = 'section',
  id,
  className = '',
  children,
}: FieldProps) {
  return (
    <Tag id={id} className={`field field-${tone} ${className}`}>
      {children}
    </Tag>
  );
}
