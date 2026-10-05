import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import type { FinanceCategory } from '../types';
import { formatCentsToBRL } from '../utils/currency';
import { useTheme } from '../../../contexts/ThemeContext';

const PALETTE = [
  '#6366f1', // Indigo
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#0ea5e9', // Sky
  '#a855f7', // Purple
  '#f43f5e', // Rose
  '#3b82f6', // Blue
  '#f97316', // Orange
  '#14b8a6', // Teal
  '#8b5cf6', // Violet
];

type DonutChartProps = {
  categories: FinanceCategory[];
  budgetCaps: Record<string, number>;
};

export function BudgetDonutChart({ categories, budgetCaps }: DonutChartProps) {
  const data = categories
    .map((cat, index) => {
      const capInCents = budgetCaps[cat.id] || 0;
      return {
        id: cat.id,
        name: cat.name,
        value: capInCents / 100, // em Reais para exibição
        cents: capInCents,
        color: PALETTE[index % PALETTE.length],
      };
    })
    .filter((d) => d.value > 0);

  const totalBudgetInCents = categories.reduce(
    (sum, cat) => sum + (budgetCaps[cat.id] || 0),
    0,
  );

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-xs text-slate-400">
        Nenhum teto orçamentário configurado ainda.
      </div>
    );
  }

  return (
    <div className="relative h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={65}
            outerRadius={95}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((entry) => (
              <Cell key={entry.id} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const item = payload[0].payload;
                const pct =
                  totalBudgetInCents > 0
                    ? Math.round((item.cents / totalBudgetInCents) * 100)
                    : 0;
                return (
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-md dark:border-slate-800 dark:bg-slate-900 text-xs">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{item.name}</p>
                    <p className="font-bold text-indigo-600 dark:text-indigo-400">
                      {formatCentsToBRL(item.cents)}
                    </p>
                    <p className="text-[11px] text-slate-400">{pct}% do orçamento total</p>
                  </div>
                );
              }
              return null;
            }}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Rótulo central do Donut */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[11px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
          Total Orçado
        </span>
        <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
          {formatCentsToBRL(totalBudgetInCents)}
        </span>
      </div>
    </div>
  );
}

type BarChartProps = {
  categories: FinanceCategory[];
  budgetCaps: Record<string, number>;
  categoryExpenses: Record<string, number>;
};

export function BudgetVsActualBarChart({
  categories,
  budgetCaps,
  categoryExpenses,
}: BarChartProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const data = categories.map((cat) => {
    const planned = (budgetCaps[cat.id] || 0) / 100;
    const actual = (categoryExpenses[cat.id] || 0) / 100;
    return {
      name: cat.name,
      planned,
      actual,
      plannedCents: budgetCaps[cat.id] || 0,
      actualCents: categoryExpenses[cat.id] || 0,
    };
  });

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -15, bottom: 25 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
          <XAxis
            dataKey="name"
            tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
            angle={-25}
            textAnchor="end"
            interval={0}
          />
          <YAxis
            tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
            tickFormatter={(val) => `R$${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
          />
          <Tooltip
            content={({ active, payload, label }) => {
              if (active && payload && payload.length) {
                const item = payload[0].payload;
                return (
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-md dark:border-slate-800 dark:bg-slate-900 text-xs">
                    <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">{label}</p>
                    <div className="space-y-0.5">
                      <p className="text-indigo-600 dark:text-indigo-400">
                        Orçado (Teto): <strong>{formatCentsToBRL(item.plannedCents)}</strong>
                      </p>
                      <p className="text-rose-600 dark:text-rose-400">
                        Realizado: <strong>{formatCentsToBRL(item.actualCents)}</strong>
                      </p>
                    </div>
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
            dataKey="planned"
            name="Orçado (Teto)"
            fill="#6366f1"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
          <Bar
            dataKey="actual"
            name="Gasto Real"
            fill="#f43f5e"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
