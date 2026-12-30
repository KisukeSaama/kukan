const decimal =
  /^[+-]?(?:(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.]\d*)?|[,.]\d+)$/;

export function parseFrenchDecimal(text: string): number | null {
  const trimmed = text.trim();
  if (!decimal.test(trimmed)) return null;
  const value = Number(
    trimmed.replace(/[ \u00a0\u202f]/g, '').replace(',', '.'),
  );
  return Number.isFinite(value) ? value : null;
}

export function formatMeasurement(value: number, precision: number): string {
  return new Intl.NumberFormat('fr-FR', {
    useGrouping: false,
    maximumFractionDigits: precision,
  }).format(value);
}
