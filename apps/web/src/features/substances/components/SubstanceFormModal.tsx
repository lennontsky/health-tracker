import { useEffect, useState } from 'react';
import { useCreateSubstanceLog, useUpdateSubstanceLog } from '../hooks/useSubstances';
import { Modal } from '../../../components/ui/Modal';
import { Field } from '../../../components/ui/Field';
import { Button } from '../../../components/ui/Button';
import { isoToLocalInput, localInputToISO, nowForLocalInput } from '../../../lib/date';
import type { SubstanceLog } from '@health-tracker/shared';

type SubstanceFormModalProps = {
  open: boolean;
  onClose: () => void;
  initialData?: SubstanceLog;
};

const COMMON_SUBSTANCES = ['Café', 'Álcool', 'Chá Verde', 'Energético', 'Cannabis', 'Cigarro'];
const COMMON_EFFECTS = ['Alerta', 'Taquicardia', 'Foco', 'Relaxamento', 'Sono', 'Dor de Cabeça'];

export function SubstanceFormModal({ open, onClose, initialData }: SubstanceFormModalProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState(1);
  const [unit, setUnit] = useState('xícaras');
  const [consumptionMethod, setConsumptionMethod] = useState('');
  const [effects, setEffects] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [loggedAt, setLoggedAt] = useState(nowForLocalInput());
  
  const createSubstance = useCreateSubstanceLog();
  const updateSubstance = useUpdateSubstanceLog();

  const isEditing = !!initialData;

  useEffect(() => {
    if (open) {
      if (initialData) {
        setName(initialData.name);
        setAmount(initialData.amount);
        setUnit(initialData.unit);
        setConsumptionMethod(initialData.consumptionMethod || '');
        setEffects(initialData.effects || []);
        setNotes(initialData.notes || '');
        setLoggedAt(isoToLocalInput(initialData.loggedAt));
      } else {
        setName('');
        setAmount(1);
        setUnit('xícaras');
        setConsumptionMethod('');
        setEffects([]);
        setNotes('');
        setLoggedAt(nowForLocalInput());
      }
    }
  }, [open, initialData]);

  function resetAndClose() {
    onClose();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      amount,
      unit: unit.trim(),
      consumptionMethod: consumptionMethod.trim() || undefined,
      effects,
      notes: notes.trim() || undefined,
      loggedAt: localInputToISO(loggedAt),
    };

    if (isEditing) {
      updateSubstance.mutate(
        { id: initialData.id, input: payload },
        { onSuccess: resetAndClose }
      );
    } else {
      createSubstance.mutate(
        payload,
        { onSuccess: resetAndClose }
      );
    }
  }

  function toggleEffect(effect: string) {
    setEffects(prev => 
      prev.includes(effect) ? prev.filter(e => e !== effect) : [...prev, effect]
    );
  }

  return (
    <Modal open={open} onClose={resetAndClose} title={isEditing ? 'Editar Substância' : 'Registrar Substância'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Substância</label>
          <div className="mb-2 flex flex-wrap gap-2">
            {COMMON_SUBSTANCES.map(sub => (
              <button
                key={sub}
                type="button"
                onClick={() => setName(sub)}
                className={`rounded-full px-3 py-1 text-xs font-medium border ${
                  name === sub
                    ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-600 dark:border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
          <Field
            id="substance-name"
            label="Outra substância"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Suplemento"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field
            id="substance-amount"
            label="Quantidade"
            type="number"
            min="0.1"
            step="0.1"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            required
          />
          <Field
            id="substance-unit"
            label="Unidade"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="Ex: xícaras, ml, mg"
            required
          />
        </div>

        <Field
          id="substance-date"
          label="Data e Hora"
          type="datetime-local"
          value={loggedAt}
          onChange={(e) => setLoggedAt(e.target.value)}
          required
        />

        <Field
          id="substance-method"
          label="Forma de Consumo"
          value={consumptionMethod}
          onChange={(e) => setConsumptionMethod(e.target.value)}
          placeholder="Ex: Bebida, Cápsula"
        />

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Efeitos percebidos</label>
          <div className="flex flex-wrap gap-2">
            {COMMON_EFFECTS.map(effect => (
              <button
                key={effect}
                type="button"
                onClick={() => toggleEffect(effect)}
                className={`rounded-full px-3 py-1 text-xs font-medium border ${
                  effects.includes(effect)
                    ? 'bg-purple-600 text-white border-purple-600 dark:bg-purple-600 dark:border-purple-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700'
                }`}
              >
                {effect}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="substance-notes" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Observações</label>
          <textarea
            id="substance-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Algo mais a adicionar?"
            rows={2}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
          />
        </div>

        {createSubstance.isError && (
          <p className="text-sm text-red-600">Erro ao criar: {createSubstance.error.message}</p>
        )}
        {updateSubstance.isError && (
          <p className="text-sm text-red-600">Erro ao atualizar: {updateSubstance.error.message}</p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={resetAndClose}>Cancelar</Button>
          <Button type="submit" disabled={createSubstance.isPending || updateSubstance.isPending}>
            {createSubstance.isPending || updateSubstance.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
