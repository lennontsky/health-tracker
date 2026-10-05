import type { FinanceCategory, FinanceRecurringBill, FinanceTransaction } from './types';

export const INITIAL_CATEGORIES: FinanceCategory[] = [
  { id: 'cat-moradia', name: 'Moradia', color: 'indigo', icon: 'Home', isDefault: true },
  { id: 'cat-alimentacao', name: 'Alimentação', color: 'amber', icon: 'Utensils', isDefault: true },
  { id: 'cat-pets', name: 'Pets', color: 'emerald', icon: 'HeartHandshake', isDefault: true },
  { id: 'cat-mudanca', name: 'Mudança', color: 'sky', icon: 'Package', isDefault: true },
  { id: 'cat-familia', name: 'Família', color: 'purple', icon: 'Users', isDefault: true },
  { id: 'cat-saude', name: 'Saúde', color: 'rose', icon: 'Activity', isDefault: true },
  { id: 'cat-transporte', name: 'Transporte', color: 'blue', icon: 'Car', isDefault: true },
  { id: 'cat-lazer', name: 'Lazer', color: 'orange', icon: 'Smile', isDefault: true },
];

export const INITIAL_TRANSACTIONS: FinanceTransaction[] = [];

export const INITIAL_RECURRING_BILLS: FinanceRecurringBill[] = [];

export const INITIAL_BUDGET_CAPS: Record<string, number> = {};
