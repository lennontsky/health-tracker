import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Hammer, Wallet } from 'lucide-react';
import { Badge, Button, Card } from '../../../components/ui';

export const FINANCE_TRACKER_URL = 'https://github.com/lennontsky/finance-tracker';

const KNOCK_MESSAGES = [
  '🔨 Toc-toc! Não tem mais ninguém aqui — foram todos pro Finance Tracker!',
  '📦 Ecooo... só sobrou uma planilha de 2025 e muita poeira!',
  '🧾 Cuidado com as farpas! Os boletos agora moram no repositório novo.',
  '🚧 Contrato assinado! O Financeiro já tem até chave própria.',
] as const;

const WOODEN_BOARDS = [
  {
    src: '/boards/plank-light-rope.svg',
    className:
      'top-[3%] -left-[6%] w-[112%] -rotate-[3.5deg] opacity-95',
  },
  {
    src: '/boards/plank-long-metal.svg',
    className:
      'top-[18%] -left-[12%] w-[125%] -rotate-[14deg] opacity-100',
  },
  {
    src: '/boards/plank-dark-long.svg',
    className:
      'bottom-[20%] -left-[11%] w-[122%] rotate-[13deg] opacity-100',
  },
  {
    src: '/boards/plank-dark-rope.svg',
    className:
      'bottom-[3%] -left-[6%] w-[112%] rotate-[3deg] opacity-95',
  },
  {
    src: '/boards/plank-dark-rope.svg',
    className:
      'hidden md:block top-[46%] -left-[8%] w-[116%] -rotate-[2deg] opacity-90',
  },
  {
    src: '/boards/plank-light-rope.svg',
    className:
      'hidden md:block top-[62%] -left-[5%] w-[110%] rotate-[6deg] opacity-90',
  },
] as const;

interface BoardedUpFinanceOverlayProps {
  children: ReactNode;
}

export function BoardedUpFinanceOverlay({ children }: BoardedUpFinanceOverlayProps) {
  const [knockIndex, setKnockIndex] = useState<number>(-1);
  const boardsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (backdropRef.current) {
      backdropRef.current.setAttribute('inert', '');
    }
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function handleKnock() {
    setKnockIndex((prev) => (prev + 1) % KNOCK_MESSAGES.length);

    const el = boardsRef.current;
    if (!el) return;

    el.classList.remove('ht-board-knock');
    // Força reflow para reiniciar a animação em cliques consecutivos
    void el.offsetWidth;
    el.classList.add('ht-board-knock');

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      el.classList.remove('ht-board-knock');
    }, 360);
  }

  return (
    <section
      data-testid="finance-boarded-up"
      className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100/60 dark:border-slate-800 dark:bg-slate-900/60"
    >
      {/* Vitrine legada do módulo financeiro ao fundo */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        data-testid="finance-legacy-backdrop"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none opacity-45 saturate-50 blur-[1.5px] dark:opacity-35"
      >
        <div className="p-4 sm:p-6">{children}</div>
        <div className="absolute inset-0 bg-slate-950/15 dark:bg-slate-950/40" />
      </div>

      {/* Camada de tábuas de madeira pregadas */}
      <div
        ref={boardsRef}
        aria-hidden="true"
        data-testid="finance-wooden-boards"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none"
      >
        {WOODEN_BOARDS.map((board, index) => (
          <img
            key={`${board.src}-${index}`}
            src={board.src}
            alt=""
            draggable={false}
            className={`absolute max-w-none drop-shadow-[0_12px_16px_rgba(15,23,42,0.45)] ${board.className}`}
          />
        ))}
      </div>

      {/* Cartaz / Placa central */}
      <div className="relative z-20 px-4 py-12 sm:px-8 sm:py-16">
        <Card className="relative mx-auto max-w-xl overflow-hidden border-2 border-amber-300/90 bg-white/95 p-6 shadow-2xl backdrop-blur-xs -rotate-[0.75deg] transition-transform duration-300 hover:rotate-0 dark:border-amber-700/70 dark:bg-slate-900/95 sm:p-8">
          {/* Tarja superior de obra/mudança */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-2.5 bg-[repeating-linear-gradient(-45deg,#f59e0b,#f59e0b_10px,#fef3c7_10px,#fef3c7_20px)] dark:bg-[repeating-linear-gradient(-45deg,#d97706,#d97706_10px,#451a03_10px,#451a03_20px)]"
          />

          {/* Pregos decorativos nos cantos superiores */}
          <span
            aria-hidden="true"
            className="absolute left-3.5 top-5 h-2.5 w-2.5 rounded-full border border-slate-500/60 bg-slate-400 shadow-inner dark:border-slate-400/50 dark:bg-slate-600"
          />
          <span
            aria-hidden="true"
            className="absolute right-3.5 top-5 h-2.5 w-2.5 rounded-full border border-slate-500/60 bg-slate-400 shadow-inner dark:border-slate-400/50 dark:bg-slate-600"
          />

          <div className="pt-3 text-center sm:text-left">
            <Badge variant="amber" size="md">
              🚧 Mudamos de endereço!
            </Badge>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
              O Financeiro ganhou casa própria!
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              Nosso módulo financeiro cresceu, arrumou um emprego, juntou as economias e foi morar sozinho em um app stand-alone. Pregamos estas tábuas aqui só para garantir que ninguém lance o boleto da luz no lugar errado.
            </p>

            <div className="mt-4 rounded-xl border border-slate-200/70 bg-slate-50/80 p-3.5 text-left dark:border-slate-800 dark:bg-slate-800/60">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                📦 Novo lar: Finance Tracker
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Agora com vida própria, independência financeira e zero risco de misturar receita médica com fatura do cartão.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href={FINANCE_TRACKER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:focus-visible:ring-offset-slate-900"
              >
                <Wallet className="h-4 w-4 shrink-0" />
                <span>Ir para o Finance Tracker</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-90" />
              </a>

              <Button
                type="button"
                variant="secondary"
                onClick={handleKnock}
                className="py-2.5"
              >
                <Hammer className="h-4 w-4 shrink-0" />
                <span>Bater na madeira 🪵</span>
              </Button>
            </div>

            <p className="mt-2.5 text-xs text-slate-400 dark:text-slate-500">
              github.com/lennontsky/finance-tracker
            </p>

            {knockIndex >= 0 && (
              <p
                role="status"
                aria-live="polite"
                className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
              >
                {KNOCK_MESSAGES[knockIndex]}
              </p>
            )}

            <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Se bater saudade dos registros antigos, eles continuam seguros no backup local em{' '}
              <Link
                to="/configuracoes"
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Configurações
              </Link>
              .
            </p>
          </div>
        </Card>
      </div>
    </section>
  );
}
