import { HeartHandshake } from 'lucide-react';
import { Badge, Card } from '../ui';

interface CreditEntry {
  title: string;
  author: string;
  license: string;
  note?: string;
  links: Array<{ label: string; href: string }>;
}

const OPEN_SOURCE_CREDITS: CreditEntry[] = [
  {
    title: 'Pixel Explosion (12 Frames)',
    author: 'JROB774',
    license: 'CC-BY 3.0',
    links: [
      {
        label: 'OpenGameArt',
        href: 'https://opengameart.org/content/pixel-explosion-12-frames',
      },
    ],
  },
  {
    title: '2d Pixel Explosion (15 & 9 Frames)',
    author: 'ColdOneK',
    license: 'CC-BY 4.0',
    links: [
      {
        label: '15 frames',
        href: 'https://opengameart.org/content/2d-pixel-explosion',
      },
      {
        label: '9 frames',
        href: 'https://opengameart.org/content/2d-pixel-explosion-9-frames',
      },
    ],
  },
  {
    title: 'Pixel Explosion (15 Frames)',
    author: 'CptDrunkBear',
    license: 'CC0 1.0',
    links: [
      {
        label: 'OpenGameArt',
        href: 'https://opengameart.org/content/pixel-explosion',
      },
    ],
  },
  {
    title: 'Explosion Effects (Explosion03 & Explosion21)',
    author: 'Soluna Software',
    license: 'CC0 1.0',
    links: [
      {
        label: 'OpenGameArt',
        href: 'https://opengameart.org/content/explosion-effects-and-more',
      },
    ],
  },
  {
    title: 'Confetti Effect Spritesheet & Fireworks Effect Spritesheet',
    author: 'jellyfizh',
    license: 'CC0 1.0',
    links: [
      {
        label: 'Confetti',
        href: 'https://opengameart.org/content/confetti-effect-spritesheet',
      },
      {
        label: 'Fireworks',
        href: 'https://opengameart.org/content/fireworks-effect-spritesheet',
      },
    ],
  },
  {
    title: 'Hinoki Planks',
    author: 'Charlotte Baglioni',
    license: 'CC0 1.0',
    note: 'Textura de madeira clara usada nas tábuas da página Financeira.',
    links: [
      {
        label: 'Poly Haven',
        href: 'https://polyhaven.com/a/hinoki_planks',
      },
    ],
  },
  {
    title: 'Raw Plank Wall',
    author: 'Dimitrios Savva',
    license: 'CC0 1.0',
    note: 'Textura de pinus bruto usada nas tábuas da página Financeira.',
    links: [
      {
        label: 'Poly Haven',
        href: 'https://polyhaven.com/a/raw_plank_wall',
      },
    ],
  },
  {
    title: 'Sun, Earth and Moon (pixel-sun & pixel-moon)',
    author: 'Umplix',
    license: 'CC0 1.0',
    note: 'Sprites pixel art de Sol e Lua usados na transição celestial Dia/Noite.',
    links: [
      {
        label: 'OpenGameArt',
        href: 'https://opengameart.org/content/sun-earth-and-moon',
      },
    ],
  },
];

export function OpenSourceCreditsCard() {
  return (
    <Card className="p-5 border-slate-200/80 dark:border-slate-800">
      <div className="flex items-start gap-3.5">
        <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 shrink-0">
          <HeartHandshake className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-base font-semibold text-slate-800 dark:text-slate-100">
            Créditos Open Source
          </h4>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Assets visuais da comunidade usados localmente neste projeto.
          </p>

          <ul className="mt-3 space-y-2.5">
            {OPEN_SOURCE_CREDITS.map((credit) => (
              <li
                key={credit.title}
                className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="leading-relaxed">
                    <strong className="text-slate-800 dark:text-slate-100">
                      {credit.title}
                    </strong>{' '}
                    por <strong className="text-slate-800 dark:text-slate-100">{credit.author}</strong>{' '}
                    (
                    {credit.links.map((link, idx) => (
                      <span key={link.href}>
                        {idx > 0 && ' · '}
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {link.label}
                        </a>
                      </span>
                    ))}
                    )
                  </p>
                  <Badge variant="neutral" size="sm">
                    {credit.license}
                  </Badge>
                </div>
                {credit.note && (
                  <p className="mt-1 text-slate-500 dark:text-slate-400">
                    {credit.note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
