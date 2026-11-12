import { isOutsideFipeRange, matchingFipeBrands, matchingFipeModels, parseFipeFuelType, parseFipePrice } from './fipe';
import { FuelType } from '@/modules/vehicles/vehicle.enums';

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

test('maps fuel names from FIPE year options to vehicle fuel types', () => {
  expect(parseFipeFuelType('2022 Gasolina')).toBe(FuelType.GASOLINE);
  expect(parseFipeFuelType('2023 Álcool')).toBe(FuelType.ETHANOL);
  expect(parseFipeFuelType('2024 Flex')).toBe(FuelType.FLEX);
  expect(parseFipeFuelType('2024 Gasolina/Álcool')).toBe(FuelType.FLEX);
  expect(parseFipeFuelType('2024 Elétrico')).toBe(FuelType.ELECTRIC);
  expect(parseFipeFuelType('2024 Gasolina/Elétrico')).toBe(FuelType.HYBRID);
  expect(parseFipeFuelType('2024 Híbrido')).toBe(FuelType.HYBRID);
  expect(parseFipeFuelType('ano desconhecido')).toBeNull();
});
