import { describe, it, expect } from 'vitest';
import { formatSentenceCase } from './string';

describe('formatSentenceCase', () => {
  it('deve converter primeira letra para maiúscula e restante para minúsculo', () => {
    expect(formatSentenceCase('SAÚDE')).toBe('Saúde');
    expect(formatSentenceCase('trabalho')).toBe('Trabalho');
    expect(formatSentenceCase('eSTUdos')).toBe('Estudos');
    expect(formatSentenceCase('CONSULTA MÉDICA')).toBe('Consulta médica');
  });

  it('deve lidar com strings vazias e espaços extras', () => {
    expect(formatSentenceCase('')).toBe('');
    expect(formatSentenceCase('   ')).toBe('');
    expect(formatSentenceCase('  pessoal  ')).toBe('Pessoal');
  });
});
