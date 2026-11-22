import { useState } from 'react';
import { ArrowRightLeft, Trash2 } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import type { FinanceCategory, FinanceScope, FinanceTransaction } from '../types';
import { formatCentsToBRL } from '../utils/currency';

type TransactionHistoryProps = {
  transactions: FinanceTransaction[];
  categories: FinanceCategory[];
  familyMembers?: { id: string; name: string }[];
  familyDependents?: { id: string; name: string; type: 'child' | 'pet' }[];
  scope?: FinanceScope;
  onDeleteTransaction: (id: string) => void;
};

export function TransactionHistory({
  transactions,
  categories,
  familyMembers = [],
  familyDependents = [],
  scope = 'personal',
  onDeleteTransaction,
}: TransactionHistoryProps) {
  const [filterAuthor, setFilterAuthor] = useState<string>('all');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'income'>('all');

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  // Extrai lista dinâmica de autores disponíveis combinando membros cadastrados e lançamentos existentes (apenas no escopo PF)
  const availableAuthors =
    scope === 'business'
      ? []
      : (Array.from(
          new Set([
            ...familyMembers.map((m) => m.name),
            ...transactions.map((tx) => tx.author || tx.authorName).filter(Boolean),
          ]),
        ).filter(Boolean) as string[]);

  const filtered = transactions.filter((tx) => {
    const author = tx.author || tx.authorName;
    if (filterAuthor !== 'all' && author !== filterAuthor) return false;
    if (filterType !== 'all' && tx.type !== filterType) return false;
    return true;
  });

  return (
    <Card className="border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      {/* Header com Filtros */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
            Extrato de Lançamentos
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Histórico cronológico de despesas e receitas
          </p>
        </div>

        {/* Filtros em Pílulas */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Filtro por Autor */}
          {availableAuthors.length > 0 && (
            <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium dark:border-slate-800 dark:bg-slate-800/60">
              <button
                type="button"
                onClick={() => setFilterAuthor('all')}
                className={`rounded-md px-2.5 py-1 transition ${
                  filterAuthor === 'all'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                Todos
              </button>
              {availableAuthors.map((authorName) => (
                <button
                  key={authorName}
                  type="button"
                  onClick={() => setFilterAuthor(authorName)}
                  className={`rounded-md px-2.5 py-1 transition ${
                    filterAuthor === authorName
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {authorName}
                </button>
              ))}
            </div>
          )}

          {/* Filtro por Tipo */}
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium dark:border-slate-800 dark:bg-slate-800/60">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`rounded-md px-2.5 py-1 transition ${
                filterType === 'all'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setFilterType('expense')}
              className={`rounded-md px-2.5 py-1 transition ${
                filterType === 'expense'
                  ? 'bg-white text-rose-600 shadow-sm dark:bg-slate-700 dark:text-rose-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Gastos
            </button>
            <button
              type="button"
              onClick={() => setFilterType('income')}
              className={`rounded-md px-2.5 py-1 transition ${
                filterType === 'income'
                  ? 'bg-white text-emerald-600 shadow-sm dark:bg-slate-700 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Entradas
            </button>
          </div>
        </div>
      </div>

      {/* Lista de Transações */}
      {filtered.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          Nenhum lançamento encontrado com os filtros selecionados.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-96 overflow-y-auto pr-1">
          {filtered.map((tx) => {
            const isExpense = tx.type === 'expense';
            const cat = categories.find((c) => c.id === tx.categoryId);
            const catName = cat?.name || categoryMap.get(tx.categoryId) || 'Geral';
            const dateFormatted = new Date(tx.transactionDate).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
            });

            const dep = tx.subjectId ? familyDependents.find((d) => d.id === tx.subjectId) : null;
            const member = tx.subjectId ? familyMembers.find((m) => m.id === tx.subjectId) : null;
            const subjectDisplay =
              tx.subjectName ||
              (dep ? (dep.type === 'pet' ? `🐾 ${dep.name}` : `👶 ${dep.name}`) : null) ||
              (member ? `👤 ${member.name}` : null);

            return (
              <div
                key={tx.id}
                className="group flex items-center justify-between py-2.5 transition hover:bg-slate-50/50 dark:hover:bg-slate-950/30"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {tx.description}
                    </span>
                    {tx.linkedTransactionId && (
                      <span
                        data-testid="linked-withdrawal-badge"
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                      >
                        <ArrowRightLeft className="h-2.5 w-2.5" />
                        <span>Retirada PJ ↔ PF</span>
                      </span>
                    )}
                    {isExpense && subjectDisplay && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {subjectDisplay}
                      </span>
                    )}
                  </div>

                  {isExpense ? (
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                      <span>{dateFormatted}</span>
                      <span>&bull;</span>
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        {catName}
                      </span>
                      <span>&bull;</span>
                      <span className="capitalize">{tx.paymentMethod.replace('_', ' ')}</span>
                      {(tx.author || tx.authorName) && (
                        <>
                          <span>&bull;</span>
                          <span>por {tx.author || tx.authorName}</span>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                      <span>{dateFormatted}</span>
                      {cat?.type === 'income' && catName.toLowerCase() !== tx.description.toLowerCase() && (
                        <>
                          <span>&bull;</span>
                          <span className="font-medium text-emerald-600 dark:text-emerald-400">
                            {catName}
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-bold ${
                      isExpense
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {isExpense ? '- ' : '+ '}
                    {formatCentsToBRL(tx.amount)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onDeleteTransaction(tx.id)}
                    className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-300 hover:bg-rose-50 hover:text-rose-600 transition dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    title="Excluir lançamento"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
