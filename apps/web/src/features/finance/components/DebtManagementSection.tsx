import { useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { useTheme } from '../../../contexts/ThemeContext';
import type { FinanceCategory, FinanceDebt, FinanceDebtType, PaymentMethod } from '../types';
import { formatCentsToBRL, parseBRLInputToCents } from '../utils/currency';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

type AmortizationScheduleItem = {
  monthYear: string;
  label: string;
  installmentsTotal: number;
  remainingBalance: number;
  activeDebtsCount: number;
};

type DebtManagementSectionProps = {
  debts: FinanceDebt[];
  categories: FinanceCategory[];
  selectedMonthYear: string;
  amortizationSchedule: AmortizationScheduleItem[];
  familyMembers?: Array<{ id: string; displayName: string }>;
  onAddDebt: (data: {
    title: string;
    creditor: string;
    categoryId: string;
    type?: FinanceDebtType;
    installmentAmount?: number;
    totalInstallments?: number;
    paidInstallments?: number;
    totalAmount?: number | null;
    paidAmount?: number;
    startMonthYear: string;
    dueDay: number;
    notes?: string;
  }) => void;
  onDeleteDebt: (debtId: string) => void;
  onPayInstallment: (
    debtId: string,
    actualAmountInCents?: number,
    author?: string,
    paymentMethod?: PaymentMethod,
    paidAt?: string,
  ) => void;
  onUpdateDebtPaymentDate?: (
    debtId: string,
    transactionId: string,
    paidAt: string,
  ) => void;
};

function formatIsoToBRDate(iso?: string): string {
  if (!iso) return '';
  const datePart = iso.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) return datePart;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function DebtManagementSection({
  debts,
  categories,
  selectedMonthYear,
  amortizationSchedule,
  familyMembers = [],
  onAddDebt,
  onDeleteDebt,
  onPayInstallment,
  onUpdateDebtPaymentDate,
}: DebtManagementSectionProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { triggerEffect } = useCinematicEffects();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [debtType, setDebtType] = useState<FinanceDebtType>('installments');
  const [title, setTitle] = useState('');
  const [creditor, setCreditor] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat-moradia');
  const [installmentAmountInput, setInstallmentAmountInput] = useState('');
  const [totalInstallmentsInput, setTotalInstallmentsInput] = useState('12');
  const [paidInstallmentsInput, setPaidInstallmentsInput] = useState('0');
  const [totalAmountInput, setTotalAmountInput] = useState('');
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [startMonthYearInput, setStartMonthYearInput] = useState(selectedMonthYear);
  const [dueDayInput, setDueDayInput] = useState('10');

  // Modal de quitação de parcela do mês
  const [payingDebt, setPayingDebt] = useState<FinanceDebt | null>(null);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [payAuthor, setPayAuthor] = useState(familyMembers[0]?.displayName || '');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('pix');
  const [payDateInput, setPayDateInput] = useState(() => getTodayDateString());

  // Modal de edição de data de pagamento de parcela quitada (Issue #238)
  const [editingPayment, setEditingPayment] = useState<{
    debtId: string;
    debtTitle: string;
    transactionId: string;
    description: string;
    amount: number;
    currentDate: string;
  } | null>(null);
  const [editPaymentDateInput, setEditPaymentDateInput] = useState('');
  const todayStr = getTodayDateString();

  // KPIs consolidados de endividamento
  const totalContracted = debts.reduce((sum, d) => sum + (d.totalAmount || 0), 0);
  const totalAmortized = debts.reduce((sum, d) => sum + (d.amortizedAmount || 0), 0);
  const totalRemainingBalance = debts.reduce((sum, d) => sum + (d.remainingBalance || 0), 0);
  const overallProgressPct =
    totalContracted > 0 ? Math.min(100, Math.round((totalAmortized / totalContracted) * 100)) : 0;

  const projectedInMonth = debts.filter((d) => d.isProjectedInMonth);
  const monthCommittedCents = projectedInMonth.reduce((sum, d) => sum + d.installmentAmount, 0);
  const monthPendingCount = projectedInMonth.filter((d) => d.statusInMonth === 'pending').length;

  const chartData = amortizationSchedule.map((item) => ({
    ...item,
    installmentsReais: item.installmentsTotal / 100,
    remainingReais: item.remainingBalance / 100,
  }));

  function handleOpenAddModal() {
    setDebtType('installments');
    setTitle('');
    setCreditor('');
    setCategoryId(categories[0]?.id || 'cat-moradia');
    setInstallmentAmountInput('');
    setTotalInstallmentsInput('12');
    setPaidInstallmentsInput('0');
    setTotalAmountInput('');
    setPaidAmountInput('');
    setStartMonthYearInput(selectedMonthYear);
    setDueDayInput('10');
    setIsAddModalOpen(true);
  }

  function handleCreateDebt(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !creditor.trim()) return;

    const dueDay = Math.min(31, Math.max(1, parseInt(dueDayInput, 10) || 10));

    if (debtType === 'free') {
      const totalAmount = parseBRLInputToCents(totalAmountInput);
      const paidAmount = parseBRLInputToCents(paidAmountInput) || 0;
      if (totalAmount <= 0) return;

      onAddDebt({
        title: title.trim(),
        creditor: creditor.trim(),
        categoryId: categoryId || categories[0]?.id || 'cat-moradia',
        type: 'free',
        totalAmount,
        paidAmount,
        installmentAmount: 0,
        totalInstallments: 1,
        paidInstallments: 0,
        startMonthYear: startMonthYearInput || selectedMonthYear,
        dueDay,
      });
    } else {
      const installmentAmount = parseBRLInputToCents(installmentAmountInput);
      const totalInstallments = Math.max(1, parseInt(totalInstallmentsInput, 10) || 1);
      const paidInstallments = Math.min(
        totalInstallments,
        Math.max(0, parseInt(paidInstallmentsInput, 10) || 0),
      );

      if (installmentAmount <= 0) return;

      onAddDebt({
        title: title.trim(),
        creditor: creditor.trim(),
        categoryId: categoryId || categories[0]?.id || 'cat-moradia',
        type: 'installments',
        installmentAmount,
        totalInstallments,
        paidInstallments,
        startMonthYear: startMonthYearInput || selectedMonthYear,
        dueDay,
      });
    }

    setIsAddModalOpen(false);
  }

  function handleOpenPayModal(debt: FinanceDebt) {
    setPayingDebt(debt);
    if (debt.type === 'free') {
      const rem = debt.remainingBalance ?? 0;
      setPayAmountInput(rem > 0 ? (rem / 100).toFixed(2) : '0,00');
    } else {
      setPayAmountInput((debt.installmentAmount / 100).toFixed(2));
    }
    setPayAuthor(familyMembers[0]?.displayName || '');
    setPayMethod('pix');
    setPayDateInput(getTodayDateString());
  }

  function handleConfirmPay(e: React.FormEvent) {
    e.preventDefault();
    if (!payingDebt) return;
    if (!payDateInput || payDateInput > todayStr) return;
    const origin = resolveEffectOrigin(
      e.currentTarget instanceof HTMLElement ? e.currentTarget : undefined,
    );
    const actualAmount = parseBRLInputToCents(payAmountInput) || payingDebt.installmentAmount;
    onPayInstallment(payingDebt.id, actualAmount, payAuthor, payMethod, payDateInput);
    triggerEffect('explosion', origin);
    setPayingDebt(null);
  }

  function handleOpenEditPaymentDate(params: {
    debtId: string;
    debtTitle: string;
    transactionId: string;
    description: string;
    amount: number;
    paidAt: string;
  }) {
    const initialDate = params.paidAt ? params.paidAt.slice(0, 10) : todayStr;
    setEditingPayment({
      debtId: params.debtId,
      debtTitle: params.debtTitle,
      transactionId: params.transactionId,
      description: params.description,
      amount: params.amount,
      currentDate: initialDate,
    });
    setEditPaymentDateInput(initialDate);
  }

  function handleConfirmEditPaymentDate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPayment || !onUpdateDebtPaymentDate) return;
    if (!editPaymentDateInput || editPaymentDateInput > todayStr) return;
    onUpdateDebtPaymentDate(
      editingPayment.debtId,
      editingPayment.transactionId,
      editPaymentDateInput,
    );
    setEditingPayment(null);
  }

  return (
    <div className="space-y-6" data-testid="debt-management-section">
      {/* Cabeçalho da Seção */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Controle de Dívidas, Empréstimos e Parcelamentos Longos
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Acompanhe o saldo devedor, progresso de quitação e projeção automática de parcelas nos meses futuros
          </p>
        </div>

        <Button
          type="button"
          onClick={handleOpenAddModal}
          className="h-9 px-3.5 text-xs font-semibold"
          data-testid="open-add-debt-modal-btn"
        >
          <Plus className="h-4 w-4" />
          <span>+ Nova Dívida / Parcelamento</span>
        </Button>
      </div>

      {/* KPIs de Endividamento e Amortização */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="flex flex-col justify-between border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900/40 dark:bg-rose-950/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-900 dark:text-rose-200">
              Saldo Devedor Restante
            </span>
            <TrendingDown className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2">
            <p
              className="text-xl font-bold tracking-tight text-rose-950 dark:text-rose-100 sm:text-2xl"
              data-testid="debt-total-remaining"
            >
              {formatCentsToBRL(totalRemainingBalance)}
            </p>
            <span className="text-[11px] text-rose-700 dark:text-rose-300">
              Total contratado: {formatCentsToBRL(totalContracted)}
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-900 dark:text-emerald-200">
              Total Amortizado
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2">
            <p
              className="text-xl font-bold tracking-tight text-emerald-950 dark:text-emerald-100 sm:text-2xl"
              data-testid="debt-total-amortized"
            >
              {formatCentsToBRL(totalAmortized)}
            </p>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
              {overallProgressPct}% do passivo total quitado
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Parcelas no Mês ({selectedMonthYear})
            </span>
            <Wallet className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2">
            <p
              className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl"
              data-testid="debt-month-committed"
            >
              {formatCentsToBRL(monthCommittedCents)}
            </p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {projectedInMonth.length} parcela(s) ativa(s) • {monthPendingCount} pendente(s)
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Contratos Cadastrados
            </span>
            <Landmark className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2">
            <p className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
              {debts.length}
            </p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {debts.filter((d) => (d.remainingInstallments || 0) > 0).length} em andamento
            </span>
          </div>
        </Card>
      </div>

      {/* Gráfico de Amortização e Projeção de 12 Meses */}
      {debts.length > 0 && (
        <Card className="border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Curva de Amortização & Projeção de Parcelas (Próximos 12 Meses)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evolução da queda do saldo devedor e comprometimento mensal com parcelas
            </p>
          </div>

          <div className="h-64 w-full" data-testid="debt-amortization-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                />
                <YAxis
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  tickFormatter={(val) =>
                    `R$${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`
                  }
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload as AmortizationScheduleItem;
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs shadow-md dark:border-slate-800 dark:bg-slate-900">
                          <p className="mb-1 font-semibold text-slate-900 dark:text-slate-100">
                            {item.label} ({item.monthYear})
                          </p>
                          <p className="text-indigo-600 dark:text-indigo-400">
                            Parcelas no mês: <strong>{formatCentsToBRL(item.installmentsTotal)}</strong>
                          </p>
                          <p className="text-rose-600 dark:text-rose-400">
                            Saldo devedor após mês:{' '}
                            <strong>{formatCentsToBRL(item.remainingBalance)}</strong>
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  wrapperStyle={{ paddingBottom: 10, fontSize: 11 }}
                />
                <Bar
                  dataKey="installmentsReais"
                  name="Parcelas no Mês"
                  fill="#6366f1"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="remainingReais"
                  name="Saldo Devedor Restante"
                  fill="#f43f5e"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Lista de Contratos / Dívidas / Parcelamentos */}
      {debts.length === 0 ? (
        <Card className="border-dashed border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <CreditCard className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            Nenhuma dívida, empréstimo ou parcelamento cadastrado
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Cadastre financiamentos, empréstimos ou compras parceladas longas para acompanhar a amortização e projetar automaticamente o impacto nos próximos meses.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {debts.map((debt) => {
            const cat = categories.find((c) => c.id === debt.categoryId);
            const isFree = debt.type === 'free';
            const isPaidOff = isFree
              ? (debt.remainingBalance ?? 0) <= 0
              : debt.paidInstallments >= debt.totalInstallments;

            return (
              <Card
                key={debt.id}
                className="flex flex-col justify-between border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                data-testid={`debt-card-${debt.id}`}
              >
                <div>
                  {/* Topo do Card */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {debt.title}
                        </h4>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <Landmark className="h-2.5 w-2.5" />
                          {debt.creditor}
                        </span>
                        {cat && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            {cat.name}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Início: {debt.startMonthYear} • Vence dia {debt.dueDay}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                          {isFree ? 'Saldo Devedor' : 'Parcela Mensal'}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {formatCentsToBRL(
                            isFree ? (debt.remainingBalance || 0) : debt.installmentAmount,
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteDebt(debt.id)}
                        className="rounded p-1 text-slate-300 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"
                        title="Remover dívida"
                        aria-label={`Remover ${debt.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Barra de Progresso de Quitação */}
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {isFree ? (
                          `Progresso: ${formatCentsToBRL(debt.amortizedAmount || 0)} de ${formatCentsToBRL(
                            debt.totalAmount || 0,
                          )} pagos (${debt.progressPercentage}%)`
                        ) : (
                          `Progresso: ${debt.paidInstallments}/${debt.totalInstallments} parcelas pagas (${debt.progressPercentage}%)`
                        )}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isFree ? (
                          `Resta ${formatCentsToBRL(debt.remainingBalance || 0)}`
                        ) : (
                          `Restam ${debt.remainingInstallments}x`
                        )}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isPaidOff ? 'bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
                        }`}
                        style={{ width: `${Math.min(100, debt.progressPercentage || 0)}%` }}
                      />
                    </div>
                  </div>

                  {/* Resumo Financeiro do Contrato */}
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-[11px] dark:bg-slate-800/50">
                    <div>
                      <span className="block text-slate-400">Total</span>
                      <strong className="text-slate-800 dark:text-slate-200">
                        {formatCentsToBRL(debt.totalAmount || 0)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-slate-400">Amortizado</span>
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {formatCentsToBRL(debt.amortizedAmount || 0)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-slate-400">Saldo Devedor</span>
                      <strong className="text-rose-600 dark:text-rose-400">
                        {formatCentsToBRL(debt.remainingBalance || 0)}
                      </strong>
                    </div>
                  </div>

                  {/* Histórico de Parcelas / Amortizações Quitadas */}
                  {debt.payments && debt.payments.length > 0 && (
                    <div
                      className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800"
                      data-testid={`debt-payments-history-${debt.id}`}
                    >
                      <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Histórico de Pagamentos ({debt.payments.length})
                      </span>
                      <div className="max-h-32 space-y-1 overflow-y-auto pr-1">
                        {debt.payments.map((payment) => (
                          <div
                            key={payment.transactionId}
                            className="flex items-center justify-between gap-2 rounded-md bg-slate-50/80 px-2 py-1 text-[11px] dark:bg-slate-800/40"
                            data-testid={`debt-payment-item-${payment.transactionId}`}
                          >
                            <div className="min-w-0 flex-1">
                              <span className="block truncate font-medium text-slate-700 dark:text-slate-200">
                                {payment.description}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                Pago em {formatIsoToBRDate(payment.paidAt)} •{' '}
                                {formatCentsToBRL(payment.amount)}
                              </span>
                            </div>
                            {onUpdateDebtPaymentDate && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenEditPaymentDate({
                                    debtId: debt.id,
                                    debtTitle: debt.title,
                                    transactionId: payment.transactionId,
                                    description: payment.description,
                                    amount: payment.amount,
                                    paidAt: payment.paidAt,
                                  })
                                }
                                className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                                data-testid={`edit-payment-date-btn-${payment.transactionId}`}
                              >
                                <Pencil className="h-2.5 w-2.5" />
                                <span>Editar data</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Status no Mês Selecionado & Ação de Quitação / Amortização */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {isFree ? (
                    <>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {debt.statusInMonth === 'paid' && debt.paidAmountInMonth ? (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              Amortizado no mês: {formatCentsToBRL(debt.paidAmountInMonth)}
                              {debt.paidAtInMonth
                                ? ` (${formatIsoToBRDate(debt.paidAtInMonth)})`
                                : ''}
                            </span>
                            {debt.paidTransactionIdInMonth && onUpdateDebtPaymentDate && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenEditPaymentDate({
                                    debtId: debt.id,
                                    debtTitle: debt.title,
                                    transactionId: debt.paidTransactionIdInMonth!,
                                    description: `${debt.title} - Amortização avulsa (${debt.creditor})`,
                                    amount: debt.paidAmountInMonth || 0,
                                    paidAt: debt.paidAtInMonth || `${selectedMonthYear}-10`,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                                data-testid={`edit-debt-payment-date-btn-${debt.id}`}
                              >
                                <Pencil className="h-3 w-3" />
                                <span>Editar data</span>
                              </button>
                            )}
                          </>
                        ) : isPaidOff ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            Dívida 100% quitada 🎉
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            <Wallet className="h-3 w-3" />
                            Amortização livre
                          </span>
                        )}
                      </div>

                      {!isPaidOff && (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => handleOpenPayModal(debt)}
                          className="h-7 px-2.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400"
                          data-testid={`pay-debt-btn-${debt.id}`}
                        >
                          {debt.statusInMonth === 'paid' ? 'Abater Mais' : 'Abater Valor'}
                        </Button>
                      )}
                    </>
                  ) : debt.isProjectedInMonth && debt.currentInstallmentInMonth ? (
                    <>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {debt.statusInMonth === 'paid' ? (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              Parcela {debt.currentInstallmentInMonth}/{debt.totalInstallments}{' '}
                              Paga
                              {debt.paidAtInMonth
                                ? ` em ${formatIsoToBRDate(debt.paidAtInMonth)}`
                                : ''}
                            </span>
                            {debt.paidTransactionIdInMonth && onUpdateDebtPaymentDate && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenEditPaymentDate({
                                    debtId: debt.id,
                                    debtTitle: debt.title,
                                    transactionId: debt.paidTransactionIdInMonth!,
                                    description: `${debt.title} - Parcela ${debt.currentInstallmentInMonth}/${debt.totalInstallments} (${debt.creditor})`,
                                    amount: debt.paidAmountInMonth || debt.installmentAmount,
                                    paidAt: debt.paidAtInMonth || `${selectedMonthYear}-10`,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                                data-testid={`edit-debt-payment-date-btn-${debt.id}`}
                              >
                                <Pencil className="h-3 w-3" />
                                <span>Editar data</span>
                              </button>
                            )}
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                            <Clock className="h-3 w-3" />
                            Parcela {debt.currentInstallmentInMonth}/{debt.totalInstallments}{' '}
                            Pendente no mês
                          </span>
                        )}
                      </div>

                      {debt.statusInMonth === 'pending' && (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => handleOpenPayModal(debt)}
                          className="h-7 px-2.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400"
                          data-testid={`pay-debt-btn-${debt.id}`}
                        >
                          Quitar Parcela
                        </Button>
                      )}
                    </>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      {isPaidOff
                        ? 'Contrato 100% quitado'
                        : `Fora da vigência em ${selectedMonthYear}`}
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal de Cadastro de Nova Dívida / Parcelamento */}
      {isAddModalOpen && (
        <Modal
          open={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          title="Cadastrar Dívida, Empréstimo ou Parcelamento"
        >
          <form onSubmit={handleCreateDebt} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Descrição da Dívida / Compra Parcelada*
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Financiamento Carro, Empréstimo Reforma, Notebook 12x"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                autoFocus
                data-testid="debt-title-input"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tipo de Dívida / Empréstimo*
                </label>
                <select
                  value={debtType}
                  onChange={(e) => setDebtType(e.target.value as FinanceDebtType)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  data-testid="debt-type-select"
                >
                  <option value="installments">Com Parcelas</option>
                  <option value="free">Livre (Vaquinha / Saldo)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Instituição / Credor*
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Nubank, Chico, Irmão"
                  value={creditor}
                  onChange={(e) => setCreditor(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  data-testid="debt-creditor-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Categoria Associada*
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  data-testid="debt-category-select"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {debtType === 'free' ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Valor Total da Dívida (R$)*
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="0,00"
                    value={totalAmountInput}
                    onChange={(e) => setTotalAmountInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                    data-testid="debt-total-amount-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Valor Já Pago Anteriormente (R$)
                  </label>
                  <input
                    type="text"
                    placeholder="0,00"
                    value={paidAmountInput}
                    onChange={(e) => setPaidAmountInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                    data-testid="debt-paid-amount-input"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Valor Parcela (R$)*
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="0,00"
                    value={installmentAmountInput}
                    onChange={(e) => setInstallmentAmountInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                    data-testid="debt-amount-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Total de Parcelas*
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="600"
                    required
                    value={totalInstallmentsInput}
                    onChange={(e) => setTotalInstallmentsInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                    data-testid="debt-total-installments-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Parcelas Já Pagas
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="600"
                    value={paidInstallmentsInput}
                    onChange={(e) => setPaidInstallmentsInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                    data-testid="debt-paid-installments-input"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Mês/Ano da 1ª Parcela (YYYY-MM)*
                </label>
                <input
                  type="month"
                  required
                  value={startMonthYearInput}
                  onChange={(e) => setStartMonthYearInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  data-testid="debt-start-month-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Dia do Vencimento (1 a 31)*
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  required
                  value={dueDayInput}
                  onChange={(e) => setDueDayInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  data-testid="debt-due-day-input"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setIsAddModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" data-testid="submit-debt-btn">
                Salvar Dívida
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal de Quitação de Parcela no Mês */}
      {payingDebt && (
        <Modal
          open={!!payingDebt}
          onClose={() => setPayingDebt(null)}
          title={
            payingDebt.type === 'free'
              ? `Abater Valor da Dívida - ${payingDebt.title}`
              : `Quitar Parcela ${payingDebt.currentInstallmentInMonth}/${payingDebt.totalInstallments} - ${payingDebt.title}`
          }
        >
          <form onSubmit={handleConfirmPay} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {payingDebt.type === 'free'
                  ? 'Valor a Abater (R$)*'
                  : 'Valor Pago na Parcela (R$)'}
              </label>
              <input
                type="text"
                required
                value={payAmountInput}
                onChange={(e) => setPayAmountInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Quem pagou?
                </label>
                <select
                  value={payAuthor}
                  onChange={(e) => setPayAuthor(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  data-testid="pay-debt-author-select"
                >
                  {familyMembers.length > 0 ? (
                    familyMembers.map((member) => (
                      <option key={member.id} value={member.displayName}>
                        👤 {member.displayName}
                      </option>
                    ))
                  ) : (
                    <option value="">Selecione um membro</option>
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Meio de Pagamento
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="pix">PIX</option>
                  <option value="debit">Débito / Conta</option>
                  <option value="credit">Cartão de Crédito</option>
                  <option value="cash">Dinheiro</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                <CalendarDays className="h-3.5 w-3.5 text-indigo-500" />
                <span>Data do Pagamento*</span>
              </label>
              <input
                type="date"
                required
                max={todayStr}
                value={payDateInput}
                onChange={(e) => setPayDateInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                data-testid="pay-debt-date-input"
              />
              <span className="mt-1 block text-[11px] text-slate-400">
                A despesa será registrada no extrato financeiro com esta data.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setPayingDebt(null)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={!payDateInput || payDateInput > todayStr}
                data-testid="confirm-pay-debt-btn"
              >
                Confirmar Pagamento
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal de Edição de Data de Pagamento de Parcela Quitada (Issue #238) */}
      {editingPayment && (
        <Modal
          open={!!editingPayment}
          onClose={() => setEditingPayment(null)}
          title="Editar Data do Pagamento"
        >
          <form onSubmit={handleConfirmEditPaymentDate} className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {editingPayment.description}
              </p>
              <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                Valor quitado: <strong>{formatCentsToBRL(editingPayment.amount)}</strong>
              </p>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                <CalendarDays className="h-3.5 w-3.5 text-indigo-500" />
                <span>Nova Data do Pagamento*</span>
              </label>
              <input
                type="date"
                required
                max={todayStr}
                value={editPaymentDateInput}
                onChange={(e) => setEditPaymentDateInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                data-testid="edit-debt-payment-date-input"
              />
              <span className="mt-1 block text-[11px] text-slate-400">
                A despesa vinculada no extrato financeiro será atualizada automaticamente para esta data.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditingPayment(null)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={!editPaymentDateInput || editPaymentDateInput > todayStr}
                data-testid="confirm-edit-debt-payment-date-btn"
              >
                Salvar Nova Data
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
