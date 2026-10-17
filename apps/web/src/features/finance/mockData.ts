import type { FinanceCategory, FinanceDebt, FinanceRecurringBill, FinanceTransaction } from './types';

export const INITIAL_CATEGORIES: FinanceCategory[] = [
  // Despesas
  { id: 'cat-moradia', name: 'Moradia', color: 'indigo', icon: 'Home', type: 'expense', isDefault: true },
  { id: 'cat-alimentacao', name: 'Alimentação', color: 'amber', icon: 'Utensils', type: 'expense', isDefault: true },
  { id: 'cat-pets', name: 'Pets', color: 'emerald', icon: 'HeartHandshake', type: 'expense', isDefault: true },
  { id: 'cat-mudanca', name: 'Mudança', color: 'sky', icon: 'Package', type: 'expense', isDefault: true },
  { id: 'cat-familia', name: 'Família', color: 'purple', icon: 'Users', type: 'expense', isDefault: true },
  { id: 'cat-saude', name: 'Saúde', color: 'rose', icon: 'Activity', type: 'expense', isDefault: true },
  { id: 'cat-transporte', name: 'Transporte', color: 'blue', icon: 'Car', type: 'expense', isDefault: true },
  { id: 'cat-lazer', name: 'Lazer', color: 'orange', icon: 'Smile', type: 'expense', isDefault: true },

  // Receitas
  { id: 'cat-salario', name: 'Salário', color: 'emerald', icon: 'Briefcase', type: 'income', isDefault: true },
  { id: 'cat-freelance', name: 'Freelance / Extra', color: 'sky', icon: 'Laptop', type: 'income', isDefault: true },
  { id: 'cat-investimentos', name: 'Investimentos', color: 'indigo', icon: 'TrendingUp', type: 'income', isDefault: true },
  { id: 'cat-reembolsos', name: 'Reembolsos / Benefícios', color: 'amber', icon: 'Receipt', type: 'income', isDefault: true },
  { id: 'cat-outros-income', name: 'Outros (Receita)', color: 'purple', icon: 'PlusCircle', type: 'income', isDefault: true },
];

export const INITIAL_TRANSACTIONS: FinanceTransaction[] = [];

export const INITIAL_RECURRING_BILLS: FinanceRecurringBill[] = [];

export const INITIAL_DEBTS: FinanceDebt[] = [];

export const INITIAL_BUDGET_CAPS: Record<string, number> = {};
