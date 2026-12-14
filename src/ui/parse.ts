const MAX_KG = 500;
const MAX_COUNT = 9999;

export function parseKg(text: string): number | null {
  const normalized: string = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const value: number = Number(normalized);
  return value > 0 && value <= MAX_KG ? value : null;
}

export function parseCount(text: string): number | null {
  const normalized: string = text.trim();
  if (!/^\d+$/.test(normalized)) return null;
  const value: number = Number(normalized);
  return value <= MAX_COUNT ? value : null;
}
