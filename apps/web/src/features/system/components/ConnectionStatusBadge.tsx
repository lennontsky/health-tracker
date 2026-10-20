import { useState } from 'react';
import { Wifi, WifiOff, RefreshCw, AlertTriangle } from 'lucide-react';
import { useNetworkHealth } from '../hooks/useNetworkHealth';

/**
 * Pílula compacta de status de conexão exibida no cabeçalho.
 */
export function ConnectionStatusBadge() {
  const { status, isConnected, isChecking, refetch } = useNetworkHealth();
  const [isRetrying, setIsRetrying] = useState(false);

  const handleManualRetry = async () => {
    setIsRetrying(true);
    try {
      await refetch();
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
        isConnected
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
          : status === 'checking'
          ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300'
          : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300 shadow-sm'
      }`}
      title={
        isConnected
          ? 'API local conectada e respondendo na rede doméstica.'
          : 'Não foi possível alcançar o servidor local. Verifique o Wi-Fi.'
      }
    >
      <span className="relative flex h-2 w-2">
        {isConnected && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            isConnected
              ? 'bg-emerald-500'
              : status === 'checking'
              ? 'bg-amber-500'
              : 'bg-rose-500'
          }`}
        />
      </span>

      {isConnected ? (
        <span className="flex items-center gap-1">
          <Wifi className="h-3 w-3" />
          <span className="hidden sm:inline">Servidor</span> Online
        </span>
      ) : status === 'checking' ? (
        <span className="flex items-center gap-1">
          <RefreshCw className="h-3 w-3 animate-spin" />
          <span>Verificando...</span>
        </span>
      ) : (
        <button
          type="button"
          onClick={handleManualRetry}
          disabled={isChecking || isRetrying}
          className="flex items-center gap-1 font-semibold hover:underline"
        >
          <WifiOff className="h-3 w-3" />
          <span>Offline</span>
          <RefreshCw
            className={`ml-0.5 h-3 w-3 ${
              isChecking || isRetrying ? 'animate-spin' : ''
            }`}
          />
        </button>
      )}
    </div>
  );
}

/**
 * Banner de aviso em largura total exibido apenas quando a conexão local é perdida.
 */
export function ConnectionStatusAlert() {
  const { status, isConnected, isChecking, refetch } = useNetworkHealth();
  const [isRetrying, setIsRetrying] = useState(false);

  if (isConnected || status === 'checking') {
    return null;
  }

  const handleManualRetry = async () => {
    setIsRetrying(true);
    try {
      await refetch();
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div
      role="alert"
      className="w-full rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/80 dark:text-rose-200 shadow-sm transition-all"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <div>
            <p className="font-semibold">Sem conexão com o servidor local</p>
            <p className="mt-0.5 text-[11px] text-rose-700 dark:text-rose-300">
              Verifique se o seu dispositivo está conectado ao Wi-Fi doméstico e se o servidor local está em execução. Novos registros não poderão ser salvos até restabelecer o sinal.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleManualRetry}
          disabled={isChecking || isRetrying}
          className="inline-flex self-end sm:self-auto shrink-0 items-center gap-1.5 rounded bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3 w-3 ${isChecking || isRetrying ? 'animate-spin' : ''}`}
          />
          {isChecking || isRetrying ? 'Verificando...' : 'Tentar reconectar'}
        </button>
      </div>
    </div>
  );
}
