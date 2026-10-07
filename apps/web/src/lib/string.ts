/**
 * Formata um texto para que a primeira letra seja maiúscula e o restante minúsculo.
 * Exemplo: "SAÚDE" -> "Saúde", "trabalho" -> "Trabalho", "ESTUDOS E LAZER" -> "Estudos e lazer"
 */
export function formatSentenceCase(text: string): string {
  if (!text) return '';
  const trimmed = text.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}
