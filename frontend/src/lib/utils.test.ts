import { formatCurrencyInput, parseCurrencyInput } from './utils';

test('formats input as Brazilian real currency', () => {
  const expected = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(1234.56);

  expect(formatCurrencyInput(123456)).toBe(expected);
});

test('parses masked currency input into integer cents', () => {
  expect(parseCurrencyInput('R$\u00a01.234,56')).toBe(123456);
  expect(parseCurrencyInput('123456')).toBe(123456);
  expect(parseCurrencyInput('R$')).toBeNull();
  expect(parseCurrencyInput('')).toBeNull();
});
