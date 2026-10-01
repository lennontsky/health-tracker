import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SleepLog } from '@health-tracker/shared';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type SleepDurationChartProps = {
  sleep: SleepLog[];
};

const QUALITY_COLORS: Record<number, string> = {
  1: '#dc2626',
  2: '#ea580c',
  3: '#f59e0b',
  4: '#84cc16',
  5: '#22c55e',
};

function formatAxisDate(timestamp: number) {
  return format(new Date(timestamp), 'dd/MM', { locale: ptBR });
}

export function SleepDurationChart({ sleep }: SleepDurationChartProps) {
  const data = sleep.map((entry) => {
    const start = new Date(entry.startTime).getTime();
    const end = new Date(entry.endTime).getTime();
    return {
      x: start,
      hours: Math.round(((end - start) / (1000 * 60 * 60)) * 10) / 10,
      quality: entry.quality,
    };
  });

  if (data.length === 0) {
    return <p className="text-sm text-slate-500">Nenhum episódio de sono no período.</p>;
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="x"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={formatAxisDate}
            tick={{ fontSize: 12, fill: '#94a3b8' }}
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#94a3b8' }}
            width={32}
            label={{ value: 'horas', angle: -90, position: 'insideLeft', fontSize: 11 }}
          />
          <Tooltip
            formatter={(value: number, _name, item) => [
              `${value}h (qualidade ${item.payload.quality})`,
              'Sono',
            ]}
            labelFormatter={(value) => formatAxisDate(Number(value))}
          />
          <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={index} fill={QUALITY_COLORS[entry.quality] ?? '#64748b'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
