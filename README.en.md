# Health Tracker

[🇧🇷 Português (BR)](./README.md) | 🇺🇸 English

I built Health Tracker to keep our family's health and home routines in one place without handing everything over to ad-heavy clouds. It runs 24/7 on my home server, 100% local-first, and I use it on my phone over Tailscale with zero open router ports.

https://github.com/user-attachments/assets/8a0374a2-a98c-437d-8036-88f71585875f

*The dramatic intensity that taking your Vitamin C deserves.*

### What's in the app

**Health & clinical**
- Medications (daily doses and as-needed/SOS tracking) and medical appointments with file attachments.
- Symptoms, mood (including HumanTrack integration), sleep, menstrual cycle, substances, and biometrics.
- Multiple profiles for family members, dependents, and pets with a global filter and individual clinical profiles (`/familia/perfil/:id`).

**Home & routine**
- Customizable Home screen, Polaroid-style family board, and activity tracking.
- Habits, daily routine planner, and a unified calendar with events and tags.
- Meals, recipes, and meal plans.
- Categorized lists (pinnable to Home) and plant care logs (watering, care history, and batch LED toggling).

**Analytics & system**
- Charts dashboard at `/analytics` and a daily summary view.
- Backup and restore directly from the UI (JSON) or via CLI (`pg_dump` + `uploads`).
- Light/dark theme and an internal component showcase at `/design-system`.

**Finance:** started inside this app and grew into its own standalone repository, [`finance-tracker`](https://github.com/lennontsky/finance-tracker).

## Visual tour

**Calendar** — unified view of events, appointments, and tags.

https://github.com/user-attachments/assets/ae4e4ee3-ac94-4fdc-961f-d98e2b7c5381

**Habits** — daily tracking with visual feedback when completing a goal.

https://github.com/user-attachments/assets/dc9c3ed9-3353-4792-a463-97b82f7db2f6

**Lists** — categorized checklists that can also be pinned to Home.

![Categorized lists in Health Tracker](https://github.com/user-attachments/assets/a35c2076-a7bc-4435-996c-6031a292c92a)

**Menstrual cycle** — cycle tracking and phase predictions per profile.

https://github.com/user-attachments/assets/93a4e0c6-4969-4b40-86d1-568ae337bccc

**Dark mode** — theme switch with a pixel-art Sun/Moon arc and an 8-bit chime.

https://github.com/user-attachments/assets/5090415b-f7bc-4392-a2a4-924aad284c6e

**Mobile PWA** — installable on the phone home screen and reachable on 4G/5G over Tailscale.

https://github.com/user-attachments/assets/0f4ffcca-632e-419d-9956-7f16f7c67437

**Finance module** — evolved into the [`finance-tracker`](https://github.com/lennontsky/finance-tracker) spin-off.

https://github.com/user-attachments/assets/4c23b6d4-6fb7-4ef3-852c-fb6898f218db

> **Easter egg:** head to `/configuracoes` to enable **Efeitos Cinematográficos** (off by default). It uses local sprites (`apps/web/public/effects/`) and Web Audio API retro sound effects to celebrate actions with explosions, confetti, or fireworks, and automatically respects `prefers-reduced-motion`.

## How it works

- **`pnpm` monorepo:** `packages/shared` (Zod schemas & types), `apps/api` (Fastify + Drizzle ORM + Swagger at `/docs`), and `apps/web` (React 18 + Vite PWA + Tailwind + Recharts).
- **PostgreSQL 17:** migrated from SQLite via an idempotent ETL pipeline with SHA-256 verification ([ADR-003](docs/adrs/003-migracao-postgresql.md)).
- **Architecture checks in CI:** `pnpm check:architecture` enforces package boundaries, zero external cloud/telemetry SDKs, multi-tenant `user_id` isolation, and descriptive migration names.
- **Multi-environment Docker:** `dev` (`docker-compose.dev.yml`), `staging` (`docker-compose.staging.yml` with Caddy on `:8080`), and `prod` (`docker-compose.yml` with Caddy on `:4242` and non-root `USER node`).
- **Deploy & tests:** production deploys take an automatic backup (`pg_dump` + `uploads`) and roll back if the build or `/api/health` fails; automated suite with 120 test files and 743 passing tests (Vitest + Testing Library).

## Running locally

Prerequisites: Node.js >= 22, `pnpm`, and Docker + Docker Compose.

```bash
git clone https://github.com/lennontsky/health-tracker.git
cd health-tracker
pnpm install
cp .env.example .env
pnpm db:up          # local PostgreSQL 17
pnpm db:migrate     # Drizzle migrations
pnpm db:seed        # optional: sample family data
pnpm dev            # web on :5173, API/Swagger on :3333/docs
```

Useful shortcuts: `pnpm test`, `pnpm check:architecture`, `pnpm staging:up`, `pnpm prod:up`, `pnpm prod:backup`, `pnpm prod:deploy`.

## Roadmap

What's coming up next (also tracked in [`docs/roadmap.md`](docs/roadmap.md) and [Issues](https://github.com/lennontsky/health-tracker/issues)):

- **Local notifications (desktop & mobile):** built-in reminder engine for medications (multiple daily times), routines, and habits, a lightweight Windows tray app, and Android Web Push over local HTTPS ([#311](https://github.com/lennontsky/health-tracker/issues/311)).
- **Appointment Hub (`/consultas/:id`):** pre-appointment notes in tabs, doctor feedback, and attachments all in one screen ([#304](https://github.com/lennontsky/health-tracker/issues/304)).
- **Plant gallery:** individual plant profiles with a care timeline and "Day 1 vs now" Polaroid comparisons ([#290](https://github.com/lennontsky/health-tracker/issues/290)).
- **PWA quick actions:** App Shortcuts and deep links (`/?quick=...`) to log entries straight from the phone icon ([#292](https://github.com/lennontsky/health-tracker/issues/292)).
- **More routine controls:** dedicated physical activity tab ([#160](https://github.com/lennontsky/health-tracker/issues/160)), public/private visibility for family calendar events ([#214](https://github.com/lennontsky/health-tracker/issues/214)), and manual drag/reorder in lists ([#149](https://github.com/lennontsky/health-tracker/issues/149)).

## Documentation & sister projects

- [Infrastructure, Tailscale & Backup](docs/infra.md)
- [Zero-RCE Deploy (Private Ops Runner)](docs/guides/deploy-prod-runner.md)
- [24/7 Home Server Migration](docs/guides/home-server-migration.md)
- [ADRs (`docs/adrs/`)](docs/adrs/): [ADR-001](docs/adrs/001-filtro-global-subject.md), [ADR-002](docs/adrs/002-calendario-e-sistema-de-tags.md), [ADR-003](docs/adrs/003-migracao-postgresql.md)

Sister projects running alongside it on the same server:
- [`finance-tracker`](https://github.com/lennontsky/finance-tracker) — the finance spin-off that started here.
- [`homelab-bot`](https://github.com/lennontsky/homelab-bot) — 24/7 home-server bot for monitoring, alerts, and homelab commands.
- [`tab-finder`](https://github.com/lennontsky/tab-finder) — local tool to search and open Guitar Pro and TuxGuitar tablatures.

<details>
<summary>Open-source asset credits (CC-BY / CC0)</summary>

All sprites and textures are stored locally under `apps/web/public/effects/` and `apps/web/public/boards/` (full details in [`effects/LICENSE.txt`](apps/web/public/effects/LICENSE.txt) and [`boards/LICENSE.txt`](apps/web/public/boards/LICENSE.txt)). Retro sound effects are synthesized in real time via the Web Audio API.

| Asset | Author | Source | License |
| :--- | :--- | :--- | :--- |
| Pixel Explosion (12 Frames) | Joshua "JRob774" Robertson (`JROB774`) | [OpenGameArt](https://opengameart.org/content/pixel-explosion-12-frames) | CC-BY 3.0 |
| 2d Pixel Explosion (9 & 15 frames) | Justin Dalessandro (`ColdOneK`) | [9 frames](https://opengameart.org/content/2d-pixel-explosion-9-frames) / [15 frames](https://opengameart.org/content/2d-pixel-explosion) | CC-BY 4.0 |
| Pixel Explosion (15 frames) | `CptDrunkBear` | [OpenGameArt](https://opengameart.org/content/pixel-explosion) | CC0 1.0 |
| Explosion effects and more (03 & 21) | `Soluna Software` | [OpenGameArt](https://opengameart.org/content/explosion-effects-and-more) | CC0 1.0 |
| Confetti & Fireworks Spritesheets | `jellyfizh` | [Confetti](https://opengameart.org/content/confetti-effect-spritesheet) / [Fireworks](https://opengameart.org/content/fireworks-effect-spritesheet) | CC0 1.0 |
| Sun, Earth and Moon (`pixel-sun` & `pixel-moon`) | `Umplix` | [OpenGameArt](https://opengameart.org/content/sun-earth-and-moon) | CC0 1.0 |
| Hinoki Planks | `Charlotte Baglioni` | [Poly Haven](https://polyhaven.com/a/hinoki_planks) | CC0 1.0 |
| Raw Plank Wall | `Dimitrios Savva` | [Poly Haven](https://polyhaven.com/a/raw_plank_wall) | CC0 1.0 |

</details>
