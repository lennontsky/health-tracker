# Health Tracker

[English](README.md) | **Português (BR)**

Um PWA **local-first e focado em privacidade** para acompanhamento familiar de humor, medicamentos, sintomas, sono, refeições, consultas médicas, rotinas, hábitos, plantas, calendário e finanças compartilhadas — sem dependência de nuvem de terceiros e sem telemetria externa.

> **Nota:** O módulo financeiro ganhou casa própria como um app stand-alone em [**Finance Tracker**](https://github.com/lennontsky/finance-tracker).

---

## 🚀 Arquitetura & Stack

Este projeto é um monorepo usando `pnpm workspaces` contendo:
- **`apps/api`**: Back-end com [Fastify](https://fastify.dev/), [PostgreSQL 17](https://www.postgresql.org/) e [Drizzle ORM](https://orm.drizzle.team/) (conforme [ADR-003](docs/adrs/003-migracao-postgresql.md)), com documentação OpenAPI/Swagger em `/docs`.
- **`apps/web`**: Front-end com [React 18](https://react.dev/), [Vite](https://vitejs.dev/) + [VitePWA](https://vite-pwa-org.netlify.app/), [Tailwind CSS](https://tailwindcss.com/) (Modo Claro/Escuro) e [Recharts](https://recharts.org/).
- **`packages/shared`**: Tipagens e esquemas [Zod](https://zod.dev/) compartilhados entre front-end e back-end.

> **Segurança de CI/CD (Zero-RCE):** Todos os workflows públicos (`.github/workflows/ci.yml`, `cleanup-branch.yml`, `release-changelog.yml` e `deploy-prod.yml`) rodam em `ubuntu-latest` com permissões mínimas. O deploy automático no servidor doméstico é disparado via `repository_dispatch` para um **repositório privado de operações** (`health-tracker-ops`), onde o self-hosted runner fica isolado. Veja [`docs/guides/deploy-prod-runner.md`](docs/guides/deploy-prod-runner.md).

---

## 📦 Como Rodar Localmente

### Pré-requisitos
- Node.js >= 22
- pnpm (`npm i -g pnpm` ou `corepack enable`)
- Docker e Docker Compose

### Instalação
1. Clone o repositório e instale as dependências:
   ```bash
   git clone https://github.com/lennontsky/health-tracker.git
   cd health-tracker
   pnpm install
   ```
2. Copie o arquivo de ambiente (com defaults apenas para desenvolvimento local):
   ```bash
   cp .env.example .env
   ```
3. Suba o banco **PostgreSQL 17** local:
   ```bash
   pnpm db:up
   ```
4. Configure os perfis iniciais em `apps/api/src/db/seed.config.ts` e execute migrações e seed:
   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```
5. Inicie o modo de desenvolvimento:
   ```bash
   pnpm dev
   ```
   - API + Swagger em `http://localhost:3333/docs`
   - Front-end PWA em `http://localhost:5173`

---

## 🌍 Ambientes Docker (Dev, Staging & Produção)

### Desenvolvimento (`docker-compose.dev.yml`)
Ideal para programar com hot-reload (Web na porta `5173`, API na porta `3333`, PostgreSQL 17 em `127.0.0.1:5432`).

### Homologação Local / Staging (`docker-compose.staging.yml`)
Replica exatamente produção em contêineres isolados na porta **8080** com banco `health_tracker_staging`:
```bash
pnpm staging:up
pnpm staging:sync-data   # opcional: espelhar backup de produção
pnpm staging:logs
pnpm staging:down
```

### Produção Local (`docker-compose.yml`)
Roda atrás do Caddy reverse proxy na porta **4242** (configurável via `PROD_PORT`), com imagem Docker rodando como usuário **non-root (`USER node`)**, **`HEALTHCHECK` nativo** e credenciais **fail-fast** (`POSTGRES_PASSWORD` obrigatório no `.env`).

```bash
pnpm prod:up       # Compila e sobe os containers
pnpm prod:deploy   # Atualiza main, faz backup (PostgreSQL + uploads), rebuild, healthcheck e rollback automático
pnpm prod:backup   # Gera dump PostgreSQL (.dump) + uploads.tar.gz (+ espelho 3-2-1 opcional)
pnpm prod:restore  # Restaura o backup mais recente + pasta de uploads
pnpm prod:down     # Para os containers de produção
```

---

## 🔒 Acesso Remoto Seguro (Tailscale & MagicDNS)

1. Instale o **Tailscale** no servidor doméstico e no smartphone, na mesma conta (Tailnet).
2. Ative o **MagicDNS** no painel administrativo do Tailscale.
3. Acesse de qualquer lugar via `http://home-server:4242` (sem expor portas no roteador).

> Veja o guia completo em [`docs/infra.md`](docs/infra.md) e [`docs/guides/home-server-migration.md`](docs/guides/home-server-migration.md).

---

## 🛡️ Regras de Contribuição & Validação

- Conventional Commits (`feat(modulo): ...`, `fix(modulo): ...`).
- Branches semânticas: `<tipo>/issue-<numero>/<nome-da-branch>`.
- Todo Pull Request para `main` deve referenciar sua issue (`Closes #<numero>`).
- Validações principais: `pnpm check:architecture`, `pnpm build` e `pnpm test`.

---

## 🤖 Agent Skills

Skills customizadas em `.agents/skills/` padronizam o fluxo autônomo do projeto: `bug-to-backlog`, `idea-to-backlog`, `refine-issue`, `develop-issue`, `address-feedback`, `validate-architecture` e `deploy-prod`.

---

## 🎨 Créditos Open Source

- **Pixel Explosion (12 Frames)** por **Joshua "JRob774" Robertson (`JROB774`)** — [OpenGameArt](https://opengameart.org/content/pixel-explosion-12-frames) (licença **CC-BY 3.0**).
- **2d Pixel Explosion (15 & 9 Frames)** por **Justin Dalessandro (`ColdOneK`)** — [15 frames](https://opengameart.org/content/2d-pixel-explosion) / [9 frames](https://opengameart.org/content/2d-pixel-explosion-9-frames) (licença **CC-BY 4.0**).
- **Pixel Explosion (15 Frames)** por **`CptDrunkBear`** — [OpenGameArt](https://opengameart.org/content/pixel-explosion) (licença **CC0 1.0**).
- **Explosion Effects (`Explosion03` & `Explosion21`)** por **Soluna Software** — [OpenGameArt](https://opengameart.org/content/explosion-effects-and-more) (licença **CC0 1.0**).
- **Confetti Effect Spritesheet** & **Fireworks Effect Spritesheet** por **jellyfizh** — [Confetti](https://opengameart.org/content/confetti-effect-spritesheet) / [Fireworks](https://opengameart.org/content/fireworks-effect-spritesheet) (licença **CC0 1.0**).
- **Wooden Planks** por **SpriteAttack** — [OpenGameArt](https://opengameart.org/content/wooden-planks) (licença **CC0 1.0**).
- **Wooden Planks** por **SpriteAttack** — [OpenGameArt](https://opengameart.org/content/wooden-planks) (licença **CC0 1.0**).
