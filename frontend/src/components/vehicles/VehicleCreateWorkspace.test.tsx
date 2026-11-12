import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { VehicleCreateWorkspace } from './VehicleCreateWorkspace';
import { FuelType, TransmissionType } from '@/modules/vehicles/vehicle.enums';
import { VehicleStatus } from '@/modules/vehicles/vehicle-status.enum';

const authFetch = jest.fn();
jest.mock('@/lib/authContext', () => ({
  useAuth: () => ({ user: { id: 'seller' }, fetch: authFetch }),
}));

const jsonResponse = (data: unknown, ok = true) => ({ ok, json: async () => data });

beforeEach(() => {
  authFetch.mockReset();
  authFetch.mockImplementation(async (url: string) => {
    if (url.endsWith('/vehicles/brands')) return jsonResponse(['Honda']);
    if (url.endsWith('/vehicles/brands/Honda/models')) return jsonResponse(['Civic']);
    if (url.endsWith('/fipe/cars/brands')) return jsonResponse([{ code: '1', name: 'Honda' }]);
    if (url.endsWith('/fipe/cars/brands/1/models')) return jsonResponse([{ code: '2', name: 'Civic EXL' }]);
    if (url.endsWith('/fipe/cars/brands/1/models/2/years')) return jsonResponse([{ code: '2022-1', name: '2022 Gasolina' }]);
    if (url.endsWith('/fipe/cars/brands/1/models/2/years/2022-1')) return jsonResponse({ price: 'R$ 100.000,00' });
    throw new Error(`Unexpected request: ${url}`);
  });
});

async function fillAndSubmit(price: string, onSubmit = jest.fn().mockResolvedValue(undefined), selectFipe = true, submit = true) {
  render(<VehicleCreateWorkspace onSubmit={onSubmit} onCancel={jest.fn()} />);
  const brand = screen.getByLabelText(/^marca \*/i);
  await within(brand).findByRole('option', { name: 'Honda' });
  fireEvent.change(brand, { target: { value: 'Honda' } });
  const model = screen.getByLabelText(/^modelo \*/i);
  await within(model).findByRole('option', { name: 'Civic' });
  fireEvent.change(model, { target: { value: 'Civic' } });
  fireEvent.change(screen.getByLabelText(/ano do modelo/i), { target: { value: '2022' } });
  fireEvent.change(screen.getByLabelText(/cor/i), { target: { value: 'Branco' } });
  fireEvent.change(screen.getByLabelText(/preço de venda/i), { target: { value: price } });
  if (selectFipe) {
    await waitFor(() => expect(screen.getByLabelText('Marca FIPE')).not.toBeDisabled());
    fireEvent.change(screen.getByLabelText('Marca FIPE'), { target: { value: '1' } });
    await waitFor(() => expect(screen.getByLabelText('Modelo e versão FIPE')).not.toBeDisabled());
    fireEvent.change(screen.getByLabelText('Modelo e versão FIPE'), { target: { value: '2' } });
    await waitFor(() => expect(screen.getByLabelText('Ano-modelo e combustível FIPE')).not.toBeDisabled());
    fireEvent.change(screen.getByLabelText('Ano-modelo e combustível FIPE'), { target: { value: '2022-1' } });
    await screen.findByText(/preço FIPE:/i);
  }
  const save = screen.getByRole('button', { name: /salvar veículo/i });
  await waitFor(() => expect(save).not.toBeDisabled());
  if (submit) fireEvent.click(save);
  return onSubmit;
}

test.each(['8000000', '12000000'])('saves at the inclusive FIPE boundary %s', async price => {
  const onSubmit = await fillAndSubmit(price);
  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test.each(['7999999', '12000001'])('asks for confirmation outside the FIPE range %s', async price => {
  const onSubmit = await fillAndSubmit(price);
  const dialog = await screen.findByRole('dialog', { name: /preço fora da faixa fipe/i });
  expect(onSubmit).not.toHaveBeenCalled();
  expect(within(dialog).getByText(/100\.000,00/)).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: /salvar mesmo assim/i }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
});

test('displays the reference price and fetches it again when saving', async () => {
  const onSubmit = await fillAndSubmit('10000000');
  expect(screen.getByText(/preço FIPE:/i)).toHaveTextContent('100.000,00');
  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  expect(authFetch.mock.calls.filter(([url]) => url.endsWith('/years/2022-1'))).toHaveLength(2);
});

test('requires confirmation if FIPE is unavailable', async () => {
  const original = authFetch.getMockImplementation()!;
  authFetch.mockImplementation(async (url: string) => url.endsWith('/fipe/cars/brands')
    ? jsonResponse({}, false)
    : original(url));
  const onSubmit = await fillAndSubmit('10000000', jest.fn().mockResolvedValue(undefined), false);
  const dialog = await screen.findByRole('dialog', { name: /consulta fipe indisponível/i });
  expect(onSubmit).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole('button', { name: /salvar mesmo assim/i }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
});

test('reports save errors rather than treating them as FIPE failures', async () => {
  const onSubmit = jest.fn().mockRejectedValue(new Error('Erro ao salvar veículo'));
  await fillAndSubmit('10000000', onSubmit);
  expect(await screen.findByRole('alert')).toHaveTextContent('Erro ao salvar veículo');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('cancelling an out-of-range warning does not save', async () => {
  const onSubmit = await fillAndSubmit('7999999');
  const dialog = await screen.findByRole('dialog', { name: /preço fora da faixa fipe/i });
  fireEvent.click(within(dialog).getByRole('button', { name: /cancelar/i }));
  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('changing the model year invalidates the previously selected reference', async () => {
  const onSubmit = await fillAndSubmit('10000000', jest.fn().mockResolvedValue(undefined), true, false);
  fireEvent.change(screen.getByLabelText(/ano do modelo/i), { target: { value: '2023' } });
  const save = screen.getByRole('button', { name: /salvar veículo/i });
  await waitFor(() => expect(save).not.toBeDisabled());
  fireEvent.click(save);
  const dialog = await screen.findByRole('dialog', { name: /consulta fipe indisponível/i });
  expect(within(dialog).getByText(/nenhuma referência FIPE/i)).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('editing does not consult FIPE', async () => {
  const onSubmit = jest.fn().mockResolvedValue(undefined);
  render(<VehicleCreateWorkspace onSubmit={onSubmit} onCancel={jest.fn()} isEditing initialData={{
    brand: 'Honda', model: 'Civic', version: '', status: VehicleStatus.AVAILABLE,
    year: 2022, modelYear: 2022, mileage: 0, color: 'Branco', fuelType: FuelType.FLEX,
    transmission: TransmissionType.AUTOMATIC, engine: '', doors: null, price: 10000000,
    description: '',
  }} />);
  fireEvent.click(screen.getByRole('button', { name: /salvar alterações/i }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  expect(authFetch.mock.calls.some(([url]) => url.includes('/fipe/'))).toBe(false);
});
