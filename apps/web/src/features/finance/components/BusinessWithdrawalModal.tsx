import { useEffect, useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import type { FinanceCategory, PaymentMethod } from '../types';
import { parseBRLInputToCents } from '../utils/currency';
import { INITIAL_BUSINESS_CATEGORIES, INITIAL_CATEGORIES } from '../mockData';

type BusinessWithdrawalModalProps = {
  open: boolean;
  onClose: () => void;
  businessExpenseCategories: FinanceCategory[];
  personalIncomeCategories: FinanceCategory[];
  onSave: (data: {
    amount: number;
    description: string;
    paymentMethod: PaymentMethod;
    transactionDate?: string;
    businessCategoryId?: string;
    personalCategoryId?: string;
  }) => void;
};

export function BusinessWithdrawalModal({
  open,
  onClose,
  businessExpenseCategories,
  personalIncomeCategories,
  onSave,
}: BusinessWithdrawalModalProps) {
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('Retirada / Pró-labore');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [transactionDate, setTransactionDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  const bizCats =
    businessExpenseCategories.length > 0
      ? businessExpenseCategories
      : INITIAL_BUSINESS_CATEGORIES.filter((c) => c.type === 'expense');

  const pfCats =
    personalIncomeCategories.length > 0
      ? personalIncomeCategories
      : INITIAL_CATEGORIES.filter((c) => c.type === 'income');

  const [businessCategoryId, setBusinessCategoryId] = useState<string>(() => {
    const withdrawalCat = bizCats.find((c) => c.name.toLowerCase().includes('retirada'));
    return withdrawalCat?.id || bizCats[0]?.id || 'cat-pj-retirada';
  });

  const [personalCategoryId, setPersonalCategoryId] = useState<string>(() => {
    const salaryCat = pfCats.find((c) => c.name.toLowerCase().includes('salário'));
    return salaryCat?.id || pfCats[0]?.id || 'cat-salario';
  });

  useEffect(() => {
    if (bizCats.length > 0 && !bizCats.some((c) => c.id === businessCategoryId)) {
      const withdrawalCat = bizCats.find((c) => c.name.toLowerCase().includes('retirada'));
      setBusinessCategoryId(withdrawalCat?.id || bizCats[0].id);
    }
  }, [bizCats, businessCategoryId]);

  useEffect(() => {
    if (pfCats.length > 0 && !pfCats.some((c) => c.id === personalCategoryId)) {
      const salaryCat = pfCats.find((c) => c.name.toLowerCase().includes('salário'));
      setPersonalCategoryId(salaryCat?.id || pfCats[0].id);
    }
  }, [pfCats, personalCategoryId]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountInCents = parseBRLInputToCents(amountStr);
    if (amountInCents <= 0) return;

    const isoDate = transactionDate
      ? new Date(`${transactionDate}T12:00:00.000Z`).toISOString()
      : undefined;

    onSave({
      amount: amountInCents,
      description: description.trim() || 'Retirada / Pró-labore',
      paymentMethod,
      transactionDate: isoDate,
      businessCategoryId,
      personalCategoryId,
    });

    setAmountStr('');
    setDescription('Retirada / Pró-labore');
    setTransactionDate(new Date().toISOString().split('T')[0]);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Retirar da Empresa (PJ) para Pessoal (PF)">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-3 text-xs text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200">
          <ArrowRightLeft className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <p>
            Esta ação registra atomicamente uma <strong>saída na PJ</strong> e uma{' '}
            <strong>receita na PF</strong> vinculadas entre si. Excluir ou editar uma atualizará a
            outra automaticamente.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Valor da Retirada (R$)*
            </label>
            <input
              type="text"
              required
              placeholder="0,00"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              data-testid="withdrawal-amount-input"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base font-bold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              autoFocus
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Descrição
            </label>
            <input
              type="text"
              placeholder="Ex: Pró-labore, Distribuição de Lucros"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              data-testid="withdrawal-description-input"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Data da Transferência
            </label>
            <input
              type="date"
              required
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Forma de Transferência
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="pix">Pix</option>
              <option value="debit_card">Transferência / TED</option>
              <option value="cash">Dinheiro</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Categoria de Saída (PJ)
            </label>
            <select
              value={businessCategoryId}
              onChange={(e) => setBusinessCategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {bizCats.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Categoria de Entrada (PF)
            </label>
            <select
              value={personalCategoryId}
              onChange={(e) => setPersonalCategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {pfCats.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" data-testid="submit-withdrawal-btn">
            Confirmar Retirada PJ → PF
          </Button>
        </div>
      </form>
    </Modal>
  );
}
