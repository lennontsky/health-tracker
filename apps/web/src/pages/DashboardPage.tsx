import { useMemo, useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { StatCard } from '../components/dashboard/StatCard';
import { MoodTrendChart } from '../components/dashboard/MoodTrendChart';
import { SleepDurationChart } from '../components/dashboard/SleepDurationChart';
import { SubstancesChart } from '../components/dashboard/SubstancesChart';
import { UpcomingAppointmentsCard } from '../components/dashboard/UpcomingAppointmentsCard';
import { Card } from '../components/ui/Card';
import { useDashboard } from '../hooks/useDashboard';

export function DashboardPage() {
  const [days, setDays] = useState(30);

  const range = useMemo(() => {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);
    return { startDate: startDate.toISOString(), endDate: endDate.toISOString() };
  }, [days]);

  const { data, isLoading, isError } = useDashboard(range);

  const averageMood =
    data && data.mood.length > 0
      ? (data.mood.reduce((sum, entry) => sum + entry.score, 0) / data.mood.length).toFixed(1)
      : '—';

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="Análises e Gráficos"
          description="Visão unificada de humor, medicamentos, sintomas, sono, refeições e atividades"
        />
        <DateRangePicker selectedDays={days} onChange={setDays} />
      </div>

      {isLoading && <p className="text-sm text-slate-500">Carregando dados...</p>}
      {isError && <p className="text-sm text-red-600">Erro ao carregar dados de análise.</p>}

      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard label="Humor médio" value={averageMood} accent="#6366f1" />
            <StatCard label="Humor" value={data.mood.length} accent="#6366f1" />
            <StatCard label="Medicamentos" value={data.medications.length} accent="#16a34a" />
            <StatCard label="Sintomas" value={data.symptoms.length} accent="#dc2626" />
            <StatCard label="Sono" value={data.sleep.length} accent="#0ea5e9" />
            <StatCard label="Atividades" value={data.activities?.length ?? 0} accent="#8b5cf6" />
          </div>

          <UpcomingAppointmentsCard appointments={data.upcomingAppointments} />

          <Card>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Humor, medicamentos, sintomas e atividades ao longo do tempo
            </h2>
            <MoodTrendChart
              mood={data.mood}
              medications={data.medications}
              symptoms={data.symptoms}
              activities={data.activities}
            />
          </Card>

          <Card>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Duração e qualidade do sono
            </h2>
            <SleepDurationChart sleep={data.sleep} />
          </Card>

          <Card>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Consumo de Substâncias
            </h2>
            <SubstancesChart substances={data.substances} />
          </Card>
        </div>
      )}
    </div>
  );
}
