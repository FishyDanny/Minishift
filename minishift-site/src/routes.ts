export type PageKind = 'home' | 'pricing' | 'privacy';

export function pageKindForPath(pathname: string): PageKind {
  const path = pathname.replace(/\/$/, '') || '/';
  if (path === '/pricing') return 'pricing';
  if (path === '/privacy') return 'privacy';
  return 'home';
}
