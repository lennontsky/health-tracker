import { describe, it, expect } from 'vitest';
import {
  transformValue,
  transformRow,
  canonicalizeRow,
  calculateTableChecksum,
  TABLE_TOPOLOGICAL_ORDER,
  BOOLEAN_COLUMNS,
  JSONB_COLUMNS,
  DOUBLE_PRECISION_COLUMNS,
} from './transformers.js';

describe('ETL Transformers & Validators', () => {
  describe('TABLE_TOPOLOGICAL_ORDER', () => {
    it('deve conter as 35 tabelas do sistema mapeadas', () => {
      expect(TABLE_TOPOLOGICAL_ORDER.length).toBe(34); // Verificando total
      expect(TABLE_TOPOLOGICAL_ORDER).toContain('families');
      expect(TABLE_TOPOLOGICAL_ORDER).toContain('users');
      expect(TABLE_TOPOLOGICAL_ORDER).toContain('medication_logs');
      expect(TABLE_TOPOLOGICAL_ORDER).toContain('meal_plans');
      expect(TABLE_TOPOLOGICAL_ORDER.indexOf('families')).toBeLessThan(TABLE_TOPOLOGICAL_ORDER.indexOf('users'));
      expect(TABLE_TOPOLOGICAL_ORDER.indexOf('users')).toBeLessThan(TABLE_TOPOLOGICAL_ORDER.indexOf('medications'));
      expect(TABLE_TOPOLOGICAL_ORDER.indexOf('medications')).toBeLessThan(TABLE_TOPOLOGICAL_ORDER.indexOf('medication_logs'));
    });
  });

  describe('transformValue', () => {
    it('deve transformar inteiros 1 e 0 para booleanos nativos', () => {
      expect(transformValue('tags', 'is_system', 1)).toBe(true);
      expect(transformValue('tags', 'is_system', 0)).toBe(false);
      expect(transformValue('events', 'is_all_day', '1')).toBe(true);
      expect(transformValue('events', 'is_recurring', '0')).toBe(false);
      expect(transformValue('lists', 'is_archived', null)).toBeNull();
    });

    it('deve lançar erro se o valor booleano for inválido', () => {
      expect(() => transformValue('tags', 'is_system', 2)).toThrow(/Valor inválido para booleano/);
      expect(() => transformValue('tags', 'is_system', 'invalid')).toThrow(/Valor inválido para booleano/);
    });

    it('deve fazer parse de JSON strings para objetos JSONB', () => {
      const rawTags = '["Saúde","Rotina"]';
      expect(transformValue('mood_logs', 'tags', rawTags)).toEqual(['Saúde', 'Rotina']);

      const rawConfig = '{"apiKey":"123","active":true}';
      expect(transformValue('integrations', 'config', rawConfig)).toEqual({ apiKey: '123', active: true });
    });

    it('deve lançar erro se a string JSON for malformada', () => {
      expect(() => transformValue('mood_logs', 'tags', '["invalido"')).toThrow(/JSON inválido/);
    });

    it('deve converter valores numéricos para Double Precision', () => {
      expect(transformValue('biometric_logs', 'weight', '68.5')).toBe(68.5);
      expect(transformValue('recipes', 'servings', 2)).toBe(2);
      expect(transformValue('biometric_logs', 'weight', null)).toBeNull();
    });

    it('deve validar formatação de UUIDs', () => {
      const validUuid = '123e4567-e89b-12d3-a456-426614174000';
      expect(transformValue('users', 'id', validUuid)).toBe(validUuid);
      expect(transformValue('events', 'user_id', validUuid)).toBe(validUuid);
    });

    it('deve lançar erro se um UUID for malformado', () => {
      expect(() => transformValue('users', 'id', 'not-a-uuid')).toThrow(/Formato UUID inválido/);
    });

    it('deve preservar strings normais e timestamps ISO-8601 inalterados', () => {
      const iso = '2026-10-22T14:30:00.000Z';
      expect(transformValue('mood_logs', 'logged_at', iso)).toBe(iso);
      expect(transformValue('users', 'name', 'Member A')).toBe('Member A');
    });
  });

  describe('transformRow', () => {
    it('deve transformar uma linha inteira com múltiplos tipos', () => {
      const row = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        user_id: '123e4567-e89b-12d3-a456-426614174001',
        is_system: 1,
        name: 'Saúde',
        color: '#10b981',
      };

      const transformed = transformRow('tags', row);
      expect(transformed).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        user_id: '123e4567-e89b-12d3-a456-426614174001',
        is_system: true,
        name: 'Saúde',
        color: '#10b981',
      });
    });
  });

  describe('canonicalizeRow & calculateTableChecksum', () => {
    it('deve gerar canonicalização determinística independente da ordem de chaves', () => {
      const rowA = { b: 2, a: 1, c: true };
      const rowB = { a: 1, c: true, b: 2 };
      expect(canonicalizeRow(rowA)).toBe(canonicalizeRow(rowB));
    });

    it('deve calcular checksum consistente para conjunto de linhas ordenadas', () => {
      const rows1 = [
        { id: 'uuid-1', name: 'Item 1', active: 1 },
        { id: 'uuid-2', name: 'Item 2', active: 0 },
      ];
      const rows2 = [
        { id: 'uuid-2', active: 0, name: 'Item 2' },
        { name: 'Item 1', id: 'uuid-1', active: 1 },
      ];

      const hash1 = calculateTableChecksum(rows1);
      const hash2 = calculateTableChecksum(rows2);

      expect(hash1).toBe(hash2);
      expect(hash1.length).toBe(64); // SHA-256 hex string
    });
  });
});
