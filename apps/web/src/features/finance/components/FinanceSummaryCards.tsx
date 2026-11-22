import { ArrowDownLeft, ArrowRightLeft, ArrowUpRight, CalendarClock, Wallet } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import type { FinanceScope } from '../types';
import { formatCentsToBRL } from '../utils/currency';

type FinanceSummaryCardsProps = {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  pendingBillsCount: number;
  pendingBillsAmount?: number;
  plannedIncome?: number;
  scope?: FinanceScope;
  totalWithdrawals?: number;
};

export function FinanceSummaryCards({
  totalIncome,
  totalExpenses,
  balance,
  pendingBillsCount,
  pendingBillsAmount = 0,
  plannedIncome = 0,
  scope = 'personal',
  totalWithdrawals = 0,
}: FinanceSummaryCardsProps) {
  const isPositiveBalance = balance >= 0;
  const isBusiness = scope === 'business';
  const displayIncome = isBusiness ? totalIncome : totalIncome > 0 ? totalIncome : plannedIncome;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {/* Saldo Disponível / Saldo PJ */}
      <Card className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isBusiness ? 'Saldo do Mês (PJ)' : 'Saldo Disponível'}
          </span>
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              isPositiveBalance
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                : 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
            }`}
          >
            <Wallet className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2">
          <p
            className={`text-xl font-bold tracking-tight sm:text-2xl ${
              isPositiveBalance
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCentsToBRL(balance)}
          </p>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            {isBusiness ? 'Entradas PJ - Saídas PJ' : 'Renda - Despesas - A Vencer'}
          </span>
        </div>
      </Card>

      {/* Receitas / Entradas PJ */}
      <Card className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isBusiness ? 'Entradas PJ (+)' : 'Receitas (+)'}
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
            <ArrowDownLeft className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2">
          <p className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100 sm:text-2xl">
            {formatCentsToBRL(displayIncome)}
          </p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
            {isBusiness
              ? 'Faturamento no mês'
              : totalIncome > 0
                ? 'Entradas realizadas'
                : plannedIncome > 0
                  ? 'Renda familiar prevista'
                  : 'Nenhuma entrada'}
          </span>
        </div>
      </Card>

      {/* Despesas / Saídas PJ */}
      <Card className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isBusiness ? 'Saídas PJ (-)' : 'Despesas (-)'}
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2">
          <p className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100 sm:text-2xl">
            {formatCentsToBRL(totalExpenses)}
          </p>
          <span className="text-[11px] text-rose-600 dark:text-rose-400">
            {isBusiness ? 'Impostos, encargos e retiradas' : 'Gastos realizados no mês'}
          </span>
        </div>
      </Card>

      {/* 4º Card: Retirado para PF (modo PJ) ou Contas Fixas a Vencer (modo PF) */}
      {isBusiness ? (
        <Card className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Retirado para PF
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
              <ArrowRightLeft className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100 sm:text-2xl">
              {formatCentsToBRL(totalWithdrawals)}
            </p>
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400">
              Pró-labore / Lucros transferidos
            </span>
          </div>
        </Card>
      ) : (
        <Card className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Contas a Vencer
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <CalendarClock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100 sm:text-2xl">
              {formatCentsToBRL(pendingBillsAmount)}
            </p>
            <span className="text-[11px] text-amber-600 dark:text-amber-400">
              {pendingBillsCount}{' '}
              {pendingBillsCount === 1 ? 'conta pendente' : 'contas pendentes no mês'}
            </span>
          </div>
        </Card>
      )}
    </div>
  );
}
