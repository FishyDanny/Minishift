import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import DocumentPanel from './DocumentPanel';
import type { EmployeeDocument } from '@shared/types/hr.types';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const doc = (over: Partial<EmployeeDocument> = {}): EmployeeDocument => ({
  id: 'd1',
  profile_id: 'p1',
  company_id: 'c1',
  type: 'id',
  storage_path: 'companies/c1/profiles/p1/documents/d1.pdf',
  file_name: 'passport.pdf',
  content_type: 'application/pdf',
  size_bytes: 204800,
  uploaded_by: 'p1',
  uploaded_at: '2026-10-01T00:00:00.000Z',
  ...over,
});

describe('DocumentPanel (#86)', () => {
  beforeEach(() => jest.resetAllMocks());

  it('links each stored file for download and flags old path-only rows', () => {
    render(
      <DocumentPanel
        profileId="p1"
        documents={[
          doc(),
          doc({
            id: 'd2',
            content_type: null,
            file_name: null,
            size_bytes: null,
          }),
        ]}
        onChanged={jest.fn()}
      />,
    );
    expect(screen.getByRole('link', { name: 'passport.pdf' })).toHaveAttribute(
      'href',
      expect.stringContaining('/hr/documents/d1'),
    );
    expect(screen.getByText('200 KB')).toBeInTheDocument();
    expect(screen.getByText(/no file/)).toBeInTheDocument();
  });

  it('sends the chosen file as the request body with its type', async () => {
    mockedAxios.post.mockResolvedValue({
      data: { success: true, data: doc() },
    });
    const onChanged = jest.fn();
    render(
      <DocumentPanel profileId="p1" documents={[]} onChanged={onChanged} />,
    );
    const file = new File(['%PDF-1.7'], 'contract.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(screen.getByLabelText('Choose a document to upload'), {
      target: { files: [file] },
    });
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    const [url, body, config] = mockedAxios.post.mock.calls[0];
    expect(url).toContain('/hr/profiles/p1/documents');
    expect(body).toBe(file);
    expect(config?.params).toEqual({ type: 'id', name: 'contract.pdf' });
    expect(config?.headers).toMatchObject({
      'Content-Type': 'application/pdf',
    });
  });

  it('refuses a file over 10 MB before uploading', async () => {
    render(
      <DocumentPanel profileId="p1" documents={[]} onChanged={jest.fn()} />,
    );
    const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'big.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(screen.getByLabelText('Choose a document to upload'), {
      target: { files: [big] },
    });
    expect(
      await screen.findByText('That file is over 10 MB.'),
    ).toBeInTheDocument();
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });
});
