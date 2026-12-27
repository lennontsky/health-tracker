# Health Tracker

**English** | [Português (BR)](README.pt-BR.md)

A **local-first, privacy-focused Progressive Web App (PWA)** for tracking family health, mood, medications, symptoms, sleep, meals, medical appointments, routines, habits, plants, calendar events, and shared finances — built with zero cloud lock-in and zero external telemetry.

> **Note:** The finance module has moved to its own standalone app: [**Finance Tracker**](https://github.com/lennontsky/finance-tracker).

---

## Architecture Overview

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

    subgraph CICD["Zero-RCE GitHub Actions CI/CD (4 Workflows)"]
        WF_CI["ci.yml (ubuntu-latest: arch check, build, Vitest)"]
        WF_Clean["cleanup-branch.yml (ubuntu-latest: auto-delete merged)"]
        WF_Rel["release-changelog.yml (ubuntu-latest: SemVer + CHANGELOG)"]
        WF_Deploy["deploy-prod.yml (ubuntu-latest, env: production)"]
        OpsRepo["Private Ops Repo (repository_dispatch -> Self-Hosted Runner)"]
        WF_CI -->|"push main + success"| WF_Deploy
        WF_Deploy -->|"OPS_DISPATCH_TOKEN"| OpsRepo
    end

    subgraph Tooling["Engineering Tooling & Governance"]
        ADRs["docs/adrs/ (ADR-001 to ADR-003)"]
        Arch["scripts/check-architecture.mjs"]
        Backup["scripts/prod-backup-restore.mjs (3-2-1 Backup)"]
        Deploy["scripts/deploy-prod.mjs (Healthcheck + Auto-Rollback)"]
        Changelog["scripts/generate-changelog.mjs"]
    end

    WF_CI -.-> Arch
    OpsRepo -.-> Deploy
    Deploy --> Backup
    Deploy --> Prod
```

---

## Key Engineering Highlights

- **Strict Monorepo Boundaries:** Enforced automatically in CI via `scripts/check-architecture.mjs` (`pnpm check:architecture`), verifying package isolation (`packages/shared`, `apps/api`, `apps/web`), zero remote telemetry SDKs, multi-tenant `user_id` isolation, and descriptive Drizzle migrations.
- **PostgreSQL 17 + Drizzle ORM (ADR-003):** Migrated from SQLite to PostgreSQL 17 for concurrent multi-member writes, native UUID/JSONB typing, and atomic `pg_dump` / `pg_restore` backups, including an idempotent **SQLite → PostgreSQL ETL pipeline** (`pnpm db:etl`) with cross-validation and SHA-256 verification.
- **Zero-RCE CI/CD Architecture:** All public workflows run exclusively on ephemeral GitHub-hosted `ubuntu-latest` runners with minimal `permissions:`. Production deployment (`deploy-prod.yml`) dispatches a `repository_dispatch` event guarded by `environment: production` and strict `event == 'push'` / `head_repository` checks to a **private ops repository** where the home-server self-hosted runner resides.
- **Container Hardening:** Multi-stage `Dockerfile` executes as non-root `USER node` with a native Node 22 `HEALTHCHECK`. Production `docker-compose.yml` enforces fail-fast credentials (`${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}`) with no weak defaults.
- **Multi-Environment Docker:** Isolated stacks for **Development** (`docker-compose.dev.yml`), **Staging** (`docker-compose.staging.yml` with `pnpm staging:sync-data`), and **Production** (`docker-compose.yml` behind Caddy reverse proxy).
- **Automated Releases & Rollbacks:** Conventional Commit SemVer calculation (`scripts/generate-changelog.mjs`) plus automated pre-deploy backups and rollback on build or `/api/health` failure (`scripts/deploy-prod.mjs`).
- **Private Remote Access:** Designed to run over a zero-port-forwarding **Tailscale + MagicDNS** mesh network.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, VitePWA, Tailwind CSS (Light/Dark), TanStack Query, Recharts |
| **Backend** | Fastify, TypeScript, Drizzle ORM, Swagger/OpenAPI (`/docs`), CORS restricted by `WEB_ORIGIN` |
| **Database** | PostgreSQL 17 (`postgres:17-alpine`) |
| **Validation** | Zod schemas & shared types in `packages/shared` |
| **Testing** | Vitest + Testing Library + Coverage |
| **Infrastructure** | Docker, Docker Compose, Caddy reverse proxy, Tailscale (MagicDNS) |
| **CI/CD** | GitHub Actions (`ubuntu-latest`), decoupled private ops dispatch |

---

## Getting Started (Local Development)

### Prerequisites
- Node.js >= 22
- pnpm (`npm i -g pnpm` or `corepack enable`)
- Docker & Docker Compose

### Setup
1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/lennontsky/health-tracker.git
   cd health-tracker
   pnpm install
   ```
2. Copy the example environment file (dev defaults are included):
   ```bash
   cp .env.example .env
   ```
3. Start the local PostgreSQL 17 container:
   ```bash
   pnpm db:up
   ```
4. Apply migrations and optionally seed sample family profiles (editable in `apps/api/src/db/seed.config.ts`):
   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```
5. Start API and Web dev servers in parallel:
   ```bash
   pnpm dev
   ```
   - **Web PWA:** `http://localhost:5173`
   - **API & Swagger Docs:** `http://localhost:3333/docs`

---

## Environments: Staging & Production

### Local Staging (`docker-compose.staging.yml`)
Test any feature branch in production-like containers on port **8080** with an isolated PostgreSQL 17 database (`health_tracker_staging` / `pgdata_staging`):
```bash
pnpm staging:up          # Build and start staging
pnpm staging:sync-data   # Optional: copy latest prod backup into staging
pnpm staging:logs        # Tail container logs
pnpm staging:down        # Stop staging stack
```

### Local Production (`docker-compose.yml`)
Runs behind Caddy on port **4242** (configurable via `PROD_PORT`) as non-root `USER node` with container `HEALTHCHECK`.

> **Important:** Production enforces fail-fast secrets. Set a strong `POSTGRES_PASSWORD` in your `.env` file before starting.

```bash
pnpm prod:up             # Build & start production stack
pnpm prod:deploy         # Pull main, backup DB + uploads, rebuild, healthcheck, auto-rollback
pnpm prod:backup         # Create PostgreSQL .dump + uploads.tar.gz (+ optional 3-2-1 mirror)
pnpm prod:restore        # Restore latest backup + uploads archive
pnpm prod:down           # Stop production containers
```

---

## Automation Scripts & Verification

| Command | Purpose |
| :--- | :--- |
| `pnpm check:architecture` | Audits monorepo boundaries, local-first compliance, `user_id` isolation & migration naming |
| `pnpm build` | Builds `packages/shared`, `apps/api`, and `apps/web` |
| `pnpm test` | Runs Vitest unit tests with coverage across the monorepo |
| `pnpm db:etl` | Runs the `SQLite -> PostgreSQL 17` ETL migration tool |
| `pnpm release:changelog` | Calculates SemVer bump and prepends release notes to `CHANGELOG.md` |

---

## Documentation

- [Infrastructure, Tailscale & Backup Guide](docs/infra.md)
- [Zero-RCE Private Ops Runner Guide](docs/guides/deploy-prod-runner.md)
- [24/7 Home Server Migration Guide](docs/guides/home-server-migration.md)
- [Architecture Decision Records (`docs/adrs/`)](docs/adrs/)
  - [ADR-001: Global Subject Filter](docs/adrs/001-filtro-global-subject.md)
  - [ADR-002: Calendar & Tag System](docs/adrs/002-calendario-e-sistema-de-tags.md)
  - [ADR-003: Migration from SQLite to PostgreSQL 17](docs/adrs/003-migracao-postgresql.md)

---

## Contribution Rules

- Follow **Conventional Commits** (`feat(scope): ...`, `fix(scope): ...`).
- Branch naming: `<type>/issue-<number>/<short-name>` (e.g., `feat/issue-42/appointments-attachments`).
- Every Pull Request targeting `main` must reference its associated issue (`Closes #<number>`).

---

## AI Agent Skills

Custom agent workflows in `.agents/skills/` standardize issue triage, refinement, implementation, architecture validation, and deployment (`bug-to-backlog`, `idea-to-backlog`, `refine-issue`, `develop-issue`, `address-feedback`, `validate-architecture`, `deploy-prod`).

---

## Open Source Credits

- **Pixel Explosion (12 Frames)** by **Joshua "JRob774" Robertson (`JROB774`)** — [OpenGameArt](https://opengameart.org/content/pixel-explosion-12-frames) (**CC-BY 3.0**).
- **2d Pixel Explosion (15 & 9 Frames)** by **Justin Dalessandro (`ColdOneK`)** — [15 frames](https://opengameart.org/content/2d-pixel-explosion) / [9 frames](https://opengameart.org/content/2d-pixel-explosion-9-frames) (**CC-BY 4.0**).
- **Pixel Explosion (15 Frames)** by **`CptDrunkBear`** — [OpenGameArt](https://opengameart.org/content/pixel-explosion) (**CC0 1.0**).
- **Explosion Effects (`Explosion03` & `Explosion21`)** by **Soluna Software** — [OpenGameArt](https://opengameart.org/content/explosion-effects-and-more) (**CC0 1.0**).
- **Confetti Effect Spritesheet** & **Fireworks Effect Spritesheet** by **jellyfizh** — [Confetti](https://opengameart.org/content/confetti-effect-spritesheet) / [Fireworks](https://opengameart.org/content/fireworks-effect-spritesheet) (**CC0 1.0**).
- **Wooden Planks** by **SpriteAttack** — [OpenGameArt](https://opengameart.org/content/wooden-planks) (**CC0 1.0**).
- **Wooden Planks** by **SpriteAttack** — [OpenGameArt](https://opengameart.org/content/wooden-planks) (**CC0 1.0**).
