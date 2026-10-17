import * as XLSX from 'xlsx';
import type {
  ExportFinanceSpreadsheetResponse,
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
    return Math.round(raw * 100);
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
    const sheetRows = sheet.rows.map((row) => ({
      Data: row.date,
      Tipo: row.type === 'income' ? 'Receita' : 'Despesa',
      Categoria: row.categoryName,
      Descrição: row.description,
      'Valor (R$)': Number((row.amount / 100).toFixed(2)),
      'Forma de Pagamento': PAYMENT_TO_LABEL[row.paymentMethod] ?? 'PIX',
      Responsável: row.authorName ?? '',
    }));

    const worksheet =
      sheetRows.length > 0
        ? XLSX.utils.json_to_sheet(sheetRows, {
            header: [...SPREADSHEET_HEADERS],
          })
        : XLSX.utils.aoa_to_sheet([[...SPREADSHEET_HEADERS]]);

    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 12 },
      { wch: 20 },
      { wch: 30 },
      { wch: 14 },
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

    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      defval: '',
    });

    const parsedRows: FinanceSpreadsheetRow[] = [];
    for (const raw of rawRows) {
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

    sheets.push({
      monthYear: targetMonthYear,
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
