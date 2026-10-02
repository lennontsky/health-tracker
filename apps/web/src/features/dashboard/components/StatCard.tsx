import type { ReactNode } from 'react';
import { Card } from '../../../components/ui/Card';

type StatCardProps = {
  label: string;
  value: ReactNode;
  accent?: string;
};

export function StatCard({ label, value, accent = '#4f46e5' }: StatCardProps) {
  return (
    <Card className="flex flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <span className="text-2xl font-bold" style={{ color: accent }}>
        {value}
      </span>
    </Card>
  );
}
