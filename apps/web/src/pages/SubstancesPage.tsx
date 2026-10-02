import { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { SubstanceFormModal } from '../components/substances/SubstanceFormModal';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Coffee, Trash2 } from 'lucide-react';
import { useSubstanceLogs, useDeleteSubstanceLog } from '../hooks/useSubstances';
import { formatDateTime } from '../lib/date';

export function SubstancesPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const { data: logs, isLoading } = useSubstanceLogs();
  const deleteLog = useDeleteSubstanceLog();

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <PageHeader
          title="Substâncias"
          description="Acompanhe o consumo de café, álcool e outras substâncias"
        />
        <Button onClick={() => setModalOpen(true)} className="w-full sm:w-auto">
          <Coffee className="mr-2 h-4 w-4" /> Registrar Substância
        </Button>
      </div>

      <SubstanceFormModal open={modalOpen} onClose={() => setModalOpen(false)} />

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Histórico recente
        </h2>
        {isLoading ? (
          <p className="text-sm text-slate-500">Carregando...</p>
        ) : !logs?.length ? (
          <p className="text-sm text-slate-500">Nenhum registro encontrado.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {logs.map((log) => (
              <Card key={log.id} className="relative group p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-slate-800">{log.name}</h3>
                    <span className="text-xs font-medium bg-violet-100 text-violet-800 px-2 py-0.5 rounded-full">
                      {log.amount} {log.unit}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-2">
                    {formatDateTime(log.loggedAt)}
                    {log.consumptionMethod && ` · ${log.consumptionMethod}`}
                  </p>
                  {log.effects && log.effects.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {log.effects.map(effect => (
                        <span key={effect} className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                          {effect}
                        </span>
                      ))}
                    </div>
                  )}
                  {log.notes && (
                    <p className="mt-2 text-sm text-slate-600 italic">"{log.notes}"</p>
                  )}
                </div>
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => {
                      if (confirm('Excluir este registro?')) {
                        deleteLog.mutate(log.id);
                      }
                    }}
                    disabled={deleteLog.isPending}
                    className="p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 rounded-lg transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
