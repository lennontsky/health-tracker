import { useState } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import type { FinanceCategory, PaymentMethod, TransactionType } from '../types';
import { parseBRLInputToCents } from '../utils/currency';

type QuickTransactionModalProps = {
  open: boolean;
  onClose: () => void;
  categories: FinanceCategory[];
  familyMembers?: { id: string; name: string }[];
  familyDependents?: { id: string; name: string; type: 'child' | 'pet' }[];
  onSave: (data: {
    type: TransactionType;
    amount: number;
    description: string;
    categoryId: string;
    author: string;
    paymentMethod: PaymentMethod;
    subjectName?: string;
    subjectId?: string;
  }) => void;
};

export function QuickTransactionModal({
  open,
  onClose,
  categories,
  familyMembers = [],
  familyDependents = [],
  onSave,
}: QuickTransactionModalProps) {
  const defaultAuthor = familyMembers[0]?.name || 'Eu Zinho';
  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<string>(categories[0]?.id || 'cat-alimentacao');
  const [author, setAuthor] = useState<string>(defaultAuthor);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [selectedSubjectKey, setSelectedSubjectKey] = useState<string>('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountInCents = parseBRLInputToCents(amountStr);
    if (amountInCents <= 0) return;

    let resolvedSubjectId: string | undefined;
    let resolvedSubjectName: string | undefined;

    if (selectedSubjectKey.startsWith('dep:')) {
      const depId = selectedSubjectKey.replace('dep:', '');
      const dep = familyDependents.find((d) => d.id === depId);
      if (dep) {
        resolvedSubjectId = dep.id;
        resolvedSubjectName = dep.type === 'pet' ? `🐾 ${dep.name}` : `👶 ${dep.name}`;
      }
    } else if (selectedSubjectKey.startsWith('member:')) {
      const memberId = selectedSubjectKey.replace('member:', '');
      const member = familyMembers.find((m) => m.id === memberId);
      if (member) {
        resolvedSubjectId = member.id;
        resolvedSubjectName = `👤 ${member.name}`;
      }
    }

    onSave({
      type,
      amount: amountInCents,
      description: description.trim() || (type === 'expense' ? 'Gasto' : 'Receita'),
      categoryId,
      author,
      paymentMethod,
      subjectId: resolvedSubjectId,
      subjectName: resolvedSubjectName,
    });

    // Reset form
    setAmountStr('');
    setDescription('');
    setSelectedSubjectKey('');
    onClose();
  }

  const isExpense = type === 'expense';

  return (
    <Modal open={open} onClose={onClose} title={isExpense ? 'Lançar Despesa' : 'Lançar Receita'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Toggle Tipo */}
        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/60">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition ${
              isExpense
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            - Despesa (Gasto)
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition ${
              !isExpense
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            + Receita (Entrada)
          </button>
        </div>

        {/* Valor e Descrição */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Valor (R$)*
            </label>
            <input
              type="text"
              required
              placeholder="0,00"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base font-bold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              autoFocus
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Descrição
            </label>
            <input
              type="text"
              placeholder={isExpense ? 'Ex: Padaria, Farmácia' : 'Ex: Salário, Freelance'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Categoria */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Categoria
          </label>
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
            {categories.map((cat) => {
              const selected = categoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    selected
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quem realizou & Forma de Pagamento */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Quem realizou?
            </label>
            <select
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            >
              {familyMembers.length > 0 ? (
                familyMembers.map((member) => (
                  <option key={member.id} value={member.name}>
                    👤 {member.name}
                  </option>
                ))
              ) : (
                <option value={author}>👤 {author}</option>
              )}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Forma de Pagamento
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="pix">Pix</option>
              <option value="credit_card">Cartão de Crédito</option>
              <option value="debit_card">Cartão de Débito</option>
              <option value="meal_voucher">Vale Refeição / VA</option>
              <option value="cash">Dinheiro</option>
            </select>
          </div>
        </div>

        {/* Vínculo a Dependente / Pet (ADR-001) */}
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Vínculo Específico (Opcional)
          </label>
          <select
            value={selectedSubjectKey}
            onChange={(e) => setSelectedSubjectKey(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="">🏠 Despesa Geral da Família</option>
            {familyDependents.length > 0 && (
              <optgroup label="Dependentes (Filhos e Pets)">
                {familyDependents.map((dep) => (
                  <option key={dep.id} value={`dep:${dep.id}`}>
                    {dep.type === 'pet' ? `🐾 ${dep.name} (Pet)` : `👶 ${dep.name} (Filho)`}
                  </option>
                ))}
              </optgroup>
            )}
            {familyMembers.length > 0 && (
              <optgroup label="Gastos Pessoais">
                {familyMembers.map((member) => (
                  <option key={member.id} value={`member:${member.id}`}>
                    👤 {member.name} (Pessoal)
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {/* Botões de Ação */}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            className={isExpense ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'}
          >
            {isExpense ? 'Salvar Despesa' : 'Salvar Receita'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
