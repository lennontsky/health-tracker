import { useEffect, useState } from 'react';
import type { AppEnvironment, HealthCheckResponse } from '@health-tracker/shared';
import { ChangelogModal } from './ChangelogModal';

function detectInitialEnvironment(): AppEnvironment {
  if (import.meta.env.DEV) {
    return 'development';
  }
  if (typeof window !== 'undefined' && window.location.port === '8080') {
    return 'staging';
  }
  return 'production';
}

const BADGE_CONFIG: Record<AppEnvironment, { label: string; bgClass: string }> = {
  development: {
    label: 'DEVELOPMENT',
    bgClass: 'bg-amber-500 hover:bg-amber-600',
  },
  staging: {
    label: 'STAGING',
    bgClass: 'bg-purple-600 hover:bg-purple-700',
  },
  production: {
    label: 'PRODUCTION',
    bgClass: 'bg-emerald-600 hover:bg-emerald-700',
  },
};

export function EnvironmentBadge() {
  const [environment, setEnvironment] = useState<AppEnvironment>(detectInitialEnvironment);
  const [version, setVersion] = useState<string>('1.0.0');
  const [isChangelogOpen, setIsChangelogOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/health')
      .then((res) => (res.ok ? (res.json() as Promise<HealthCheckResponse>) : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (data.environment) {
          // Em modo Vite dev (porta 5173), preserva DEVELOPMENT mesmo que a API retorne outro valor
          if (!import.meta.env.DEV || data.environment === 'staging') {
            setEnvironment(data.environment);
          }
        }
        if (data.version) {
          setVersion(data.version.replace(/^v/, ''));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const config = BADGE_CONFIG[environment] || BADGE_CONFIG.production;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsChangelogOpen(true)}
        title="Clique para ver o Changelog e novidades desta versão"
        aria-label={`Ambiente ${config.label} versão v${version}. Clique para abrir o Changelog`}
        className={`fixed left-1/2 top-0 z-50 -translate-x-1/2 cursor-pointer rounded-b-lg px-4 py-1 text-[10px] font-bold tracking-widest text-white shadow-md transition-all ${config.bgClass}`}
      >
        {config.label} • v{version}
      </button>

      <ChangelogModal
        isOpen={isChangelogOpen}
        onClose={() => setIsChangelogOpen(false)}
        environment={environment}
        version={version}
      />
    </>
  );
}
