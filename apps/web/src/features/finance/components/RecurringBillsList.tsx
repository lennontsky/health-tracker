import { useState } from 'react';
import { CheckCircle2, Clock, MinusCircle } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import type { FinanceRecurringBill, PaymentMethod } from '../types';
import { formatCentsToBRL, parseBRLInputToCents } from '../utils/currency';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

type RecurringBillsListProps = {
  recurringBills: FinanceRecurringBill[];
  familyMembers?: { id: string; name: string }[];
  onPayBill: (
    billId: string,
    actualAmountInCents: number,
    author: string,
    paymentMethod: PaymentMethod,
  ) => void;
};

export function RecurringBillsList({
  recurringBills,
  familyMembers = [],
  onPayBill,
}: RecurringBillsListProps) {
  const defaultAuthor = familyMembers[0]?.name || 'Eu Zinho';
  const [selectedBill, setSelectedBill] = useState<FinanceRecurringBill | null>(null);
  const [actualAmountStr, setActualAmountStr] = useState('');
  const [author, setAuthor] = useState<string>(defaultAuthor);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const { triggerEffect } = useCinematicEffects();

  function handleOpenPay(bill: FinanceRecurringBill) {
    setSelectedBill(bill);
    setActualAmountStr((bill.expectedAmount / 100).toFixed(2));
  }

  function handleConfirmPay(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBill) return;

    const amountInCents = parseBRLInputToCents(actualAmountStr);
    if (amountInCents <= 0) return;

    const origin = resolveEffectOrigin(
      e.currentTarget instanceof HTMLElement ? e.currentTarget : undefined,
    );
    onPayBill(selectedBill.id, amountInCents, author, paymentMethod);
    triggerEffect('explosion', origin);
    setSelectedBill(null);
  }

  return (
    <Card className="border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
            Contas Fixas & Vencimentos do Mês
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Geração automática mensal e registro no extrato
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {recurringBills.map((bill) => {
          const isPaid = bill.status === 'paid';
          const isSkipped = !isPaid && !!bill.skippedThisMonth;

          return (
            <div
              key={bill.id}
              className={`flex items-center justify-between rounded-lg border p-3 transition ${
                isPaid
                  ? 'border-emerald-100 bg-emerald-50/30 dark:border-emerald-950/40 dark:bg-emerald-950/10'
                  : isSkipped
                    ? 'border-slate-200 bg-slate-50/60 dark:border-slate-800/80 dark:bg-slate-900/40 opacity-75'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      isSkipped
                        ? 'text-slate-500 line-through dark:text-slate-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {bill.title}
                  </span>
                  {isPaid ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      Pago
                    </span>
                  ) : isSkipped ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300">
                      <MinusCircle className="h-3 w-3" />
                      Nada para esse mês
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300">
                      <Clock className="h-3 w-3" />
                      Pendente
                    </span>
                  )}
                </div>

                <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Vence dia {bill.dueDay.toString().padStart(2, '0')}</span>
                  <span>&bull;</span>
                  <span>
                    {isPaid && bill.paidAmount
                      ? `Valor pago: ${formatCentsToBRL(bill.paidAmount)}`
                      : isSkipped
                        ? 'Previsto: R$ 0,00'
                        : `Previsto: ${formatCentsToBRL(bill.expectedAmount)}`}
                  </span>
                </div>
              </div>

              <div>
                {!isPaid && !isSkipped && (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => handleOpenPay(bill)}
                    className="h-8 px-3 text-xs"
                  >
                    Marcar como Pago
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Quitação de Conta Fixa */}
      {selectedBill && (
        <Modal
          open={!!selectedBill}
          onClose={() => setSelectedBill(null)}
          title={`Confirmar Pagamento: ${selectedBill.title}`}
        >
          <form onSubmit={handleConfirmPay} className="space-y-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ao confirmar, a conta será marcada como paga e o gasto entrará no extrato do mês.
            </p>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Valor Real Efetivo (R$)*
              </label>
              <input
                type="text"
                required
                value={actualAmountStr}
                onChange={(e) => setActualAmountStr(e.target.value)}
                placeholder="0,00"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base font-bold text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                autoFocus
              />
              <span className="text-[11px] text-slate-400">
                Previsto original: {formatCentsToBRL(selectedBill.expectedAmount)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Quem pagou?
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
                  <option value="debit_card">Cartão de Débito</option>
                  <option value="credit_card">Cartão de Crédito</option>
                  <option value="cash">Dinheiro</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setSelectedBill(null)}>
                Cancelar
              </Button>
              <Button type="submit">Confirmar Pagamento</Button>
            </div>
          </form>
        </Modal>
      )}
    </Card>
  );
}
