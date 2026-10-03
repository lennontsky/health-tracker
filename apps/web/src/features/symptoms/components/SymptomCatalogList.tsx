import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useDeleteSymptom, useSymptoms } from '../hooks/useSymptoms';
import { Button } from '../../../components/ui/Button';
import { SymptomCatalogModal } from './SymptomCatalogModal';

export function SymptomCatalogList() {
  const { data: symptoms, isLoading, isError } = useSymptoms();
  const deleteSymptom = useDeleteSymptom();
  const [formOpen, setFormOpen] = useState(false);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Catálogo de sintomas
        </h2>
        <Button variant="secondary" onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" />
          Novo
        </Button>
      </div>

      {isLoading && <p className="text-sm text-slate-500 dark:text-slate-400">Carregando...</p>}
      {isError && <p className="text-sm text-red-600 dark:text-red-400">Erro ao carregar sintomas.</p>}
      {symptoms && symptoms.length === 0 && (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Nenhum sintoma cadastrado ainda. Adicione um para começar a registrar ocorrências.
        </p>
      )}

      <ul className="flex flex-wrap gap-2">
        {symptoms?.map((symptom) => (
          <li
            key={symptom.id}
            className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {symptom.name}
            <button
              type="button"
              onClick={() => deleteSymptom.mutate(symptom.id)}
              className="rounded-full p-0.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              aria-label={`Remover ${symptom.name}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>

      <SymptomCatalogModal open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  );
}
