export type PageKind = 'home' | 'pricing' | 'privacy' | 'compare';

export function pageKindForPath(pathname: string): PageKind {
  const path = pathname.replace(/\/$/, '') || '/';
  if (path === '/pricing') return 'pricing';
  if (path === '/privacy') return 'privacy';
  if (path === '/compare') return 'compare';
  return 'home';
}
