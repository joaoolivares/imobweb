import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PropertyForm } from './PropertyForm';

describe('PropertyForm', () => {
  it('submits prices as integer cents and includes property details', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);

    render(<PropertyForm onSubmit={onSubmit} onCancel={jest.fn()} />);
    fireEvent.change(screen.getByLabelText('Título do anúncio'), {
      target: { value: 'Apartamento no Centro' },
    });
    fireEvent.change(screen.getByLabelText('Preço (R$)'), {
      target: { value: '1250000.50' },
    });
    fireEvent.change(screen.getByLabelText('Área (m²)'), {
      target: { value: '78.5' },
    });
    fireEvent.change(screen.getByLabelText('Cidade'), {
      target: { value: 'Campinas' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar imóvel' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
        title: 'Apartamento no Centro',
        price: 125000050,
        areaM2: 78.5,
        city: 'Campinas',
      }));
    });
  });
});
