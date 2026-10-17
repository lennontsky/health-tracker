import { describe, expect, it } from 'vitest';
import {
  buildSpreadsheetWorkbookBuffer,
  formatMonthYearLabel,
  parseCurrencyToCents,
  parseSpreadsheetWorkbookBuffer,
  shiftMonthYear,
} from './spreadsheet';

describe('Finance Spreadsheet Utilities', () => {
  it('should format and shift monthYear strings accurately', () => {
    expect(formatMonthYearLabel('2026-10')).toBe('Outubro 2026');
    expect(shiftMonthYear('2026-10', -1)).toBe('2026-09');
    expect(shiftMonthYear('2026-12', 1)).toBe('2027-01');
    expect(shiftMonthYear('2026-01', -1)).toBe('2025-12');
  });

  it('should parse currency values in numbers and formatted strings to cents', () => {
    expect(parseCurrencyToCents(45.9)).toBe(4590);
    expect(parseCurrencyToCents('45,90')).toBe(4590);
    expect(parseCurrencyToCents('R$ 1.250,50')).toBe(125050);
    expect(parseCurrencyToCents('')).toBe(0);
  });

  it('should round-trip export and import multi-sheet .xlsx workbooks with monthly budget and transactions', () => {
    const exportedData = {
      sheets: [
        {
          monthYear: '2026-10',
          budget: {
            totalIncomeTarget: 850000,
            categoryBudgets: [
              { categoryName: 'Moradia', plannedAmount: 250000 },
              { categoryName: 'Alimentação', plannedAmount: 180000 },
            ],
          },
          rows: [
            {
              date: '2026-10-05',
              type: 'income' as const,
              categoryName: 'Salário',
              description: 'Salário Outubro',
              amount: 850000,
              paymentMethod: 'pix' as const,
              authorName: 'Clara',
            },
            {
              date: '2026-10-14',
              type: 'expense' as const,
              categoryName: 'Alimentação',
              description: 'Supermercado',
              amount: 64590,
              paymentMethod: 'meal_voucher' as const,
              authorName: 'Clara',
            },
          ],
        },
        {
          monthYear: '2026-11',
          budget: {
            totalIncomeTarget: 900000,
            categoryBudgets: [
              { categoryName: 'Viagem', plannedAmount: 150000 },
            ],
          },
          rows: [
            {
              date: '2026-11-12',
              type: 'expense' as const,
              categoryName: 'Viagem',
              description: 'Reserva Hotel',
              amount: 98000,
              paymentMethod: 'credit_card' as const,
              authorName: 'Clara',
            },
          ],
        },
      ],
    };

    const buffer = buildSpreadsheetWorkbookBuffer(exportedData);
    const imported = parseSpreadsheetWorkbookBuffer(buffer);

    expect(imported).toEqual(exportedData);
  });

  it('should maintain backward compatibility with sheets that only contain transaction rows', () => {
    const legacyData = {
      sheets: [
        {
          monthYear: '2026-10',
          rows: [
            {
              date: '2026-10-14',
              type: 'expense' as const,
              categoryName: 'Alimentação',
              description: 'Supermercado',
              amount: 64590,
              paymentMethod: 'meal_voucher' as const,
              authorName: 'Clara',
            },
          ],
        },
      ],
    };

    const buffer = buildSpreadsheetWorkbookBuffer(legacyData);
    const imported = parseSpreadsheetWorkbookBuffer(buffer);

    expect(imported).toEqual(legacyData);
  });
});
