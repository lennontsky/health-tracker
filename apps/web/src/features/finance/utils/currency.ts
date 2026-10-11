export function formatCentsToBRL(cents: number): string {
  const value = cents / 100;
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function parseBRLInputToCents(val: string): number {
  if (!val) return 0;
  // Limpa caracteres não numéricos exceto vírgula ou ponto
  const clean = val.replace(/[^\d.,]/g, '').replace(',', '.');
  const num = parseFloat(clean);
  if (isNaN(num)) return 0;
  return Math.round(num * 100);
}
