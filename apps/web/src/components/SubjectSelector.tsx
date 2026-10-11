import { useState, useEffect } from 'react';
import { DEFAULT_USER_ID } from '@health-tracker/shared';
import { useFamily } from '../features/family/hooks/useFamily';
import { useSubject } from '../contexts/SubjectContext';
import { Check, User, Users } from 'lucide-react';

export function SubjectSelector() {
  const { activeSubjectId, setActiveSubjectId } = useSubject();
  const [selectedId, setSelectedId] = useState<string>(activeSubjectId || '');

  const { data, isLoading } = useFamily();

  useEffect(() => {
    setSelectedId(activeSubjectId || '');
  }, [activeSubjectId]);

  if (isLoading || !data) {
    return <div className="text-xs text-slate-500 dark:text-slate-400">Carregando perfis...</div>;
  }

  const defaultMember = data.members.find((m) => m.id === DEFAULT_USER_ID);
  const defaultLabel = defaultMember ? `${defaultMember.name} (Padrão)` : 'Meu Perfil (Padrão)';

  const activeName = () => {
    if (!activeSubjectId) return null;
    const member = data.members.find((m) => m.id === activeSubjectId);
    if (member) return member.name;
    const dep = data.dependents.find((d) => d.id === activeSubjectId);
    if (dep) return `${dep.name} (${dep.type === 'pet' ? 'Pet' : 'Filho'})`;
    return null;
  };

  const isPendingChange = selectedId !== (activeSubjectId || '');

  const handleConfirm = () => {
    setActiveSubjectId(selectedId === '' ? undefined : selectedId);
  };

  const currentActiveLabel = activeName();

  const activeMember = activeSubjectId ? data.members.find((m) => m.id === activeSubjectId) : null;
  const activeDep = activeSubjectId ? data.dependents.find((d) => d.id === activeSubjectId) : null;
  const activeAvatarUrl = activeMember?.avatarUrl || activeDep?.avatarUrl;

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      {currentActiveLabel && (
        <div className="flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-800/50 dark:bg-indigo-950/50 dark:text-indigo-300">
          {activeAvatarUrl ? (
            <img
              src={activeAvatarUrl}
              alt={currentActiveLabel}
              className="h-4 w-4 rounded-full object-cover"
            />
          ) : (
            <User className="h-3.5 w-3.5 text-indigo-500" />
          )}
          <span>Exibindo: <strong>{currentActiveLabel}</strong></span>
        </div>
      )}

      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <Users className="h-4 w-4 text-slate-400" />
        <label htmlFor="subject-select" className="sr-only">
          Selecionar Perfil
        </label>
        <select
          id="subject-select"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="rounded-md border-0 bg-transparent py-1 pl-1 pr-8 text-sm text-slate-700 focus:outline-none focus:ring-0 dark:text-slate-200"
        >
          <option value="" className="dark:bg-slate-900">{defaultLabel}</option>
          {data.members
            .filter((m) => m.id !== DEFAULT_USER_ID)
            .map((member) => (
              <option key={member.id} value={member.id} className="dark:bg-slate-900">
                {member.name}
              </option>
            ))}
          {data.dependents.map((dep) => (
            <option key={dep.id} value={dep.id} className="dark:bg-slate-900">
              {dep.name} ({dep.type === 'pet' ? 'Pet' : 'Filho'})
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={!isPendingChange}
          className={`flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium transition-all ${
            isPendingChange
              ? 'bg-indigo-600 text-white shadow hover:bg-indigo-700 active:scale-95 dark:bg-indigo-500 dark:hover:bg-indigo-600'
              : 'cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-600'
          }`}
          title={isPendingChange ? 'Confirmar troca de perfil' : 'Perfil selecionado'}
        >
          <Check className="h-3.5 w-3.5" />
          <span>Confirmar</span>
        </button>
      </div>
    </div>
  );
}
