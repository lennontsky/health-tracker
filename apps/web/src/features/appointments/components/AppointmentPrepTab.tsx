import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppointmentDetail,
  AppointmentPrepItem,
  AppointmentPrepSection,
} from '@health-tracker/shared';
import { getAppointmentPrepTemplate } from '@health-tracker/shared';
import {
  Check,
  ClipboardCopy,
  ListChecks,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  useApplyPrepTemplate,
  useCreatePrepItem,
  useCreatePrepSection,
  useDeletePrepItem,
  useDeletePrepSection,
  useUpdatePrepItem,
  useUpdatePrepSection,
} from '../hooks/useAppointments';
import { copyTextToClipboard, formatAppointmentPrepAsText } from '../utils/export-prep';
import {
  Button,
  Card,
  CollapsibleSection,
  ConfirmDialog,
  EmptyState,
  Textarea,
} from '../../../components/ui';

type AppointmentPrepTabProps = {
  appointment: AppointmentDetail;
};

type DeletedItemSnapshot = {
  sectionId: string;
  item: AppointmentPrepItem;
};

type ToastState = {
  message: string;
  allowUndo: boolean;
} | null;

export function AppointmentPrepTab({ appointment }: AppointmentPrepTabProps) {
  const sections = appointment.prepSections;
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    sections[0]?.id ?? null,
  );

  const [addingTab, setAddingTab] = useState(false);
  const [newTabTitle, setNewTabTitle] = useState('');
  const [renamingTab, setRenamingTab] = useState(false);
  const [renameTabTitle, setRenameTabTitle] = useState('');
  const [confirmDeleteTabOpen, setConfirmDeleteTabOpen] = useState(false);

  const [addingItem, setAddingItem] = useState(false);
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemNote, setNewItemNote] = useState('');

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemLabel, setEditItemLabel] = useState('');
  const [editItemNote, setEditItemNote] = useState('');

  const [toast, setToast] = useState<ToastState>(null);
  const [lastDeleted, setLastDeleted] = useState<DeletedItemSnapshot | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const createSection = useCreatePrepSection(appointment.id);
  const applyTemplate = useApplyPrepTemplate(appointment.id);
  const updateSection = useUpdatePrepSection(appointment.id);
  const deleteSection = useDeletePrepSection(appointment.id);
  const createItem = useCreatePrepItem(appointment.id);
  const updateItem = useUpdatePrepItem(appointment.id);
  const deleteItem = useDeletePrepItem(appointment.id);

  useEffect(() => {
    if (sections.length === 0) {
      setSelectedSectionId(null);
      return;
    }
    if (!selectedSectionId || !sections.some((s) => s.id === selectedSectionId)) {
      setSelectedSectionId(sections[0].id);
    }
  }, [sections, selectedSectionId]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (addingTab || renamingTab || addingItem || editingItemId !== null) {
        setAddingTab(false);
        setRenamingTab(false);
        setAddingItem(false);
        setEditingItemId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [addingTab, renamingTab, addingItem, editingItemId]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const activeSection: AppointmentPrepSection | null = useMemo(() => {
    if (sections.length === 0) return null;
    return sections.find((s) => s.id === selectedSectionId) ?? sections[0];
  }, [sections, selectedSectionId]);

  const suggestedTabs = useMemo(
    () => getAppointmentPrepTemplate(appointment.specialty),
    [appointment.specialty],
  );

  function showToast(message: string, allowUndo = false) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, allowUndo });
    toastTimerRef.current = setTimeout(
      () => {
        setToast(null);
        if (allowUndo) {
          setLastDeleted(null);
        }
      },
      allowUndo ? 5000 : 2800,
    );
  }

  function resetInlineForms() {
    setAddingTab(false);
    setRenamingTab(false);
    setAddingItem(false);
    setEditingItemId(null);
  }

  async function handleCreateTab(event: React.FormEvent) {
    event.preventDefault();
    const title = newTabTitle.trim();
    if (!title) return;

    const created = await createSection.mutateAsync({ title });
    setNewTabTitle('');
    setAddingTab(false);
    setSelectedSectionId(created.id);
    showToast(`Aba "${created.title}" criada.`);
  }

  async function handleRenameTab(event: React.FormEvent) {
    event.preventDefault();
    if (!activeSection) return;
    const title = renameTabTitle.trim();
    if (!title) return;

    await updateSection.mutateAsync({
      sectionId: activeSection.id,
      input: { title },
    });
    setRenamingTab(false);
    showToast('Aba renomeada.');
  }

  async function handleConfirmDeleteTab() {
    if (!activeSection) return;
    const removedName = activeSection.title;
    const currentIndex = sections.findIndex((s) => s.id === activeSection.id);
    await deleteSection.mutateAsync(activeSection.id);
    setConfirmDeleteTabOpen(false);
    const remaining = sections.filter((s) => s.id !== activeSection.id);
    if (remaining.length > 0) {
      const nextIndex = Math.max(0, currentIndex - 1);
      setSelectedSectionId(remaining[nextIndex]?.id ?? remaining[0].id);
    }
    showToast(`Aba "${removedName}" removida.`);
  }

  async function handleApplyTemplate() {
    const createdSections = await applyTemplate.mutateAsync(appointment.specialty);
    if (createdSections.length > 0) {
      setSelectedSectionId(createdSections[0].id);
    }
    showToast(`Modelo aplicado para ${appointment.specialty}.`);
  }

  async function handleAddItem(event: React.FormEvent) {
    event.preventDefault();
    if (!activeSection) return;
    const label = newItemLabel.trim();
    if (!label) return;

    await createItem.mutateAsync({
      sectionId: activeSection.id,
      input: {
        label,
        note: newItemNote.trim() || null,
      },
    });
    setNewItemLabel('');
    setNewItemNote('');
    setAddingItem(false);
    showToast('Tópico adicionado.');
  }

  function startEditItem(item: AppointmentPrepItem) {
    resetInlineForms();
    setEditingItemId(item.id);
    setEditItemLabel(item.label);
    setEditItemNote(item.note ?? '');
  }

  async function handleSaveEditItem(event: React.FormEvent, itemId: string) {
    event.preventDefault();
    const label = editItemLabel.trim();
    if (!label) return;

    await updateItem.mutateAsync({
      itemId,
      input: {
        label,
        note: editItemNote.trim() || null,
      },
    });
    setEditingItemId(null);
    showToast('Tópico atualizado.');
  }

  function handleToggleItem(item: AppointmentPrepItem) {
    updateItem.mutate({
      itemId: item.id,
      input: { isChecked: !item.isChecked },
    });
  }

  async function handleDeleteItem(item: AppointmentPrepItem) {
    setLastDeleted({ sectionId: item.sectionId, item });
    await deleteItem.mutateAsync(item.id);
    showToast('Tópico removido.', true);
  }

  async function handleUndoDelete() {
    if (!lastDeleted) return;
    const snapshot = lastDeleted;
    setLastDeleted(null);
    setToast(null);
    await createItem.mutateAsync({
      sectionId: snapshot.sectionId,
      input: {
        label: snapshot.item.label,
        note: snapshot.item.note,
        isChecked: snapshot.item.isChecked,
        position: snapshot.item.position,
      },
    });
    setSelectedSectionId(snapshot.sectionId);
    showToast('Tópico restaurado.');
  }

  async function handleCopyAsText() {
    const text = formatAppointmentPrepAsText(appointment);
    const copied = await copyTextToClipboard(text);
    showToast(
      copied
        ? 'Roteiro copiado como texto!'
        : 'Não foi possível copiar automaticamente.',
    );
  }

  const activeDone = activeSection
    ? activeSection.items.filter((i) => i.isChecked).length
    : 0;
  const activeTotal = activeSection ? activeSection.items.length : 0;

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden p-0">
        {sections.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState
              icon={<ListChecks className="h-5 w-5" />}
              iconClassName="bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400"
              title="Nenhum tópico no roteiro ainda"
              description={`Organize o que levar para a consulta de ${appointment.specialty} em abas temáticas com checklist e detalhes.`}
              action={
                <div className="flex flex-col items-center gap-3">
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {suggestedTabs.map((tabName) => (
                      <span
                        key={tabName}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {tabName}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      onClick={handleApplyTemplate}
                      disabled={applyTemplate.isPending}
                    >
                      <Sparkles className="h-4 w-4" />
                      {applyTemplate.isPending
                        ? 'Criando abas...'
                        : `Usar modelo sugerido para ${appointment.specialty}`}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        resetInlineForms();
                        setAddingTab(true);
                      }}
                    >
                      <Plus className="h-4 w-4" />
                      Criar primeira aba
                    </Button>
                  </div>
                </div>
              }
            />

            {addingTab && (
              <form
                onSubmit={handleCreateTab}
                className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <input
                  type="text"
                  value={newTabTitle}
                  onChange={(e) => setNewTabTitle(e.target.value)}
                  placeholder="Nome da aba (ex.: Sono e Imunidade, Dúvidas Gerais)"
                  maxLength={60}
                  autoFocus
                  required
                  className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500"
                />
                <Button type="submit" disabled={createSection.isPending}>
                  Criar aba
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setAddingTab(false)}
                >
                  Cancelar
                </Button>
              </form>
            )}
          </div>
        ) : (
          <>
            {/* Barra horizontal de abas temáticas */}
            <nav
              aria-label="Categorias do roteiro"
              className="flex items-center gap-2 overflow-x-auto border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-800/40"
            >
              {sections.map((section) => {
                const isActive = activeSection?.id === section.id;
                const done = section.items.filter((i) => i.isChecked).length;
                const total = section.items.length;
                return (
                  <button
                    key={section.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setSelectedSectionId(section.id);
                      resetInlineForms();
                    }}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                      isActive
                        ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                    }`}
                  >
                    <span>{section.title}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        isActive
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/70 dark:text-indigo-200'
                          : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {done}/{total}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  resetInlineForms();
                  setAddingTab(true);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Nova aba
              </button>
            </nav>

            {/* Painel inline para criar ou renomear aba */}
            {addingTab && (
              <form
                onSubmit={handleCreateTab}
                className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/50 px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-800/30"
              >
                <input
                  type="text"
                  value={newTabTitle}
                  onChange={(e) => setNewTabTitle(e.target.value)}
                  placeholder="Nome da nova aba (ex.: Medicações, Dúvidas Gerais)"
                  maxLength={60}
                  autoFocus
                  required
                  className="min-w-[180px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500"
                />
                <Button type="submit" disabled={createSection.isPending}>
                  Criar aba
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setAddingTab(false)}
                >
                  Cancelar
                </Button>
              </form>
            )}

            {renamingTab && activeSection && (
              <form
                onSubmit={handleRenameTab}
                className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/50 px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-800/30"
              >
                <input
                  type="text"
                  value={renameTabTitle}
                  onChange={(e) => setRenameTabTitle(e.target.value)}
                  placeholder="Novo nome da aba"
                  maxLength={60}
                  autoFocus
                  required
                  className="min-w-[180px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500"
                />
                <Button type="submit" disabled={updateSection.isPending}>
                  Salvar nome
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setRenamingTab(false)}
                >
                  Cancelar
                </Button>
              </form>
            )}

            {/* Corpo da aba ativa */}
            {activeSection && (
              <section className="p-4 sm:p-6" role="tabpanel">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                      {activeSection.title}
                    </h2>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      {activeDone}/{activeTotal} marcados
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        resetInlineForms();
                        setRenameTabTitle(activeSection.title);
                        setRenamingTab(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Renomear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteTabOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir
                    </button>
                  </div>
                </div>

                {activeSection.items.length === 0 ? (
                  <div className="rounded-xl bg-slate-50/70 px-4 py-7 text-center text-sm text-slate-400 dark:bg-slate-800/40 dark:text-slate-500">
                    Nenhum tópico nesta aba ainda. Clique abaixo para adicionar o primeiro.
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {activeSection.items.map((item) => {
                      if (editingItemId === item.id) {
                        return (
                          <li key={item.id}>
                            <form
                              onSubmit={(e) => handleSaveEditItem(e, item.id)}
                              className="space-y-2.5 rounded-xl border border-indigo-400 bg-slate-50/80 p-4 dark:border-indigo-500 dark:bg-slate-800/60"
                            >
                              <input
                                type="text"
                                value={editItemLabel}
                                onChange={(e) => setEditItemLabel(e.target.value)}
                                placeholder="Tópico principal"
                                maxLength={180}
                                autoFocus
                                required
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500"
                              />
                              <Textarea
                                value={editItemNote}
                                onChange={(e) => setEditItemNote(e.target.value)}
                                placeholder="Detalhes ou perguntas extras (opcional)"
                                rows={2}
                              />
                              <div className="flex justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={() => setEditingItemId(null)}
                                >
                                  Cancelar
                                </Button>
                                <Button type="submit" disabled={updateItem.isPending}>
                                  Salvar
                                </Button>
                              </div>
                            </form>
                          </li>
                        );
                      }

                      return (
                        <li
                          key={item.id}
                          className={`group flex items-start gap-3.5 rounded-xl border px-4 py-3.5 transition-colors ${
                            item.isChecked
                              ? 'border-transparent bg-slate-50/90 dark:bg-slate-800/40'
                              : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                          }`}
                        >
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={item.isChecked}
                            aria-label={`Marcar tópico: ${item.label}`}
                            onClick={() => handleToggleItem(item)}
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                              item.isChecked
                                ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500'
                                : 'border-slate-300 bg-white text-transparent hover:border-indigo-500 dark:border-slate-600 dark:bg-slate-800 dark:hover:border-indigo-400'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleItem(item)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <p
                              className={`text-sm font-medium break-words transition-colors ${
                                item.isChecked
                                  ? 'text-slate-400 line-through decoration-slate-300 dark:text-slate-500 dark:decoration-slate-600'
                                  : 'text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              {item.label}
                            </p>
                            {item.note && (
                              <p
                                className={`mt-1 text-xs leading-relaxed break-words ${
                                  item.isChecked
                                    ? 'text-slate-400 dark:text-slate-500'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {item.note}
                              </p>
                            )}
                          </button>

                          <div className="flex shrink-0 items-center gap-0.5 opacity-80 transition-opacity sm:opacity-50 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            <button
                              type="button"
                              onClick={() => startEditItem(item)}
                              aria-label="Editar tópico"
                              title="Editar tópico"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item)}
                              aria-label="Remover tópico"
                              title="Remover tópico"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {/* Formulário ou gatilho de novo tópico */}
                {addingItem ? (
                  <form
                    onSubmit={handleAddItem}
                    className="mt-3.5 space-y-2.5 rounded-xl border border-indigo-400 bg-slate-50/80 p-4 dark:border-indigo-500 dark:bg-slate-800/60"
                  >
                    <input
                      type="text"
                      value={newItemLabel}
                      onChange={(e) => setNewItemLabel(e.target.value)}
                      placeholder="O que você quer lembrar de falar?"
                      maxLength={180}
                      autoFocus
                      required
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500"
                    />
                    <Textarea
                      value={newItemNote}
                      onChange={(e) => setNewItemNote(e.target.value)}
                      placeholder="Detalhes ou perguntas extras (opcional)"
                      rows={2}
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setAddingItem(false)}
                      >
                        Cancelar
                      </Button>
                      <Button type="submit" disabled={createItem.isPending}>
                        Adicionar
                      </Button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      resetInlineForms();
                      setAddingItem(true);
                    }}
                    className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm font-medium text-slate-500 transition-colors hover:border-indigo-400 hover:bg-indigo-50/60 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/30 dark:hover:text-indigo-300"
                  >
                    <Plus className="h-4 w-4" />
                    Adicionar tópico
                  </button>
                )}
              </section>
            )}

            {/* Rodapé de ações do roteiro */}
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-800/40">
              <span className="text-xs text-slate-400 dark:text-slate-500">
                Toque em um tópico durante a consulta para marcá-lo como conversado
              </span>
              <Button
                type="button"
                variant="secondary"
                onClick={handleCopyAsText}
                className="text-xs"
              >
                <ClipboardCopy className="h-3.5 w-3.5" />
                Copiar como texto
              </Button>
            </footer>
          </>
        )}
      </Card>

      {/* Bloco legado de compatibilidade se houver preNotes preenchido */}
      {appointment.preNotes?.trim() && (
        <CollapsibleSection title="Anotações pré-consulta (legado)">
          <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
            {appointment.preNotes}
          </p>
        </CollapsibleSection>
      )}

      {/* Confirmação de exclusão de aba */}
      <ConfirmDialog
        open={confirmDeleteTabOpen}
        onClose={() => setConfirmDeleteTabOpen(false)}
        onConfirm={handleConfirmDeleteTab}
        title="Excluir aba do roteiro"
        description={
          activeSection
            ? `Excluir a aba "${activeSection.title}" e seus ${activeSection.items.length} ${
                activeSection.items.length === 1 ? 'tópico' : 'tópicos'
              }?`
            : undefined
        }
        confirmLabel="Excluir aba"
        variant="danger"
        isLoading={deleteSection.isPending}
      />

      {/* Toast flutuante com suporte a Desfazer */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-full bg-slate-800 px-4 py-2.5 text-sm text-white shadow-lg sm:bottom-6 dark:bg-slate-100 dark:text-slate-900"
        >
          <span>{toast.message}</span>
          {toast.allowUndo && lastDeleted && (
            <button
              type="button"
              onClick={handleUndoDelete}
              className="rounded-md px-2 py-0.5 text-xs font-semibold text-emerald-300 hover:bg-white/10 dark:text-indigo-700 dark:hover:bg-slate-200"
            >
              Desfazer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
