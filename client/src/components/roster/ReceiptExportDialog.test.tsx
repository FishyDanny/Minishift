import { fireEvent, render, screen } from '@testing-library/react';
import ReceiptExportDialog from './ReceiptExportDialog';

describe('ReceiptExportDialog', () => {
  it('offers twelve weeks ending at the week on screen, with a download link', () => {
    render(<ReceiptExportDialog open onClose={vi.fn()} weekKey="2026-10-05" />);
    expect(screen.getByLabelText('First week from')).toHaveValue('2026-07-20');
    expect(screen.getByLabelText('Last week from')).toHaveValue('2026-10-05');
    const link = screen.getByRole('link', { name: /download csv/i });
    expect(link.getAttribute('href')).toMatch(
      /\/roster-week\/receipts\/export\?from=2026-07-20&to=2026-10-05$/,
    );
  });

  it('opens the download in a new tab so an error answer cannot replace the roster', () => {
    render(<ReceiptExportDialog open onClose={vi.fn()} weekKey="2026-10-05" />);
    const link = screen.getByRole('link', { name: /download csv/i });
    // The server answers an error with JSON, which a same-tab link would show
    // in place of the page. A file attachment never navigates the new tab.
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener');
  });

  it('turns the link off and says why when the range runs backwards', () => {
    render(<ReceiptExportDialog open onClose={vi.fn()} weekKey="2026-10-05" />);
    fireEvent.change(screen.getByLabelText('First week from'), {
      target: { value: '2026-11-01' },
    });
    expect(
      screen.getByText('The first date must not be after the last.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /download csv/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /download csv/i }),
    ).toBeDisabled();
  });

  it('closes after the download is started', () => {
    const onClose = vi.fn();
    render(<ReceiptExportDialog open onClose={onClose} weekKey="2026-10-05" />);
    const link = screen.getByRole('link', { name: /download csv/i });
    // jsdom cannot follow a link; stop it trying so the test output stays clean.
    link.addEventListener('click', (e) => e.preventDefault());
    fireEvent.click(link);
    expect(onClose).toHaveBeenCalled();
  });

  it('renders nothing while closed', () => {
    render(
      <ReceiptExportDialog
        open={false}
        onClose={vi.fn()}
        weekKey="2026-10-05"
      />,
    );
    expect(screen.queryByText('Export publish receipts')).toBeNull();
  });
});
