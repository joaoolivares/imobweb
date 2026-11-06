import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CampaignCoverUpload } from './CampaignCoverUpload';

test('selects and removes a campaign cover', async () => {
  const onChange = jest.fn();
  render(<CampaignCoverUpload value="https://example.com/cover.jpg" disabled={false} onChange={onChange} onError={jest.fn()} />);
  const file = new File(['image'], 'cover.png', { type: 'image/png' });
  fireEvent.change(screen.getByLabelText(/clique para trocar/i), { target: { files: [file] } });
  await waitFor(() => expect(onChange).toHaveBeenCalledWith(file, expect.stringMatching(/^data:image\/png;base64,/)));
  fireEvent.click(screen.getByRole('button', { name: /remover imagem/i }));
  expect(onChange).toHaveBeenLastCalledWith(null, '');
});

test('rejects oversized or unsupported images', () => {
  const onError = jest.fn();
  const onChange = jest.fn();
  render(<CampaignCoverUpload value="" disabled={false} onChange={onChange} onError={onError} />);
  fireEvent.change(screen.getByLabelText(/arraste uma imagem/i), {
    target: { files: [new File(['x'], 'image.txt', { type: 'text/plain' })] },
  });
  fireEvent.change(screen.getByLabelText(/arraste uma imagem/i), {
    target: { files: [new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })] },
  });
  expect(onError).toHaveBeenCalledTimes(2);
  expect(onChange).not.toHaveBeenCalled();
});
