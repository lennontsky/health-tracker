# Health Tracker

**🇺🇸 English** | [🇧🇷 Português (BR)](README.pt-BR.md)

> *A self-hosted, local-first family app that tracks medications, habits, appointments, and plants without selling your data — with the dramatic intensity that drinking water deserves.* 💥

https://github.com/user-attachments/assets/8a0374a2-a98c-437d-8036-88f71585875f

*The dramatic intensity that taking your Vitamin C deserves. 💥*

---

## 🎯 Why Does This Exist?

We got tired of scattering medications in one app, sleep logs in another, medical appointments in lost PDFs, and plant watering schedules in our heads — all while handing family health data to ad-packed clouds.

**Health Tracker** was built to run **24/7 on a home server**, 100% **local-first**, reachable from our phones via **Tailscale** with zero open router ports — and, as a bonus, rewarding everyday wins with totally optional Michael Bay–style pixel explosions.

---

## 🎬 Visual Tour — Everyday Action Scenes

### 🌙 Dark Mode & Celestial Day/Night Arc
*The pixel-art Sun sets and the Moon rises with an 8-bit chime. Because flipping a switch deserves cinematography too.*

https://github.com/user-attachments/assets/5090415b-f7bc-4392-a2a4-924aad284c6e

### 📱 Mobile PWA Mode (over Tailscale)
*Installable on the phone home screen and ready over 4G/5G without exposing a single port to the internet.*

https://github.com/user-attachments/assets/0f4ffcca-632e-419d-9956-7f16f7c67437

### 💸 Finance Module (Spun off → [`finance-tracker`](https://github.com/lennontsky/finance-tracker))
*Bill paid. No survivors. 💥 The finance module grew so big it earned its own sister repository!*

https://github.com/user-attachments/assets/4c23b6d4-6fb7-4ef3-852c-fb6898f218db

---

## 🥚 Easter Egg: 🎬 Cinematic Effects

Want to turn checking off a habit or taking a pill into an action movie scene? Head to **`/configuracoes`** and toggle on **"🎬 Efeitos Cinematográficos"** (it ships **disabled by default**, like a proper Easter Egg!):

- **3 visual styles:**
  - **Themed:** confetti on meds and appointments, retro RPG *Level Up* on habits, fireworks at 100%, water/leaf bursts on plants, and massive explosions on bills/lists.
  - **Michael Bay Total 💥:** 6 randomized fullscreen pixel explosions with screen flash and rotation on every win.
  - **Party / New Year Total 🎆:** alternates colorful confetti and fireworks for everything.
- **Celestial Day ↔ Night Arc ☀️🌙:** pixel-art Sun and Moon sprites, sky veil, and twinkling stars/sun motes when switching themes.
- **Optional extras:** pixel-art cursor sparkles ✨ (desktop `pointer: fine`), brief screen shake, and 8-bit sound effects synthesized locally via the **Web Audio API**.
- **Accessibility first:** automatically honors `prefers-reduced-motion: reduce`.
- **100% local:** stored strictly in device `localStorage`, with all sprites served locally from `apps/web/public/effects/` (zero external CDNs).

---

## 🧠 Under the Hood (Serious Engineering)

The presentation is playful, while the architecture is built like production software:

```mermaid
flowchart TB
    subgraph Monorepo["pnpm Monorepo"]
        Shared["packages/shared (Zod Schemas & Types)"]
        Web["apps/web (React 18 + Vite PWA + Tailwind + Recharts)"]
        API["apps/api (Fastify + Drizzle ORM + OpenAPI/Swagger)"]
        Web --> Shared
        API --> Shared
    end

    subgraph DataLayer["Data & Migration Pipeline (ADR-003)"]
        PG[("PostgreSQL 17 (postgres:17-alpine)")]
        Uploads["Persistent Media Volumes (uploads/)"]
        ETL["ETL Pipeline (SQLite -> PostgreSQL + SHA-256 Checksum)"]
        API --> PG
        API --> Uploads
        ETL -.->|"Cutover Migration"| PG
    end

    subgraph Environments["Multi-Environment Docker Stack"]
        Dev["docker-compose.dev.yml (Hot-reload :5173 / :3333)"]
        Staging["docker-compose.staging.yml (Caddy :8080 + isolated DB)"]
        Prod["docker-compose.yml (Caddy :4242 + non-root USER node + HEALTHCHECK)"]
    end

    subgraph CICD["Zero-RCE CI/CD & Local Auto-Deploy"]
        WF_CI["ci.yml (ubuntu-latest: arch check, build, Vitest)"]
        WF_Clean["cleanup-branch.yml (ubuntu-latest: auto-delete merged)"]
        WF_Rel["release-changelog.yml (ubuntu-latest: SemVer + CHANGELOG)"]
        WF_Deploy["deploy-prod.yml (ubuntu-latest, env: production)"]
        OpsRepo["Private Ops Repo (repository_dispatch -> Self-Hosted Runner)"]
        Systemd["Local systemd timer (pull-based, zero cost)"]
        WF_CI -->|"push main + success"| WF_Deploy
        WF_Deploy -->|"OPS_DISPATCH_TOKEN"| OpsRepo
        Systemd -.->|"git fetch + deploy"| Prod
    end

    subgraph Tooling["Engineering Tooling & Governance"]
        ADRs["docs/adrs/ (ADR-001 to ADR-003)"]
        Arch["scripts/check-architecture.mjs"]
        Backup["scripts/prod-backup-restore.mjs (3-2-1 Backup)"]
        Deploy["scripts/deploy-prod.mjs (Healthcheck + Auto-Rollback)"]
    end

    WF_CI -.-> Arch
    OpsRepo -.-> Deploy
    Deploy --> Backup
    Deploy --> Prod
```

### Key Engineering Highlights
- **Monorepo Boundaries Enforced in CI:** `pnpm check:architecture` enforces package isolation (`packages/shared`, `apps/api`, `apps/web`), zero remote telemetry/cloud SDKs, multi-tenant `user_id` isolation, and descriptive Drizzle migrations.
- **PostgreSQL 17 + Drizzle ORM ([ADR-003](docs/adrs/003-migracao-postgresql.md)):** migrated from SQLite via an idempotent **SQLite → PostgreSQL ETL pipeline** (`pnpm db:etl`) with cross-validation and SHA-256 verification.
- **Zero-RCE CI/CD Architecture:** zero self-hosted runners attached to the public repository! Public workflows run exclusively on ephemeral `ubuntu-latest` runners with minimal `permissions:`, `environment: production` locked to `main`, and decoupled deploys via `repository_dispatch` to a private ops repo (plus a pull-based `systemd timer` option for zero-cost local auto-deploy).
- **Container Hardening:** multi-stage `Dockerfile` running as non-root `USER node` with native Node 22 `HEALTHCHECK`, and fail-fast credentials in `docker-compose.yml` (`${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}`).
- **Automated Test Suite:** **120 test files / 743 passing tests** using Vitest + Testing Library.
- **3-2-1 Backups & Auto-Rollback:** atomic `pg_dump -Fc` dumps + `uploads.tar.gz` archives with rotation and automatic rollback if builds or `/api/health` fail.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, VitePWA, Tailwind CSS (Light/Dark), TanStack Query, Recharts |
| **Backend** | Fastify, TypeScript, Drizzle ORM, Swagger/OpenAPI (`/docs`), CORS restricted by `WEB_ORIGIN` |
| **Database** | PostgreSQL 17 (`postgres:17-alpine`) |
| **Validation** | Zod schemas & shared types in `packages/shared` |
| **Testing** | Vitest + Testing Library + Coverage |
| **Infrastructure** | Docker, Docker Compose, Caddy reverse proxy, Tailscale (MagicDNS) |
| **CI/CD** | GitHub Actions (`ubuntu-latest`), decoupled private ops dispatch & local `systemd timer` |

---

## 🚀 Getting Started (3 Minutes)

### Prerequisites
- Node.js >= 22
- `pnpm` (`corepack enable` or `npm i -g pnpm`)
- Docker & Docker Compose

### Local Development
```bash
git clone https://github.com/lennontsky/health-tracker.git
cd health-tracker
pnpm install
cp .env.example .env
pnpm db:up          # Start local PostgreSQL 17
pnpm db:migrate     # Apply Drizzle migrations
pnpm db:seed        # Optional: seed fictional family profiles (apps/api/src/db/seed.config.ts)
pnpm dev            # Web on :5173 and API/Swagger on :3333/docs
```

### Local Staging (`docker-compose.staging.yml` — port `8080`)
```bash
pnpm staging:up          # Build and start staging with an isolated DB
pnpm staging:sync-data   # Optional: copy latest prod backup into staging
pnpm staging:logs        # Tail container logs
pnpm staging:down        # Stop staging stack
```

### Local Production (`docker-compose.yml` — port `4242`)
> **Important:** production enforces fail-fast secrets. Set a strong `POSTGRES_PASSWORD` in `.env` before starting.

```bash
pnpm prod:up       # Build & start production (USER node + HEALTHCHECK)
pnpm prod:deploy   # Pull main, backup DB + uploads, rebuild, healthcheck, auto-rollback
pnpm prod:backup   # Create PostgreSQL .dump + uploads.tar.gz (+ optional 3-2-1 mirror)
pnpm prod:restore  # Restore latest backup + uploads archive
pnpm prod:down     # Stop production containers
```

---

## 📜 Scripts & Documentation

| Command | Purpose |
| :--- | :--- |
| `pnpm check:architecture` | Audits monorepo boundaries, local-first compliance, `user_id` isolation & migration naming |
| `pnpm build` | Builds `packages/shared`, `apps/api`, and `apps/web` |
| `pnpm test` | Runs Vitest unit tests with coverage |
| `pnpm db:etl` | Runs the `SQLite -> PostgreSQL 17` ETL migration tool |
| `pnpm release:changelog` | Calculates SemVer bump and updates `CHANGELOG.md` |

- [Infrastructure, Tailscale & Backup Guide](docs/infra.md)
- [Zero-RCE Private Ops Runner Guide](docs/guides/deploy-prod-runner.md)
- [24/7 Home Server Migration Guide](docs/guides/home-server-migration.md)
- [ADRs (`docs/adrs/`)](docs/adrs/): [ADR-001](docs/adrs/001-filtro-global-subject.md) • [ADR-002](docs/adrs/002-calendario-e-sistema-de-tags.md) • [ADR-003](docs/adrs/003-migracao-postgresql.md)

---

## 🎨 Credits & Open Source Assets

All sprites and visual textures are **100% open-source** and served locally from `apps/web/public/effects/` and `apps/web/public/boards/` (full details in [`effects/LICENSE.txt`](apps/web/public/effects/LICENSE.txt) and [`boards/LICENSE.txt`](apps/web/public/boards/LICENSE.txt)):

| Asset | Author | Source | License |
| :--- | :--- | :--- | :--- |
| **Pixel Explosion (12 Frames)** | Joshua "JRob774" Robertson (`JROB774`) | [OpenGameArt](https://opengameart.org/content/pixel-explosion-12-frames) | CC-BY 3.0 |
| **2d Pixel Explosion (9 & 15 frames)** | Justin Dalessandro (`ColdOneK`) | [9 frames](https://opengameart.org/content/2d-pixel-explosion-9-frames) / [15 frames](https://opengameart.org/content/2d-pixel-explosion) | CC-BY 4.0 |
| **Pixel Explosion (15 frames)** | `CptDrunkBear` | [OpenGameArt](https://opengameart.org/content/pixel-explosion) | CC0 1.0 |
| **Explosion effects and more (03 & 21)** | `Soluna Software` | [OpenGameArt](https://opengameart.org/content/explosion-effects-and-more) | CC0 1.0 |
| **Confetti & Fireworks Spritesheets** | `jellyfizh` | [Confetti](https://opengameart.org/content/confetti-effect-spritesheet) / [Fireworks](https://opengameart.org/content/fireworks-effect-spritesheet) | CC0 1.0 |
| **Sun, Earth and Moon (`pixel-sun` & `pixel-moon`)** | `Umplix` | [OpenGameArt](https://opengameart.org/content/sun-earth-and-moon) | CC0 1.0 |
| **Hinoki Planks** | `Charlotte Baglioni` | [Poly Haven](https://polyhaven.com/a/hinoki_planks) | CC0 1.0 |
| **Raw Plank Wall** | `Dimitrios Savva` | [Poly Haven](https://polyhaven.com/a/raw_plank_wall) | CC0 1.0 |

*(Retro sound effects are synthesized locally in real time via the Web Audio API — zero proprietary audio files.)*

---

## 🌌 Self-Hosted Universe (Sister Projects)

- 💸 **[finance-tracker](https://github.com/lennontsky/finance-tracker)** — *The finance spin-off where every paid bill and reached goal gets the pyrotechnic respect it deserves.*
- 🤖 **[homolab_bot](https://github.com/lennontsky/homolab_bot)** — *The 24/7 home-server butler bot that monitors, alerts, and runs homelab commands.*
- 🔎 **[tabs-finder](https://github.com/lennontsky/tabs-finder)** — *Because nobody deserves to hunt for something important in the middle of chaos.*

---

## 🛡️ Contribution Rules

- Follow **Conventional Commits** (`feat(scope): ...`, `fix(scope): ...`).
- Branch naming: `<type>/issue-<number>/<short-name>`.
- Every Pull Request targeting `main` must reference its associated issue (`Closes #<number>`).
