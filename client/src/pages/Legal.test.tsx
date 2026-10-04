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
  it('opens the privacy policy with the draft notice first', () => {
    renderDoc('privacy');
    expect(screen.getByRole('note')).toHaveTextContent(
      /Draft for legal review/,
    );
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

  it('makes no claim about monitoring, and leaves open facts marked open', () => {
    const all = JSON.stringify([PRIVACY_POLICY, TERMS_OF_SERVICE]);
    expect(all).not.toMatch(/monitor|screenshot|surveillance/i);
    expect(all).toMatch(/legal entity name to be confirmed/);
    expect(all).toMatch(/Hosting location to be confirmed/);
  });

  it('names the ABN in both documents', () => {
    for (const doc of [PRIVACY_POLICY, TERMS_OF_SERVICE]) {
      expect(JSON.stringify(doc)).toMatch(/ABN 76 741 354 178/);
    }
    expect(JSON.stringify([PRIVACY_POLICY, TERMS_OF_SERVICE])).not.toMatch(
      /ABN to be confirmed/,
    );
  });
});
