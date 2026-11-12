import { isOutsideFipeRange, matchingFipeBrands, matchingFipeModels, parseFipePrice } from './fipe';

test('filters FIPE options by registered brand and model', () => {
  expect(matchingFipeBrands([{ code: '1', name: 'GM - Chevrolet' }, { code: '2', name: 'Honda' }], 'Chevrolet'))
    .toEqual([{ code: '1', name: 'GM - Chevrolet' }]);
  expect(matchingFipeBrands([{ code: '3', name: 'Kia Motors' }], 'Kia'))
    .toEqual([{ code: '3', name: 'Kia Motors' }]);
  expect(matchingFipeModels([{ code: '1', name: 'Civic EXL' }, { code: '2', name: 'Civicão' }], 'Civic'))
    .toEqual([{ code: '1', name: 'Civic EXL' }]);
});

test('parses valid FIPE currency and compares boundaries precisely in cents', () => {
  expect(parseFipePrice('R$ 100.000,01')).toBe(10000001);
  expect(parseFipePrice('R$ 0,00')).toBeNull();
  expect(parseFipePrice('indisponível')).toBeNull();
  expect(isOutsideFipeRange(8000000, 10000000)).toBe(false);
  expect(isOutsideFipeRange(12000000, 10000000)).toBe(false);
  expect(isOutsideFipeRange(7999999, 10000000)).toBe(true);
  expect(isOutsideFipeRange(12000001, 10000000)).toBe(true);
});
