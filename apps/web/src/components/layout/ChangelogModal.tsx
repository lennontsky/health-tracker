import { useEffect, useState } from 'react';
import { X, Sparkles, Tag, Calendar } from 'lucide-react';
import type { AppEnvironment, ChangelogRelease, ChangelogResponse } from '@health-tracker/shared';

interface ChangelogModalProps {
  isOpen: boolean;
  onClose: () => void;
  environment: AppEnvironment;
  version: string;
}

const ENV_BADGE_STYLES: Record<AppEnvironment, { label: string; className: string }> = {
  development: {
    label: 'DEVELOPMENT',
    className: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  staging: {
    label: 'STAGING (HOMOLOGAÇÃO)',
    className: 'bg-purple-100 text-purple-800 border-purple-300',
  },
  production: {
    label: 'PRODUCTION',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
};

function renderFormattedItem(text: string) {
  const boldMatch = text.match(/^\*\*([^*]+)\*\*:?\s*(.*)$/);
  if (!boldMatch) {
    return <span>{text}</span>;
  }
  const [, boldPart, rest] = boldMatch;
  return (
    <span>
      <strong className="font-semibold text-slate-900 dark:text-slate-100">{boldPart}:</strong>{' '}
      {rest}
    </span>
  );
}

export function ChangelogModal({
  isOpen,
  onClose,
  environment,
  version,
}: ChangelogModalProps) {
  const [releases, setReleases] = useState<ChangelogRelease[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setIsLoading(true);

    fetch('/api/changelog')
      .then((res) => (res.ok ? (res.json() as Promise<ChangelogResponse>) : null))
      .then((data) => {
        if (!cancelled && data?.releases) {
          setReleases(data.releases);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const envInfo = ENV_BADGE_STYLES[environment] || ENV_BADGE_STYLES.production;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="changelog-modal-title"
    >
      <div
        className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="changelog-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                Novidades da Versão (Changelog)
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-bold tracking-wider ${envInfo.className}`}
                >
                  {envInfo.label}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-mono font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Tag className="h-3 w-3" />
                  v{version.replace(/^v/, '')}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar changelog"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {isLoading && releases.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Carregando histórico de atualizações...
            </div>
          ) : releases.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Nenhuma nota de versão encontrada para v{version.replace(/^v/, '')}.
            </div>
          ) : (
            releases.map((rel, idx) => (
              <div
                key={rel.version}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-700/60">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                      v{rel.version.replace(/^v/, '')}
                    </span>
                    {idx === 0 && (
                      <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        Atual
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Calendar className="h-3.5 w-3.5" />
                    {rel.date}
                  </span>
                </div>

                <div className="space-y-4">
                  {rel.sections.map((section) => (
                    <div key={section.title}>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        {section.title}
                      </h3>
                      <ul className="space-y-1.5 pl-4 text-sm text-slate-700 dark:text-slate-300">
                        {section.items.map((item, itemIdx) => (
                          <li key={itemIdx} className="list-disc leading-relaxed">
                            {renderFormattedItem(item)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-200 bg-slate-50 px-6 py-3 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
