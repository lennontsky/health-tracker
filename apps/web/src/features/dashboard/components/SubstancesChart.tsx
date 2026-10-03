import { useMemo } from 'react';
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
import type { SubstanceLog } from '@health-tracker/shared';
import { format, parseISO, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useTheme } from '../../../contexts/ThemeContext';

type SubstancesChartProps = {
  substances: SubstanceLog[];
  selectedSubstance: string | 'all';
};

const COLOR_PALETTE = [
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#ef4444', // Red
  '#6366f1', // Indigo
  '#14b8a6', // Teal
];

export function SubstancesChart({ substances, selectedSubstance }: SubstancesChartProps) {
  const { data, keys, colors } = useMemo(() => {
    if (!substances || substances.length === 0) {
      return { data: [], keys: [], colors: {} };
    }

    const grouped: Record<string, Record<string, number>> = {};
    const substanceNames = new Set<string>();

    for (const log of substances) {
      const dateKey = startOfDay(parseISO(log.loggedAt)).getTime();
      if (!grouped[dateKey]) {
        grouped[dateKey] = {};
      }
      const name = log.name;
      substanceNames.add(name);

      grouped[dateKey][name] = (grouped[dateKey][name] || 0) + log.amount;
    }

    const uniqueKeys = Array.from(substanceNames).sort();
    const chartColors: Record<string, string> = {};
    uniqueKeys.forEach((key, i) => {
      if (key.toLowerCase() === 'cannabis') {
        chartColors[key] = '#22c55e'; // Green
      } else {
        chartColors[key] = COLOR_PALETTE[i % COLOR_PALETTE.length];
      }
    });

    const chartData = Object.entries(grouped)
      .map(([timestampStr, counts]) => ({
        timestamp: Number(timestampStr),
        ...counts,
      }))
      .sort((a, b) => a.timestamp - b.timestamp);

    const filteredKeys = selectedSubstance === 'all' 
      ? uniqueKeys 
      : uniqueKeys.filter(k => k === selectedSubstance);

    return { data: chartData, keys: filteredKeys, colors: chartColors };
  }, [substances, selectedSubstance]);

  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const gridColor = isDark ? '#334155' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#94a3b8';
  const tooltipBg = isDark ? '#1e293b' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';
  const tooltipTextColor = isDark ? '#f8fafc' : '#0f172a';

  if (data.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Nenhuma substância registrada no período.</p>;
  }

  function formatAxisDate(timestamp: number) {
    return format(new Date(timestamp), 'dd/MM', { locale: ptBR });
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatAxisDate}
            tick={{ fontSize: 12, fill: tickColor }}
          />
          <YAxis tick={{ fontSize: 12, fill: tickColor }} width={32} />
          <Tooltip
            labelFormatter={(value) => formatAxisDate(Number(value))}
            cursor={{ fill: isDark ? 'rgba(51, 65, 85, 0.35)' : 'rgba(241, 245, 249, 0.6)' }}
            contentStyle={{
              backgroundColor: tooltipBg,
              borderColor: tooltipBorder,
              color: tooltipTextColor,
              borderRadius: '8px',
            }}
            labelStyle={{ color: tooltipTextColor }}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: '10px', color: tickColor }} />
          {keys.map((key) => (
            <Bar key={key} dataKey={key} stackId="a" fill={colors[key]} radius={[0, 0, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
