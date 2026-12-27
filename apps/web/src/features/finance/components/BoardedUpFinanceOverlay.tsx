import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Hammer, RotateCcw, Wallet } from 'lucide-react';
import { Badge, Button, Card } from '../../../components/ui';

export const FINANCE_TRACKER_URL = 'https://github.com/lennontsky/finance-tracker';

const DROP_MESSAGES = [
  '🔨 Toc-toc! Ops, soltou uma tábua... (faltam 9)',
  '🪵 Ei, vai com calma que os pregos eram de segunda mão! (faltam 8)',
  '📦 Ecooo... só sobrou uma planilha de 2025 e muita poeira! (faltam 7)',
  '🧾 Cuidado com as farpas! Os boletos agora moram no Finance Tracker. (faltam 6)',
  '🚧 Metade já foi pro chão! O síndico vai reclamar do barulho... (faltam 5)',
  '🔨 Mais uma! Você realmente quer ver o que tem atrás, né? (faltam 4)',
  '👀 Quase lá... mas já aviso que não vai rolar lançar boleto aqui! (faltam 3)',
  '😬 Opa, tá quase tudo no chão... (faltam 2)',
  '😱 Segura aí, só sobrou 1 tábua segurando a fachada inteira!',
  '🫣 Achou que ia liberar o Financeiro antigo? Nada disso — borramos tudo! Vai lá pro Finance Tracker! 😂',
] as const;

const RESET_MESSAGE =
  '🔨 Pronto! Pregamos todas as 10 tábuas de volta (agora com prego reforçado).';

interface PlankConfig {
  src: string;
  zIndexClass: string;
  className: string;
  fallX: string;
  fallRot: string;
  fallJoltX: string;
  fallJoltRot: string;
  nails: Array<{ className: string }>;
}

const WOODEN_BOARDS: PlankConfig[] = [
  {
    src: '/boards/plank-raw-1.jpg',
    zIndexClass: 'z-[11]',
    className:
      'top-[2%] -left-[6%] w-[112%] h-12 sm:h-14 -rotate-[2.5deg]',
    fallX: '-28px',
    fallRot: '-18deg',
    fallJoltX: '-5px',
    fallJoltRot: '-3deg',
    nails: [
      { className: 'left-[8.5%] top-[24%]' },
      { className: 'left-[10.5%] bottom-[22%]' },
      { className: 'right-[10.5%] top-[26%]' },
      { className: 'right-[8.5%] bottom-[24%]' },
    ],
  },
  {
    src: '/boards/plank-hinoki-2.jpg',
    zIndexClass: 'z-[10]',
    className:
      'top-[16%] -left-[8%] w-[116%] h-11 sm:h-14 rotate-[1.8deg]',
    fallX: '34px',
    fallRot: '22deg',
    fallJoltX: '6px',
    fallJoltRot: '3deg',
    nails: [
      { className: 'left-[9.5%] top-[22%]' },
      { className: 'left-[11.5%] bottom-[24%]' },
      { className: 'right-[11.5%] top-[24%]' },
      { className: 'right-[9.5%] bottom-[22%]' },
    ],
  },
  {
    src: '/boards/plank-raw-2.jpg',
    zIndexClass: 'z-[12]',
    className:
      'top-[12%] -right-[8%] w-[68%] md:w-[56%] h-12 rotate-[13deg]',
    fallX: '48px',
    fallRot: '28deg',
    fallJoltX: '8px',
    fallJoltRot: '4deg',
    nails: [
      { className: 'left-[9%] top-[28%]' },
      { className: 'left-[12%] bottom-[24%]' },
      { className: 'right-[18%] top-[26%]' },
      { className: 'right-[15%] bottom-[24%]' },
    ],
  },
  {
    src: '/boards/plank-hinoki-1.jpg',
    zIndexClass: 'z-[13]',
    className:
      'top-[30%] -left-[15%] w-[130%] h-14 sm:h-16 md:h-[70px] -rotate-[16deg]',
    fallX: '-42px',
    fallRot: '-26deg',
    fallJoltX: '-6px',
    fallJoltRot: '-4deg',
    nails: [
      { className: 'left-[13%] top-[22%]' },
      { className: 'left-[15%] bottom-[20%]' },
      { className: 'right-[15%] top-[24%]' },
      { className: 'right-[13%] bottom-[22%]' },
    ],
  },
  {
    src: '/boards/plank-raw-1.jpg',
    zIndexClass: 'z-[11]',
    className:
      'top-[42%] -left-[6%] w-[112%] h-11 sm:h-14 -rotate-[3.2deg]',
    fallX: '24px',
    fallRot: '-15deg',
    fallJoltX: '4px',
    fallJoltRot: '-2.5deg',
    nails: [
      { className: 'left-[8%] top-[26%]' },
      { className: 'left-[10%] bottom-[22%]' },
      { className: 'right-[10%] top-[24%]' },
      { className: 'right-[8%] bottom-[26%]' },
    ],
  },
  {
    src: '/boards/plank-hinoki-1.jpg',
    zIndexClass: 'z-[12]',
    className:
      'bottom-[28%] -left-[10%] w-[64%] md:w-[54%] h-12 -rotate-[22deg]',
    fallX: '-52px',
    fallRot: '-32deg',
    fallJoltX: '-7px',
    fallJoltRot: '-4.5deg',
    nails: [
      { className: 'left-[22%] top-[24%]' },
      { className: 'left-[25%] bottom-[22%]' },
      { className: 'right-[9%] top-[26%]' },
      { className: 'right-[12%] bottom-[24%]' },
    ],
  },
  {
    src: '/boards/plank-raw-2.jpg',
    zIndexClass: 'z-[12]',
    className:
      'bottom-[37%] -left-[7%] w-[114%] h-11 sm:h-14 rotate-[3.5deg]',
    fallX: '38px',
    fallRot: '19deg',
    fallJoltX: '5px',
    fallJoltRot: '3deg',
    nails: [
      { className: 'left-[8.5%] top-[22%]' },
      { className: 'left-[10.5%] bottom-[26%]' },
      { className: 'right-[10.5%] top-[26%]' },
      { className: 'right-[8.5%] bottom-[22%]' },
    ],
  },
  {
    src: '/boards/plank-hinoki-2.jpg',
    zIndexClass: 'z-[14]',
    className:
      'bottom-[26%] -left-[15%] w-[130%] h-14 sm:h-16 md:h-[70px] rotate-[15deg]',
    fallX: '44px',
    fallRot: '25deg',
    fallJoltX: '6px',
    fallJoltRot: '3.5deg',
    nails: [
      { className: 'left-[13%] top-[24%]' },
      { className: 'left-[15%] bottom-[22%]' },
      { className: 'right-[15%] top-[22%]' },
      { className: 'right-[13%] bottom-[24%]' },
    ],
  },
  {
    src: '/boards/plank-hinoki-1.jpg',
    zIndexClass: 'z-[13]',
    className:
      'bottom-[15%] -left-[8%] w-[116%] h-11 sm:h-14 -rotate-[1.9deg]',
    fallX: '-36px',
    fallRot: '-21deg',
    fallJoltX: '-5px',
    fallJoltRot: '-3deg',
    nails: [
      { className: 'left-[9.5%] top-[26%]' },
      { className: 'left-[11.5%] bottom-[22%]' },
      { className: 'right-[11.5%] top-[22%]' },
      { className: 'right-[9.5%] bottom-[26%]' },
    ],
  },
  {
    src: '/boards/plank-raw-2.jpg',
    zIndexClass: 'z-[15]',
    className:
      'bottom-[2%] -left-[6%] w-[112%] h-12 sm:h-14 rotate-[2.4deg]',
    fallX: '30px',
    fallRot: '16deg',
    fallJoltX: '4px',
    fallJoltRot: '2.5deg',
    nails: [
      { className: 'left-[9%] top-[22%]' },
      { className: 'left-[11%] bottom-[24%]' },
      { className: 'right-[11%] top-[26%]' },
      { className: 'right-[9%] bottom-[22%]' },
    ],
  },
];

// Ordem de queda de fora para dentro (camadas com z-index mais alto caem primeiro)
const DROP_ORDER = [9, 7, 8, 3, 2, 6, 5, 0, 4, 1] as const;

function WoodenPlank({ src, className, nails }: Pick<PlankConfig, 'src' | 'className' | 'nails'>) {
  return (
    <div
      className={`absolute overflow-hidden rounded-[2px] shadow-[0_14px_24px_-4px_rgba(15,23,42,0.58),0_4px_10px_rgba(15,23,42,0.38)] ${className}`}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        className="h-full w-full object-cover"
      />
      {/* Volume 3D: bisel superior iluminado e borda inferior sombreada */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 border-y border-amber-950/40 shadow-[inset_0_2px_2px_rgba(255,255,255,0.28),inset_0_-3px_6px_rgba(24,12,4,0.6)]"
      />
      {/* Pregos metálicos martelados nas extremidades */}
      {nails.map((nail, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`pointer-events-none absolute h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-[radial-gradient(circle_at_35%_30%,#e2e8f0_0%,#64748b_48%,#1e293b_100%)] shadow-[0_1px_2px_rgba(15,23,42,0.85),inset_0_1px_1px_rgba(255,255,255,0.55)] ring-1 ring-slate-950/35 ${nail.className}`}
        />
      ))}
    </div>
  );
}

interface BoardedUpFinanceOverlayProps {
  children: ReactNode;
}

export function BoardedUpFinanceOverlay({ children }: BoardedUpFinanceOverlayProps) {
  const [droppedCount, setDroppedCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const boardsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const droppedSet = new Set<number>(DROP_ORDER.slice(0, droppedCount));
  const allBoardsDropped = droppedCount >= WOODEN_BOARDS.length;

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

  function triggerKnockShake() {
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

  function handleKnock() {
    if (allBoardsDropped) return;

    const nextCount = droppedCount + 1;
    setDroppedCount(nextCount);
    setStatusMessage(DROP_MESSAGES[nextCount - 1]);
    triggerKnockShake();
  }

  function handleResetBoards() {
    setDroppedCount(0);
    setStatusMessage(RESET_MESSAGE);
  }

  return (
    <section
      data-testid="finance-boarded-up"
      className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100/60 dark:border-slate-800 dark:bg-slate-900/60"
    >
      {/* Vitrine legada do módulo financeiro ao fundo (fica totalmente borrada quando todas as tábuas caem) */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        data-testid="finance-legacy-backdrop"
        data-blurred={allBoardsDropped ? 'true' : 'false'}
        className={`pointer-events-none absolute inset-0 overflow-hidden select-none transition-all duration-700 ${
          allBoardsDropped
            ? 'opacity-40 saturate-0 blur-md scale-[1.01] dark:opacity-30'
            : 'opacity-70 saturate-75 blur-[0.5px] dark:opacity-55'
        }`}
      >
        <div className="p-4 sm:p-6">{children}</div>
        <div
          className={`absolute inset-0 transition-colors duration-700 ${
            allBoardsDropped
              ? 'bg-slate-950/25 dark:bg-slate-950/50'
              : 'bg-slate-950/10 dark:bg-slate-950/25'
          }`}
        />
      </div>

      {/* Camada de tábuas reais de pinus pregadas */}
      <div
        ref={boardsRef}
        aria-hidden="true"
        data-testid="finance-wooden-boards"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none"
      >
        {WOODEN_BOARDS.map((board, index) => {
          const isDropped = droppedSet.has(index);
          const fallStyle = {
            '--fall-x': board.fallX,
            '--fall-rot': board.fallRot,
            '--fall-jolt-x': board.fallJoltX,
            '--fall-jolt-rot': board.fallJoltRot,
          } as CSSProperties;

          return (
            <div
              key={`${board.src}-${index}`}
              data-board-dropped={isDropped ? 'true' : 'false'}
              style={fallStyle}
              className={`pointer-events-none absolute inset-0 ${board.zIndexClass} ${
                isDropped ? 'ht-plank-fall' : ''
              }`}
            >
              <WoodenPlank
                src={board.src}
                className={board.className}
                nails={board.nails}
              />
            </div>
          );
        })}
      </div>

      {/* Cartaz / Placa central colada com fita crepe translúcida */}
      <div className="relative z-20 px-4 py-12 sm:px-8 sm:py-16">
        <Card className="relative mx-auto max-w-xl border border-slate-200/90 bg-white/95 p-6 shadow-2xl backdrop-blur-xs -rotate-[0.75deg] transition-transform duration-300 hover:rotate-0 dark:border-slate-700/80 dark:bg-slate-900/95 sm:p-8">
          {/* Fitas crepe translúcidas nos cantos */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-3 left-5 h-7 w-24 -rotate-[24deg] border-x border-amber-300/60 bg-amber-100/85 shadow-xs backdrop-blur-[1px] [clip-path:polygon(3%_0%,97%_2%,100%_96%,0%_100%)] dark:border-amber-200/25 dark:bg-amber-200/30 sm:w-28"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-3 right-5 h-7 w-24 rotate-[22deg] border-x border-amber-300/60 bg-amber-100/85 shadow-xs backdrop-blur-[1px] [clip-path:polygon(3%_0%,97%_2%,100%_96%,0%_100%)] dark:border-amber-200/25 dark:bg-amber-200/30 sm:w-28"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2.5 right-8 h-5 w-16 -rotate-[12deg] border-x border-amber-300/60 bg-amber-100/80 shadow-xs backdrop-blur-[1px] [clip-path:polygon(3%_0%,97%_2%,100%_96%,0%_100%)] dark:border-amber-200/25 dark:bg-amber-200/25"
          />

          <div className="pt-2 text-center sm:text-left">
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

              {allBoardsDropped ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleResetBoards}
                  className="py-2.5"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>Pregar tudo de volta 🔨</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleKnock}
                  className="py-2.5"
                >
                  <Hammer className="h-4 w-4 shrink-0" />
                  <span>Bater na madeira 🪵</span>
                </Button>
              )}
            </div>

            <p className="mt-2.5 text-xs text-slate-400 dark:text-slate-500">
              github.com/lennontsky/finance-tracker
            </p>

            {statusMessage && (
              <p
                role="status"
                aria-live="polite"
                className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
              >
                {statusMessage}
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
