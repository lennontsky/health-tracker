import { createHash } from 'node:crypto';

// ----------------------------------------------------------------------
// MAPEAMENTO DECLARATIVO DE TIPOS E TABELAS
// ----------------------------------------------------------------------

export const TABLE_TOPOLOGICAL_ORDER: string[] = [
  'families',
  'users',
  'dependents',
  'tags',
  'finance_categories',
  'finance_budgets',
  'finance_recurring_bills',
  'finance_debts',
  'finance_transactions',
  'events',
  'event_reactions',
  'medications',
  'medication_logs',
  'symptoms',
  'symptom_logs',
  'mood_logs',
  'sleep_logs',
  'appointments',
  'appointment_attachments',
  'recipes',
  'recipe_ingredients',
  'meals',
  'meal_items',
  'activities',
  'substance_logs',
  'biometric_logs',
  'lists',
  'list_items',
  'integrations',
  'routine_blocks',
  'habits',
  'habit_logs',
  'cycle_logs',
  'meal_plans',
];

export const BOOLEAN_COLUMNS = new Set([
  'tags.is_system',
  'events.is_all_day',
  'events.is_recurring',
  'medications.is_as_needed',
  'mood_logs.sent_to_psychologist',
  'appointments.is_recurring',
  'lists.is_featured',
  'lists.is_archived',
  'list_items.checked',
  'integrations.enabled',
  'finance_categories.is_default',
  'finance_recurring_bills.is_active',
  'finance_debts.is_active',
  'habits.is_archived',
]);

export const JSONB_COLUMNS = new Set([
  'mood_logs.tags',
  'meals.tags',
  'substance_logs.effects',
  'integrations.config',
]);

export const DOUBLE_PRECISION_COLUMNS = new Set([
  'recipes.servings',
  'recipe_ingredients.amount',
  'meal_items.amount',
  'biometric_logs.weight',
  'biometric_logs.height',
]);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ----------------------------------------------------------------------
// FUNÇÕES PURAS DE TRANSFORMAÇÃO E VALIDAÇÃO
// ----------------------------------------------------------------------

export function transformValue(tableName: string, columnName: string, rawValue: any): any {
  if (rawValue === null || rawValue === undefined) {
    return null;
  }

  const key = `${tableName}.${columnName}`;

  // 1. Transformação de Booleanos (SQLite 0/1 -> PG boolean)
  if (BOOLEAN_COLUMNS.has(key)) {
    if (rawValue === 1 || rawValue === true || rawValue === '1') return true;
    if (rawValue === 0 || rawValue === false || rawValue === '0') return false;
    throw new Error(`Valor inválido para booleano na coluna '${key}': ${rawValue}`);
  }

  // 2. Transformação de JSONB (SQLite text -> PG jsonb)
  if (JSONB_COLUMNS.has(key)) {
    if (typeof rawValue === 'string') {
      try {
        return JSON.parse(rawValue);
      } catch (err: any) {
        throw new Error(`JSON inválido na coluna '${key}': ${rawValue} (${err.message})`);
      }
    }
    return rawValue;
  }

  // 3. Transformação de Double Precision (Float de 64 bits)
  if (DOUBLE_PRECISION_COLUMNS.has(key)) {
    const num = Number(rawValue);
    if (Number.isNaN(num)) {
      throw new Error(`Valor numérico inválido para '${key}': ${rawValue}`);
    }
    return num;
  }

  // 4. Validação de UUIDs
  if (columnName === 'id' || columnName.endsWith('_id')) {
    if (typeof rawValue === 'string' && rawValue.trim() !== '') {
      if (!UUID_REGEX.test(rawValue)) {
        throw new Error(`Formato UUID inválido na coluna '${key}': ${rawValue}`);
      }
    }
    return rawValue;
  }

  // 5. Preservação padrão
  return rawValue;
}

export function transformRow(tableName: string, row: Record<string, any>): Record<string, any> {
  const transformed: Record<string, any> = {};
  for (const [col, val] of Object.entries(row)) {
    transformed[col] = transformValue(tableName, col, val);
  }
  return transformed;
}

export function canonicalizeValue(val: any): any {
  if (val === null || val === undefined) return null;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') {
    // Normaliza inteiros e floats
    return Number.isInteger(val) ? val : Number(val.toFixed(4));
  }
  if (Array.isArray(val)) {
    return val.map(canonicalizeValue);
  }
  if (typeof val === 'object') {
    const sortedObj: Record<string, any> = {};
    for (const k of Object.keys(val).sort()) {
      sortedObj[k] = canonicalizeValue(val[k]);
    }
    return sortedObj;
  }
  return String(val);
}

export function canonicalizeRow(row: Record<string, any>): string {
  const sortedRow: Record<string, any> = {};
  for (const key of Object.keys(row).sort()) {
    sortedRow[key] = canonicalizeValue(row[key]);
  }
  return JSON.stringify(sortedRow);
}

export function calculateTableChecksum(rows: Array<Record<string, any>>): string {
  // Ordena deterministicamente por 'id' se presente
  const sortedRows = [...rows].sort((a, b) => {
    if (a.id && b.id) {
      return String(a.id).localeCompare(String(b.id));
    }
    return 0;
  });

  const hash = createHash('sha256');
  for (const r of sortedRows) {
    hash.update(canonicalizeRow(r));
    hash.update('\n');
  }
  return hash.digest('hex');
}
