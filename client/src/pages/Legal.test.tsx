import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Legal from './Legal';
import { PRIVACY_POLICY, TERMS_OF_SERVICE } from '../content/legal';

const renderDoc = (slug: 'privacy' | 'terms') =>
  render(
    <MemoryRouter>
      <Legal slug={slug} />
    </MemoryRouter>,
  );

describe('Legal pages (#75)', () => {
  it('opens the privacy policy, dated, with no draft notice', () => {
    renderDoc('privacy');
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    expect(
      screen.getByText(/Last updated 2 December 2026/),
    ).toBeInTheDocument();
    expect(document.title).toBe('Privacy Policy | Minishift');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Privacy Policy' }),
    ).toBeInTheDocument();
    for (const section of PRIVACY_POLICY.sections) {
      expect(
        screen.getByRole('heading', { level: 2, name: section.heading }),
      ).toBeInTheDocument();
    }
  });

  it('opens the terms with their sections and links to both documents', () => {
    renderDoc('terms');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Terms of Service' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(
      TERMS_OF_SERVICE.sections.length,
    );
    expect(
      screen.getByRole('link', { name: 'Privacy Policy' }),
    ).toHaveAttribute('href', '/privacy');
  });

  it('makes no claim about monitoring and sets no price or commercial term', () => {
    const all = JSON.stringify([PRIVACY_POLICY, TERMS_OF_SERVICE]);
    expect(all).not.toMatch(/monitor|screenshot|surveillance/i);
    expect(all).not.toMatch(/\$|A\$|per month|subscription|Stripe/i);
  });

  it('is in force: no draft wording and nothing left to be confirmed', () => {
    const all = JSON.stringify([PRIVACY_POLICY, TERMS_OF_SERVICE]);
    expect(all).not.toMatch(/draft|to be confirmed|legal review|not in force/i);
    for (const doc of [PRIVACY_POLICY, TERMS_OF_SERVICE]) {
      expect(doc.updated).toBe('2 December 2026');
    }
  });

  it('names the operator and the ABN in both documents', () => {
    for (const doc of [PRIVACY_POLICY, TERMS_OF_SERVICE]) {
      const text = JSON.stringify(doc);
      expect(text).toMatch(
        /Danny Li, a sole trader in Australia, ABN 76 741 354 178/,
      );
      expect(text).toMatch(/not a registered business name/);
    }
    expect(JSON.stringify(TERMS_OF_SERVICE)).toMatch(/laws of New South Wales/);
  });
});
