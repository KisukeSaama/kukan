import { describe, expect, it } from 'vitest';
import { formatMeasurement, parseFrenchDecimal } from './measurements';

describe('Saisie des mesures', () => {
  it.each([
    ['2,75', 2.75],
    ['2.75', 2.75],
    ['-,25', -0.25],
    ['1\u202f234,5', 1234.5],
  ])('interprète %s', (input, value) =>
    expect(parseFrenchDecimal(input)).toBe(value),
  );

  it.each(['', '2,5 m', '1e3', '2,5.1', '12 34'])('refuse %j', (input) => {
    expect(parseFrenchDecimal(input)).toBeNull();
  });

  it('affiche la virgule décimale et la précision demandée', () => {
    expect(formatMeasurement(2.5457, 3)).toBe('2,546');
    expect(formatMeasurement(-135.25, 2)).toBe('-135,25');
  });
});
