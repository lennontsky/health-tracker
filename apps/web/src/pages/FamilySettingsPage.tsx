import { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { FamilyList } from '../features/family/components/FamilyList';
import { HumanTrackConfigModal } from '../features/integrations/components/HumanTrackConfigModal';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Settings } from 'lucide-react';
import { useHumanTrackConfig } from '../features/integrations/hooks/useHumanTrack';

export function FamilySettingsPage() {
  const [htModalOpen, setHtModalOpen] = useState(false);
  const { data: htConfig } = useHumanTrackConfig();

  return (
    <div className="space-y-8">
      <div>
        <PageHeader
          title="Configurações da Família"
          description="Gerencie os membros adultos e os dependentes (crianças/pets) da sua família."
        />
        <FamilyList />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-bold text-slate-800 dark:text-slate-100">
          Integrações Clínicas
        </h2>
        <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                HumanTrack (Psicóloga)
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  htConfig?.enabled
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {htConfig?.enabled ? 'Ativo' : 'Desativado'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Encaminhe registros diários de humor diretamente para o formulário de acompanhamento clínico.
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setHtModalOpen(true)}
            className="flex items-center gap-1.5 text-xs shrink-0"
          >
            <Settings className="h-3.5 w-3.5" />
            Configurar
          </Button>
        </Card>
      </div>

      <HumanTrackConfigModal
        open={htModalOpen}
        onClose={() => setHtModalOpen(false)}
      />
    </div>
  );
}
