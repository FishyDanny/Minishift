import { render, screen } from '@testing-library/react';
import MarkdownView from './MarkdownView';

describe('MarkdownView (#110)', () => {
  it('renders headings, numbered clauses and safe links', () => {
    const { container } = render(
      <MarkdownView
        source={
          '## Leave\n\n1. Ask early\n2. Get approval\n\nSee [FWO](https://www.fairwork.gov.au).'
        }
      />,
    );
    expect(screen.getByRole('heading', { name: 'Leave' })).toBeInTheDocument();
    expect(container.querySelectorAll('ol > li')).toHaveLength(2);
    const link = screen.getByRole('link', { name: 'FWO' });
    expect(link).toHaveAttribute('href', 'https://www.fairwork.gov.au');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows raw HTML as text and never makes a script link', () => {
    const { container } = render(
      <MarkdownView
        source={'<img src=x onerror=alert(1)> [x](javascript:alert(1))'}
      />,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('a')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });

  it('keeps a plain-text body exactly as typed', () => {
    render(
      <MarkdownView source={'# not a heading\n- not a list'} format="plain" />,
    );
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText(/# not a heading/)).toBeInTheDocument();
  });
});
