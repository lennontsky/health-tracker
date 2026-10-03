import { PageHeader } from '../components/layout/PageHeader';
import { SymptomCatalogList } from '../features/symptoms/components/SymptomCatalogList';
import { SymptomLogForm } from '../features/symptoms/components/SymptomLogForm';
import { SymptomLogHistory } from '../features/symptoms/components/SymptomLogHistory';

export function SymptomsPage() {
  return (
    <div>
      <PageHeader
        title="Sintomas"
        description="Catálogo de sintomas e registro de ocorrências"
      />

      <div className="mb-6">
        <SymptomCatalogList />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <SymptomLogForm />

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Histórico de ocorrências
          </h2>
          <SymptomLogHistory />
        </div>
      </div>
    </div>
  );
}
