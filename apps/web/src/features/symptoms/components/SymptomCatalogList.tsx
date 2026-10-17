import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useDeleteSymptom, useSymptoms } from '../hooks/useSymptoms';
import { Button } from '../../../components/ui/Button';
import { SymptomCatalogModal } from './SymptomCatalogModal';

type SymptomCatalogListProps = {
  selectedSymptomName?: string;
  onSelectSymptom?: (symptomName: string) => void;
};

export function SymptomCatalogList({
  selectedSymptomName,
  onSelectSymptom,
}: SymptomCatalogListProps = {}) {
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
        {symptoms?.map((symptom) => {
          const isSelected = selectedSymptomName === symptom.name;
          return (
            <li
              key={symptom.id}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-600'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectSymptom?.(symptom.name)}
                className="text-left focus:outline-none"
                aria-pressed={isSelected}
              >
                {symptom.name}
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteSymptom.mutate(symptom.id, {
                    onSuccess: () => {
                      if (isSelected) {
                        onSelectSymptom?.('');
                      }
                    },
                  });
                }}
                className="rounded-full p-0.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                aria-label={`Remover ${symptom.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          );
        })}
      </ul>

      <SymptomCatalogModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onCreated={(createdName) => onSelectSymptom?.(createdName)}
      />
    </div>
  );
}
