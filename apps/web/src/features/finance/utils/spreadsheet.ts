import * as XLSX from 'xlsx';
import type {
  ExportFinanceSpreadsheetResponse,
  FinanceSpreadsheetBudget,
  FinanceSpreadsheetCategoryBudget,
  FinanceSpreadsheetDebtRow,
  FinanceSpreadsheetRow,
  FinanceSpreadsheetSheet,
  ImportFinanceSpreadsheetInput,
  PaymentMethod,
  TransactionType,
} from '@health-tracker/shared';

export const SPREADSHEET_HEADERS = [
  'Data',
  'Tipo',
  'Categoria',
  'Descrição',
  'Valor (R$)',
  'Forma de Pagamento',
  'Responsável',
] as const;

export const SPREADSHEET_BUDGET_HEADERS = [
  'ORÇAMENTO DO MÊS',
  'Categoria / Item',
  'Valor Planejado (R$)',
  'Realizado (R$)',
] as const;

export const SPREADSHEET_DEBT_HEADERS = [
  'DÍVIDAS E PARCELAMENTOS',
  'Credor',
  'Categoria',
  'Valor Parcela (R$)',
  'Parcela',
  'Dia Vencimento',
  'Status no Mês',
] as const;

const PAYMENT_TO_LABEL: Record<PaymentMethod, string> = {
  pix: 'PIX',
  credit_card: 'Cartão de Crédito',
  debit_card: 'Cartão de Débito',
  meal_voucher: 'Vale Refeição',
  cash: 'Dinheiro',
};

const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function formatMonthYearLabel(monthYear: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthYear);
  if (!match) return monthYear;
  const year = match[1];
  const monthIdx = parseInt(match[2], 10) - 1;
  const monthName = MONTH_NAMES_PT[monthIdx] || match[2];
  return `${monthName} ${year}`;
}

export function shiftMonthYear(monthYear: string, deltaMonths: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthYear);
  if (!match) return monthYear;
  const year = parseInt(match[1], 10);
  const monthIndex = parseInt(match[2], 10) - 1;
  const date = new Date(Date.UTC(year, monthIndex + deltaMonths, 1));
  const nextYear = date.getUTCFullYear();
  const nextMonth = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${nextYear}-${nextMonth}`;
}

export function parseCurrencyToCents(raw: unknown): number {
  if (typeof raw === 'number') {
    return raw > 0 ? Math.round(raw * 100) : 0;
  }
  if (typeof raw !== 'string') return 0;

  const cleaned = raw.replace(/[R$\s]/g, '').trim();
  if (!cleaned) return 0;

  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    // Ex: 1.250,90 -> 1250.90
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    // Ex: 45,90 -> 45.90
    normalized = cleaned.replace(',', '.');
  }

  const parsed = Number.parseFloat(normalized);
  if (Number.isNaN(parsed) || parsed <= 0) return 0;
  return Math.round(parsed * 100);
}

export function parseInstallmentFraction(raw: unknown): {
  currentInstallment: number;
  totalInstallments: number;
} {
  const str = String(raw ?? '').trim();
  const match = /^(\d+)\s*\/\s*(\d+)$/.exec(str);
  if (match) {
    const current = Math.max(1, Number.parseInt(match[1], 10) || 1);
    const total = Math.max(current, Number.parseInt(match[2], 10) || current);
    return { currentInstallment: current, totalInstallments: total };
  }
  const single = Number.parseInt(str, 10);
  if (!Number.isNaN(single) && single > 0) {
    return { currentInstallment: 1, totalInstallments: single };
  }
  return { currentInstallment: 1, totalInstallments: 1 };
}

export function parseTransactionType(raw: unknown): TransactionType {
  const normalized = String(raw ?? '')
    .trim()
    .toLowerCase();
  if (
    normalized === 'receita' ||
    normalized === 'income' ||
    normalized === 'entrada'
  ) {
    return 'income';
  }
  return 'expense';
}

export function parsePaymentMethod(raw: unknown): PaymentMethod {
  const normalized = String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (normalized.includes('credito') || normalized === 'credit_card') {
    return 'credit_card';
  }
  if (normalized.includes('debito') || normalized === 'debit_card') {
    return 'debit_card';
  }
  if (
    normalized.includes('vale') ||
    normalized.includes('refeicao') ||
    normalized.includes('alimentacao') ||
    normalized === 'vr' ||
    normalized === 'va' ||
    normalized === 'meal_voucher'
  ) {
    return 'meal_voucher';
  }
  if (
    normalized.includes('dinheiro') ||
    normalized.includes('especie') ||
    normalized === 'cash'
  ) {
    return 'cash';
  }
  return 'pix';
}

export function normalizeCellDate(raw: unknown, fallbackMonthYear: string): string {
  if (typeof raw === 'number') {
    const parsedDate = XLSX.SSF.parse_date_code(raw);
    if (parsedDate && parsedDate.y && parsedDate.m && parsedDate.d) {
      const y = String(parsedDate.y).padStart(4, '0');
      const m = String(parsedDate.m).padStart(2, '0');
      const d = String(parsedDate.d).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }

  const text = String(raw ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    return text.slice(0, 10);
  }

  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (brMatch) {
    return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  }

  return `${fallbackMonthYear}-01`;
}

export function buildSpreadsheetWorkbookBuffer(
  data: ExportFinanceSpreadsheetResponse,
): ArrayBuffer {
  const workbook = XLSX.utils.book_new();

  const sheetsToWrite: FinanceSpreadsheetSheet[] =
    data.sheets.length > 0
      ? data.sheets
      : [{ monthYear: '2026-10', rows: [] }];

  for (const sheet of sheetsToWrite) {
    const aoa: unknown[][] = [];

    if (sheet.budget) {
      const realizedIncome = sheet.rows
        .filter((r) => r.type === 'income')
        .reduce((sum, r) => sum + r.amount, 0);

      const realizedByCategory = new Map<string, number>();
      for (const r of sheet.rows) {
        if (r.type === 'expense') {
          const key = r.categoryName.trim().toLowerCase();
          realizedByCategory.set(key, (realizedByCategory.get(key) ?? 0) + r.amount);
        }
      }

      aoa.push([...SPREADSHEET_BUDGET_HEADERS]);
      aoa.push([
        'Renda Prevista',
        'Renda Familiar',
        Number((sheet.budget.totalIncomeTarget / 100).toFixed(2)),
        Number((realizedIncome / 100).toFixed(2)),
      ]);

      for (const catBudget of sheet.budget.categoryBudgets) {
        const realizedCat =
          realizedByCategory.get(catBudget.categoryName.trim().toLowerCase()) ?? 0;
        aoa.push([
          'Teto Categoria',
          catBudget.categoryName,
          Number((catBudget.plannedAmount / 100).toFixed(2)),
          Number((realizedCat / 100).toFixed(2)),
        ]);
      }

      // Linha em branco separando o bloco de Orçamento
      aoa.push([]);
    }

    if (sheet.debts && sheet.debts.length > 0) {
      aoa.push([...SPREADSHEET_DEBT_HEADERS]);

      for (const debt of sheet.debts) {
        aoa.push([
          debt.title,
          debt.creditor,
          debt.categoryName,
          Number((debt.installmentAmount / 100).toFixed(2)),
          `${debt.currentInstallment}/${debt.totalInstallments}`,
          debt.dueDay,
          debt.status === 'paid' ? 'Pago' : 'Pendente',
        ]);
      }

      // Linha em branco separando o bloco de Dívidas da tabela de Lançamentos
      aoa.push([]);
    }

    aoa.push([...SPREADSHEET_HEADERS]);

    for (const row of sheet.rows) {
      aoa.push([
        row.date,
        row.type === 'income' ? 'Receita' : 'Despesa',
        row.categoryName,
        row.description,
        Number((row.amount / 100).toFixed(2)),
        PAYMENT_TO_LABEL[row.paymentMethod] ?? 'PIX',
        row.authorName ?? '',
      ]);
    }

    const worksheet = XLSX.utils.aoa_to_sheet(aoa);

    worksheet['!cols'] = [
      { wch: 24 },
      { wch: 22 },
      { wch: 22 },
      { wch: 30 },
      { wch: 16 },
      { wch: 20 },
      { wch: 16 },
    ];

    XLSX.utils.book_append_sheet(workbook, worksheet, sheet.monthYear);
  }

  const out = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return out as ArrayBuffer;
}

export function downloadFinanceSpreadsheet(
  data: ExportFinanceSpreadsheetResponse,
  filename = 'financeiro-health-tracker.xlsx',
): void {
  const buffer = buildSpreadsheetWorkbookBuffer(data);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function normalizeHeaderKey(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function parseSpreadsheetWorkbookBuffer(
  buffer: ArrayBuffer,
  fallbackMonthYear = '2026-10',
): ImportFinanceSpreadsheetInput {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheets: FinanceSpreadsheetSheet[] = [];

  for (const sheetName of workbook.SheetNames) {
    const trimmedName = sheetName.trim();
    const isMonthSheet = /^\d{4}-\d{2}$/.test(trimmedName);
    if (!isMonthSheet && workbook.SheetNames.length > 1) {
      continue;
    }

    const targetMonthYear = isMonthSheet ? trimmedName : fallbackMonthYear;
    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) continue;

    const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: '',
    });

    let hasBudgetSection = false;
    let totalIncomeTarget = 0;
    const categoryBudgets: FinanceSpreadsheetCategoryBudget[] = [];
    let hasDebtSection = false;
    const parsedDebts: FinanceSpreadsheetDebtRow[] = [];
    let currentSection: 'none' | 'budget' | 'debts' = 'none';
    let txHeaderIndex = -1;
    let txHeaderNames: string[] = [];

    for (let i = 0; i < matrix.length; i++) {
      const rowCells = matrix[i] ?? [];
      const col0Norm = normalizeHeaderKey(rowCells[0]);
      const col1Norm = normalizeHeaderKey(rowCells[1]);

      if (
        (col0Norm === 'data' || col0Norm === 'date') &&
        (col1Norm === 'tipo' ||
          col1Norm === 'type' ||
          normalizeHeaderKey(rowCells[2]).startsWith('cat') ||
          normalizeHeaderKey(rowCells[3]).startsWith('desc'))
      ) {
        txHeaderIndex = i;
        txHeaderNames = rowCells.map((c: unknown) => String(c ?? '').trim());
        break;
      }

      if (
        (col0Norm.includes('divida') || col0Norm.includes('parcelamento')) &&
        (col1Norm.includes('credor') ||
          col1Norm.includes('instituicao') ||
          normalizeHeaderKey(rowCells[4]).includes('parcela'))
      ) {
        hasDebtSection = true;
        currentSection = 'debts';
        continue;
      }

      if (col0Norm.includes('orcamento')) {
        hasBudgetSection = true;
        currentSection = 'budget';
        continue;
      }

      const isBlankRow = rowCells.every((c) => String(c ?? '').trim() === '');
      if (isBlankRow) {
        currentSection = 'none';
        continue;
      }

      if (currentSection === 'debts') {
        const title = String(rowCells[0] ?? '').trim();
        const creditor = String(rowCells[1] ?? '').trim();
        const categoryName = String(rowCells[2] ?? 'Outros').trim() || 'Outros';
        const installmentAmount = parseCurrencyToCents(rowCells[3]);
        const { currentInstallment, totalInstallments } = parseInstallmentFraction(
          rowCells[4],
        );
        const dueDayRaw = Number.parseInt(String(rowCells[5] ?? '10'), 10);
        const dueDay =
          !Number.isNaN(dueDayRaw) && dueDayRaw >= 1 && dueDayRaw <= 31 ? dueDayRaw : 10;
        const statusNorm = normalizeHeaderKey(rowCells[6]);
        const status: 'paid' | 'pending' =
          statusNorm.startsWith('pag') ||
          statusNorm === 'paid' ||
          statusNorm === 'quitado'
            ? 'paid'
            : 'pending';

        if (title && creditor && installmentAmount > 0) {
          parsedDebts.push({
            title,
            creditor,
            categoryName,
            installmentAmount,
            currentInstallment,
            totalInstallments,
            dueDay,
            status,
          });
        }
        continue;
      }

      if (
        col0Norm === 'renda prevista' ||
        col0Norm === 'renda familiar' ||
        col1Norm === 'renda familiar'
      ) {
        hasBudgetSection = true;
        totalIncomeTarget = parseCurrencyToCents(rowCells[2]);
        continue;
      }

      if (
        col0Norm === 'teto categoria' ||
        col0Norm === 'meta categoria' ||
        col0Norm === 'orcamento categoria'
      ) {
        hasBudgetSection = true;
        const categoryName = String(rowCells[1] ?? '').trim();
        const plannedAmount = parseCurrencyToCents(rowCells[2]);
        if (categoryName) {
          categoryBudgets.push({
            categoryName,
            plannedAmount,
          });
        }
      }
    }

    const parsedRows: FinanceSpreadsheetRow[] = [];

    if (txHeaderIndex >= 0) {
      for (let i = txHeaderIndex + 1; i < matrix.length; i++) {
        const rowCells = matrix[i] ?? [];
        const raw: Record<string, unknown> = {};
        for (let c = 0; c < txHeaderNames.length; c++) {
          const key = txHeaderNames[c];
          if (key) {
            raw[key] = rowCells[c] ?? '';
          }
        }

        const description = String(
          raw['Descrição'] ?? raw['Descricao'] ?? raw['description'] ?? '',
        ).trim();
        const categoryName = String(
          raw['Categoria'] ?? raw['category'] ?? 'Outros',
        ).trim();
        const rawValue =
          raw['Valor (R$)'] ?? raw['Valor'] ?? raw['amount'] ?? 0;
        const amount = parseCurrencyToCents(rawValue);

        if (!description || amount <= 0) {
          continue;
        }

        const rawDate = raw['Data'] ?? raw['date'] ?? '';
        const date = normalizeCellDate(rawDate, targetMonthYear);
        const type = parseTransactionType(raw['Tipo'] ?? raw['type']);
        const paymentMethod = parsePaymentMethod(
          raw['Forma de Pagamento'] ?? raw['Pagamento'] ?? raw['paymentMethod'],
        );
        const authorRaw = String(
          raw['Responsável'] ?? raw['Responsavel'] ?? raw['authorName'] ?? '',
        ).trim();

        parsedRows.push({
          date,
          type,
          categoryName: categoryName || 'Outros',
          description,
          amount,
          paymentMethod,
          authorName: authorRaw || undefined,
        });
      }
    }

    const budget: FinanceSpreadsheetBudget | undefined = hasBudgetSection
      ? {
          totalIncomeTarget,
          categoryBudgets,
        }
      : undefined;

    sheets.push({
      monthYear: targetMonthYear,
      ...(budget ? { budget } : {}),
      ...(hasDebtSection ? { debts: parsedDebts } : {}),
      rows: parsedRows,
    });
  }

  if (sheets.length === 0) {
    throw new Error(
      'Nenhuma aba mensal válida (formato YYYY-MM, ex: 2026-10) foi encontrada na planilha.',
    );
  }

  return { sheets };
}
