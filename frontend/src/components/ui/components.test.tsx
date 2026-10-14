import { fireEvent, render, screen } from '@testing-library/react';
import { Badge, Card, CardTitle, Dialog, EmptyState, Input, Tabs } from './index';

test('renders content, form and feedback primitives', () => {
  render(<><Card><CardTitle>Veículos</CardTitle></Card><Badge>Disponível</Badge><Input aria-label="Busca" /><EmptyState title="Sem resultados" /></>);
  expect(screen.getByText('Veículos')).toBeInTheDocument();
  expect(screen.getByText('Disponível')).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Busca' })).toBeInTheDocument();
  expect(screen.getByText('Sem resultados')).toBeInTheDocument();
});

test('changes tabs and closes dialog', () => {
  const onChange = jest.fn();
  const onClose = jest.fn();
  render(<><Tabs tabs={[{ id: 'one', label: 'Um' }, { id: 'two', label: 'Dois' }]} active="one" onChange={onChange} /><Dialog open title="Confirmação" onClose={onClose}>Conteúdo</Dialog></>);
  fireEvent.click(screen.getByRole('tab', { name: 'Dois' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  expect(onChange).toHaveBeenCalledWith('two');
  expect(onClose).toHaveBeenCalled();
});
