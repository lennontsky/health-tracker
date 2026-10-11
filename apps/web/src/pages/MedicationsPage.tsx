import { useState } from 'react';
import { Pill, Users } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { MedicationList } from '../features/medications/components/MedicationList';
import { MedicationLogHistory } from '../features/medications/components/MedicationLogHistory';
import { FamilyMedicationOverview } from '../features/medications/components/FamilyMedicationOverview';

type Tab = 'personal' | 'family';

export function MedicationsPage() {
  const [tab, setTab] = useState<Tab>('personal');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medicamentos"
        description="Cadastre medicamentos e acompanhe a adesão individual e de toda a família"
      />

      {/* Navegação por Abas */}
      <div className="flex gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('personal')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            tab === 'personal'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
        >
          <Pill className="h-4 w-4" />
          Meus Medicamentos
        </button>

        <button
          type="button"
          onClick={() => setTab('family')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            tab === 'family'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
        >
          <Users className="h-4 w-4" />
          Visão Familiar
        </button>
      </div>

      {tab === 'personal' ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <MedicationList />

          <div>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Histórico de tomadas
            </h2>
            <MedicationLogHistory />
          </div>
        </div>
      ) : (
        <FamilyMedicationOverview />
      )}
    </div>
  );
}
