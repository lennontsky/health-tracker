import { PageHeader } from '../components/layout/PageHeader';
import { MedicationList } from '../features/medications/components/MedicationList';
import { MedicationLogHistory } from '../features/medications/components/MedicationLogHistory';

export function MedicationsPage() {
  return (
    <div>
      <PageHeader
        title="Medicamentos"
        description="Cadastre medicamentos e registre as tomadas"
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <MedicationList />

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Histórico de tomadas
          </h2>
          <MedicationLogHistory />
        </div>
      </div>
    </div>
  );
}
