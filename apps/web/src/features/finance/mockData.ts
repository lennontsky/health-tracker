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

export const INITIAL_TRANSACTIONS: FinanceTransaction[] = [
  {
    id: 'tx-1',
    type: 'income',
    amount: 540000, // R$ 5.400,00
    description: 'Salário Mensal',
    categoryId: 'cat-familia',
    author: 'Clara',
    paymentMethod: 'pix',
    transactionDate: '2026-10-01T09:00:00.000Z',
    createdAt: '2026-10-01T09:00:00.000Z',
  },
  {
    id: 'tx-2',
    type: 'income',
    amount: 400000, // R$ 4.000,00
    description: 'Remuneração / Projetos',
    categoryId: 'cat-familia',
    author: 'Lennon',
    paymentMethod: 'pix',
    transactionDate: '2026-10-02T10:30:00.000Z',
    createdAt: '2026-10-02T10:30:00.000Z',
  },
  {
    id: 'tx-3',
    type: 'expense',
    amount: 220000, // R$ 2.200,00
    description: 'Aluguel do Apartamento',
    categoryId: 'cat-moradia',
    author: 'Lennon',
    paymentMethod: 'pix',
    recurringBillId: 'bill-1',
    transactionDate: '2026-10-05T08:00:00.000Z',
    createdAt: '2026-10-05T08:00:00.000Z',
  },
  {
    id: 'tx-4',
    type: 'expense',
    amount: 18450, // R$ 184,50
    description: 'Supermercado Dia',
    categoryId: 'cat-alimentacao',
    author: 'Clara',
    paymentMethod: 'meal_voucher',
    transactionDate: '2026-10-03T18:40:00.000Z',
    createdAt: '2026-10-03T18:40:00.000Z',
  },
  {
    id: 'tx-5',
    type: 'expense',
    amount: 18000, // R$ 180,00
    description: 'Ração Golden & Petiscos',
    categoryId: 'cat-pets',
    author: 'Clara',
    paymentMethod: 'credit_card',
    subjectName: '🐾 Rex',
    transactionDate: '2026-10-04T15:20:00.000Z',
    createdAt: '2026-10-04T15:20:00.000Z',
  },
  {
    id: 'tx-6',
    type: 'expense',
    amount: 9500, // R$ 95,00
    description: 'Caixas de Papelão e Fitas',
    categoryId: 'cat-mudanca',
    author: 'Lennon',
    paymentMethod: 'pix',
    transactionDate: '2026-10-02T14:10:00.000Z',
    createdAt: '2026-10-02T14:10:00.000Z',
  },
  {
    id: 'tx-7',
    type: 'expense',
    amount: 12000, // R$ 120,00
    description: 'Abastecimento Posto Shell',
    categoryId: 'cat-transporte',
    author: 'Lennon',
    paymentMethod: 'debit_card',
    transactionDate: '2026-10-03T11:15:00.000Z',
    createdAt: '2026-10-03T11:15:00.000Z',
  },
  {
    id: 'tx-8',
    type: 'expense',
    amount: 4590, // R$ 45,90
    description: 'Farmácia Raia (Vitaminas)',
    categoryId: 'cat-saude',
    author: 'Clara',
    paymentMethod: 'pix',
    transactionDate: '2026-10-04T19:00:00.000Z',
    createdAt: '2026-10-04T19:00:00.000Z',
  },
];

export const INITIAL_RECURRING_BILLS: FinanceRecurringBill[] = [
  {
    id: 'bill-1',
    title: 'Aluguel do Apartamento',
    categoryId: 'cat-moradia',
    expectedAmount: 220000, // R$ 2.200,00
    dueDay: 5,
    status: 'paid',
    paidAmount: 220000,
    paidAt: '2026-10-05T08:00:00.000Z',
  },
  {
    id: 'bill-2',
    title: 'Conta de Energia (Luz)',
    categoryId: 'cat-moradia',
    expectedAmount: 28000, // R$ 280,00
    dueDay: 10,
    status: 'pending',
  },
  {
    id: 'bill-3',
    title: 'Internet Fibra Óptica',
    categoryId: 'cat-moradia',
    expectedAmount: 13990, // R$ 139,90
    dueDay: 15,
    status: 'pending',
  },
  {
    id: 'bill-4',
    title: 'Plano de Saúde Familiar',
    categoryId: 'cat-saude',
    expectedAmount: 65000, // R$ 650,00
    dueDay: 20,
    status: 'pending',
  },
];

export const INITIAL_BUDGET_CAPS: Record<string, number> = {
  'cat-moradia': 280000, // R$ 2.800,00
  'cat-alimentacao': 200000, // R$ 2.000,00
  'cat-pets': 50000, // R$ 500,00
  'cat-mudanca': 120000, // R$ 1.200,00
  'cat-familia': 70000, // R$ 700,00
  'cat-saude': 60000, // R$ 600,00
  'cat-transporte': 40000, // R$ 400,00
  'cat-lazer': 50000, // R$ 500,00
};
