import { render, screen } from '@testing-library/react';
import { Button } from './button';

test('renders an accessible primary button', () => {
  render(<Button>Salvar</Button>);
  expect(screen.getByRole('button', { name: 'Salvar' })).toBeInTheDocument();
});
