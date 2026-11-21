import { useState, useMemo } from 'react';
import {
  Flame,
  Plus,
  Dumbbell,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { PolaroidActivityPost, WeeklyDayStatus, ActivityReactionItem } from '@health-tracker/shared';
import {
  usePhysicalActivitiesFeed,
  useWeeklyPhysicalActivityFrequency,
  useAddActivityReaction,
  useRemoveActivityReaction,
} from '../../hooks/use-calendar';
import { UserAvatar } from '../ui/UserAvatar';
import { formatDateTime } from '../../lib/date';

const EMOJI_OPTIONS = ['🔥', '💪', '👏', '❤️', '🏃‍♂️', '🎯'];

type PhysicalActivityWidgetProps = {
  onOpenRetroactiveRegister?: (dateStr: string) => void;
  onOpenNewActivity?: () => void;
  onEditActivity?: (post: PolaroidActivityPost) => void;
  onDeleteActivity?: (post: PolaroidActivityPost) => void | Promise<void>;
};

export function PhysicalActivityWidget({
  onOpenRetroactiveRegister,
  onOpenNewActivity,
  onEditActivity,
  onDeleteActivity,
}: PhysicalActivityWidgetProps) {
  const [weekOffset, setWeekOffset] = useState(0);

  const referenceDateStr = useMemo(() => {
    if (weekOffset === 0) return undefined;
    const d = new Date();
    d.setDate(d.getDate() + weekOffset * 7);
    return d.toISOString().slice(0, 10);
  }, [weekOffset]);

  const { data: feed = [], isLoading: isLoadingFeed } = usePhysicalActivitiesFeed();
  const { data: frequency } = useWeeklyPhysicalActivityFrequency(referenceDateStr);
  const addReactionMutation = useAddActivityReaction();
  const removeReactionMutation = useRemoveActivityReaction();

  const [hoveredPostId, setHoveredPostId] = useState<string | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleToggleReaction = (post: PolaroidActivityPost, emoji: string) => {
    const existing = post.reactions.find((r) => r.emoji === emoji);
    if (existing) {
      removeReactionMutation.mutate({ eventId: post.eventId, emoji });
    } else {
      addReactionMutation.mutate({ eventId: post.eventId, emoji });
    }
  };

  return (
    <div
      data-testid="physical-activity-widget"
      className="space-y-4 rounded-2xl border border-orange-100 bg-gradient-to-b from-orange-50/40 to-amber-50/20 p-5 shadow-sm dark:border-orange-950/40 dark:from-slate-900 dark:to-slate-900/60"
    >
      {/* Cabeçalho do Widget e Frequência Semanal */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500 text-white shadow-sm shadow-orange-500/20">
              <Dumbbell className="h-4 w-4" />
            </span>
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Mural de Atividades da Família
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Álbum Polaroid de treinos, celebrações e frequência da semana
          </p>
        </div>

        {/* Indicador de Frequência Semanal */}
        {frequency && (
          <div
            data-testid="weekly-frequency-tracker"
            className="flex items-center gap-2 rounded-xl border border-orange-200/80 bg-white/90 px-3 py-2 shadow-xs backdrop-blur-xs dark:border-orange-900/40 dark:bg-slate-800/80"
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Semana anterior"
                title="Semana anterior"
                onClick={() => setWeekOffset((prev) => prev - 1)}
                className="rounded-md p-0.5 text-slate-400 transition hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-slate-700 dark:hover:text-orange-400"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset(0)}
                title={weekOffset !== 0 ? 'Voltar para a semana atual' : frequency.weekLabel}
                className="min-w-[66px] text-center text-[10px] font-bold uppercase tracking-wider text-orange-600 transition hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300"
              >
                {frequency.weekLabel}
              </button>
              <button
                type="button"
                aria-label="Próxima semana"
                title="Próxima semana"
                onClick={() => setWeekOffset((prev) => prev + 1)}
                className="rounded-md p-0.5 text-slate-400 transition hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-slate-700 dark:hover:text-orange-400"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <div className="flex items-center gap-1.5">
              {frequency.days.map((day: WeeklyDayStatus) => {
                let badgeClass = 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400';
                let titleText = `${day.dayLabel}: Sem treino previsto`;

                if (day.status === 'completed') {
                  badgeClass =
                    'bg-emerald-500 text-white ring-2 ring-emerald-200 dark:ring-emerald-950 shadow-xs';
                  titleText = `${day.dayLabel}: Realizado (${day.eventTitle || 'Treino'})`;
                } else if (day.status === 'missed') {
                  badgeClass =
                    'bg-rose-500 text-white ring-2 ring-rose-200 dark:ring-rose-950 cursor-pointer hover:scale-110 active:scale-95 transition';
                  titleText = `${day.dayLabel}: Sem registro! Clique para registrar treino retroativo desta semana`;
                } else if (day.status === 'scheduled') {
                  badgeClass =
                    'border-2 border-dashed border-orange-500 bg-orange-100 text-orange-700 ring-2 ring-orange-200/60 dark:border-orange-400 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-900/40';
                  titleText = `${day.dayLabel}: Exercício esperado (${day.eventTitle || 'Treino planejado'})`;
                }

                return (
                  <button
                    key={day.date}
                    type="button"
                    disabled={day.status !== 'missed'}
                    onClick={() => {
                      if (day.status === 'missed' && onOpenRetroactiveRegister) {
                        onOpenRetroactiveRegister(day.date);
                      }
                    }}
                    title={titleText}
                    aria-label={`Dia ${day.dayLabel} - ${day.status}`}
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition ${badgeClass}`}
                  >
                    {day.dayLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Grade de Polaroids (Álbum de Fotos) */}
      {isLoadingFeed ? (
        <div className="py-8 text-center text-sm text-slate-400">Carregando atividades...</div>
      ) : feed.length === 0 ? (
        <div className="rounded-xl border border-dashed border-orange-200 bg-white/50 py-8 text-center dark:border-orange-900/30 dark:bg-slate-800/40">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400">
            <Flame className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Nenhuma atividade física registrada recentemente
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Compartilhe fotos de caminhadas, pilates, musculação ou treinos para animar a família!
          </p>
          {onOpenNewActivity && (
            <button
              type="button"
              onClick={onOpenNewActivity}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600"
            >
              <Plus className="h-3.5 w-3.5" />
              Registrar Treino
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {feed.map((post: PolaroidActivityPost) => {
            const hasPhoto = Boolean(post.photoUrl);
            const isHovered = hoveredPostId === post.id;

            return (
              <div
                key={post.id}
                data-testid={`polaroid-card-${post.id}`}
                onMouseEnter={() => setHoveredPostId(post.id)}
                onMouseLeave={() => setHoveredPostId(null)}
                className="group relative flex flex-col justify-between rounded-lg bg-white p-3 shadow-md transition-all duration-300 hover:-translate-y-1 hover:rotate-[-0.5deg] hover:shadow-xl dark:bg-slate-800 dark:border dark:border-slate-700"
                style={{
                  boxShadow:
                    '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04)',
                }}
              >
                {/* Imagem Polaroid ou Moldura Tipográfica */}
                {hasPhoto ? (
                  <div className="relative mb-3 aspect-[4/3] w-full overflow-hidden rounded-xs bg-slate-100 dark:bg-slate-900">
                    <img
                      src={post.photoUrl!}
                      alt={post.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {post.activityCategoryLabel && (
                      <span className="absolute top-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase backdrop-blur-xs">
                        {post.activityCategoryLabel}
                      </span>
                    )}
                    {post.durationMinutes && (
                      <span className="absolute top-2 right-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                        {post.durationMinutes} min
                      </span>
                    )}
                  </div>
                ) : (
                  <div
                    data-testid={`polaroid-placeholder-${post.id}`}
                    className="relative mb-3 flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-xs bg-gradient-to-br from-orange-100/80 via-amber-50/60 to-orange-50/40 p-4 text-center dark:from-slate-900 dark:via-slate-800 dark:to-orange-950/30"
                  >
                    {post.activityCategoryLabel && (
                      <span className="absolute top-2 left-2 rounded-md bg-orange-600/80 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase backdrop-blur-xs dark:bg-orange-500/80">
                        {post.activityCategoryLabel}
                      </span>
                    )}
                    {post.durationMinutes && (
                      <span className="absolute top-2 right-2 rounded-md bg-black/50 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                        {post.durationMinutes} min
                      </span>
                    )}
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-500/15 text-orange-600 shadow-inner dark:bg-orange-500/20 dark:text-orange-400">
                      <Dumbbell className="h-7 w-7" />
                    </div>
                  </div>
                )}

                {/* Barra Flutuante de Reações Rápidas no Hover/Touch */}
                <div
                  data-testid="reactions-hover-bar"
                  className={`absolute top-2 right-2 z-20 flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2 py-1 shadow-md backdrop-blur-xs transition-opacity duration-200 dark:border-slate-700 dark:bg-slate-900/95 ${
                    isHovered ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  {EMOJI_OPTIONS.map((emoji) => {
                    const isSelected = post.reactions.some((r: ActivityReactionItem) => r.emoji === emoji);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleToggleReaction(post, emoji)}
                        className={`rounded-full p-1 text-xs transition hover:scale-125 ${
                          isSelected ? 'bg-orange-100 dark:bg-orange-900/50' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title={`Reagir com ${emoji}`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>

                    {/* Conteúdo Manuscrito / Borda Inferior da Polaroid */}
                    <div className="flex flex-1 flex-col justify-between pt-1 pb-1 font-sans">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 line-clamp-1">
                            {post.title}
                          </h3>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                              {formatDateTime(post.startTime)}
                            </span>
                            {onEditActivity && (
                              <button
                                type="button"
                                onClick={() => onEditActivity(post)}
                                title="Editar atividade"
                                aria-label="Editar atividade"
                                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            )}
                            {onDeleteActivity && (
                              <button
                                type="button"
                                onClick={() => setConfirmingDeleteId(post.id)}
                                title="Excluir atividade"
                                aria-label="Excluir atividade"
                                className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        {confirmingDeleteId === post.id && onDeleteActivity && (
                          <div
                            data-testid={`delete-confirm-panel-${post.id}`}
                            className="mt-2 rounded-lg border border-red-200 bg-red-50/90 p-2.5 text-xs dark:border-red-900/60 dark:bg-red-950/50"
                          >
                            <p className="font-semibold text-red-800 dark:text-red-200">
                              Excluir esta atividade?
                            </p>
                            <p className="mt-0.5 text-[11px] text-red-600 dark:text-red-300">
                              Remove o evento do calendário, a foto e as reações do mural.
                            </p>
                            <div className="mt-2 flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={deletingId === post.id}
                                onClick={() => setConfirmingDeleteId(null)}
                                className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-white/80 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === post.id}
                                aria-label="Confirmar exclusão"
                                onClick={async () => {
                                  setDeletingId(post.id);
                                  try {
                                    await onDeleteActivity(post);
                                  } finally {
                                    setDeletingId(null);
                                    setConfirmingDeleteId(null);
                                  }
                                }}
                                className="rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs transition hover:bg-red-700 disabled:opacity-50"
                              >
                                {deletingId === post.id ? 'Excluindo...' : 'Confirmar exclusão'}
                              </button>
                            </div>
                          </div>
                        )}

                        {post.description && (
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                            {post.description}
                          </p>
                        )}
                      </div>

                      {/* Rodapé: Autor e Avatares com Emojis Sobrepostos */}
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-700/60">
                        <div className="flex items-center gap-2">
                          <UserAvatar
                            name={post.subjectName || post.userName}
                            avatarUrl={post.subjectName ? post.subjectAvatarUrl : post.userAvatarUrl}
                            size="sm"
                            className="h-6 w-6 ring-1 ring-orange-200 dark:ring-orange-900"
                          />
                          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            {post.subjectName || post.userName}
                          </span>
                        </div>

                    {/* Exibição de familiares que reagiram com seus emojis sobrepostos */}
                    {post.reactions.length > 0 && (
                      <div
                        data-testid="post-reactions-list"
                        className="flex items-center -space-x-1.5 overflow-hidden"
                      >
                        {post.reactions.map((reaction: ActivityReactionItem) => (
                          <div
                            key={reaction.id}
                            title={`${reaction.userName} reagiu com ${reaction.emoji}`}
                            className="relative group/avatar"
                          >
                            <UserAvatar
                              name={reaction.userName}
                              avatarUrl={reaction.userAvatarUrl}
                              size="sm"
                              className="h-6 w-6 ring-2 ring-white dark:ring-slate-800"
                            />
                            <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white text-[9px] shadow-xs ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
                              {reaction.emoji}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
