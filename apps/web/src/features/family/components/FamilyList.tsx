import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2, Baby, Dog, ClipboardList } from 'lucide-react';
import type { Member, Dependent } from '@health-tracker/shared';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { UserAvatar } from '../../../components/ui/UserAvatar';
import { useFamily, useDeleteMember, useDeleteDependent } from '../hooks/useFamily';
import { MemberFormModal } from './MemberFormModal';
import { DependentFormModal } from './DependentFormModal';

type Tab = 'members' | 'dependents';

export function FamilyList() {
  const [tab, setTab] = useState<Tab>('members');
  const { data, isLoading, isError } = useFamily();
  const deleteMember = useDeleteMember();
  const deleteDependent = useDeleteDependent();

  const [memberFormOpen, setMemberFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const [dependentFormOpen, setDependentFormOpen] = useState(false);
  const [editingDependent, setEditingDependent] = useState<Dependent | null>(null);

  function openCreateMember() {
    setEditingMember(null);
    setMemberFormOpen(true);
  }

  function openEditMember(member: Member) {
    setEditingMember(member);
    setMemberFormOpen(true);
  }

  function closeMemberForm() {
    setMemberFormOpen(false);
    setEditingMember(null);
  }

  function openCreateDependent() {
    setEditingDependent(null);
    setDependentFormOpen(true);
  }

  function openEditDependent(dependent: Dependent) {
    setEditingDependent(dependent);
    setDependentFormOpen(true);
  }

  function closeDependentForm() {
    setDependentFormOpen(false);
    setEditingDependent(null);
  }

  if (isLoading) return <p className="text-sm text-slate-500 dark:text-slate-400">Carregando...</p>;
  if (isError) return <p className="text-sm text-red-600 dark:text-red-400">Erro ao carregar família.</p>;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('members')}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === 'members'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            Membros
          </button>
          <button
            onClick={() => setTab('dependents')}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === 'dependents'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            Dependentes
          </button>
        </div>
        
        {tab === 'members' ? (
          <Button variant="secondary" onClick={openCreateMember}>
            <Plus className="h-4 w-4" />
            Novo Membro
          </Button>
        ) : (
          <Button variant="secondary" onClick={openCreateDependent}>
            <Plus className="h-4 w-4" />
            Novo Dependente
          </Button>
        )}
      </div>

      <ul className="space-y-3">
        {tab === 'members' && data?.members.length === 0 && (
          <p className="text-sm text-slate-500 dark:text-slate-400">Nenhum membro encontrado.</p>
        )}
        {tab === 'dependents' && data?.dependents.length === 0 && (
          <p className="text-sm text-slate-500 dark:text-slate-400">Nenhum dependente encontrado.</p>
        )}

        {tab === 'members' &&
          data?.members.map((member) => (
            <li key={member.id}>
              <Card className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar name={member.name} avatarUrl={member.avatarUrl} size="md" />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                          {member.name}
                        </span>
                        {member.role === 'admin' ? (
                          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800">
                            Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                            Member
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      to={`/familia/perfil/${member.id}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                      aria-label={`Ficha clínica de ${member.name}`}
                    >
                      <ClipboardList className="h-4 w-4" />
                      <span className="hidden sm:inline">Ficha Clínica</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditMember(member)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                      aria-label="Editar membro"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Tem certeza que deseja remover este membro?')) {
                          deleteMember.mutate(member.id);
                        }
                      }}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      aria-label="Remover membro"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            </li>
          ))}

        {tab === 'dependents' &&
          data?.dependents.map((dependent) => (
            <li key={dependent.id}>
              <Card className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {dependent.avatarUrl ? (
                      <UserAvatar name={dependent.name} avatarUrl={dependent.avatarUrl} size="md" />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        {dependent.type === 'child' ? (
                          <Baby className="h-5 w-5" />
                        ) : (
                          <Dog className="h-5 w-5" />
                        )}
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                          {dependent.name}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                          {dependent.type === 'child' ? 'Criança' : 'Pet'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      to={`/familia/perfil/${dependent.id}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                      aria-label={`Ficha clínica de ${dependent.name}`}
                    >
                      <ClipboardList className="h-4 w-4" />
                      <span className="hidden sm:inline">Ficha Clínica</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditDependent(dependent)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
                      aria-label="Editar dependente"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Tem certeza que deseja remover este dependente?')) {
                          deleteDependent.mutate(dependent.id);
                        }
                      }}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      aria-label="Remover dependente"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            </li>
          ))}
      </ul>

      <MemberFormModal
        open={memberFormOpen}
        onClose={closeMemberForm}
        member={editingMember}
      />

      <DependentFormModal
        open={dependentFormOpen}
        onClose={closeDependentForm}
        dependent={editingDependent}
      />
    </div>
  );
}
