# Health Tracker

🇧🇷 Português (BR) | [🇺🇸 English](./README.en.md)

Eu construí o Health Tracker para centralizar a saúde e a rotina aqui de casa sem depender de nuvem cheia de rastreador. Ele roda 24/7 no meu servidor doméstico, 100% local-first, e eu acesso pelo celular via Tailscale sem precisar abrir nenhuma porta no roteador.

https://github.com/user-attachments/assets/8a0374a2-a98c-437d-8036-88f71585875f

*A intensidade dramática que tomar sua Vitamina C merece.*

### O que tem no app

**Saúde & clínico**
- Medicamentos (doses diárias e uso em crise/SOS) e consultas médicas com anexos.
- Registro de sintomas, humor (com integração HumanTrack), sono, ciclo menstrual, substâncias e biometria.
- Múltiplos perfis de família, dependentes e pets com filtro global e ficha clínica individual (`/familia/perfil/:id`).

**Casa & rotina**
- Home personalizável, mural familiar estilo polaroid e registro de atividades.
- Hábitos, rotina diária e calendário unificado com eventos e tags.
- Refeições, receitas e plano alimentar.
- Listas categorizadas (fixáveis na Home) e cultivo de plantas (logs de cuidado, rega e LED em lote).

**Análises & sistema**
- Dashboard com gráficos em `/analytics` e resumo diário.
- Backup e restore pela interface (JSON) e por CLI (`pg_dump` + `uploads`).
- Tema claro/escuro e vitrine interna de componentes em `/design-system`.

**Financeiro:** nasceu aqui dentro e cresceu tanto que virou o repositório separado [`finance-tracker`](https://github.com/lennontsky/finance-tracker).

## Tour visual

**Calendário** — visão unificada de eventos, consultas e tags.

https://github.com/user-attachments/assets/ae4e4ee3-ac94-4fdc-961f-d98e2b7c5381

**Hábitos** — acompanhamento diário com feedback visual ao concluir uma meta.

https://github.com/user-attachments/assets/dc9c3ed9-3353-4792-a463-97b82f7db2f6

**Listas** — checklists categorizados que também podem ser fixados na Home.

![Listas categorizadas no Health Tracker](https://github.com/user-attachments/assets/a35c2076-a7bc-4435-996c-6031a292c92a)

**Ciclo menstrual** — registro e previsão de fases do ciclo por perfil.

https://github.com/user-attachments/assets/93a4e0c6-4969-4b40-86d1-568ae337bccc

**Modo noturno** — troca de tema com arco solar/lunar em pixel art e som 8-bit.

https://github.com/user-attachments/assets/5090415b-f7bc-4392-a2a4-924aad284c6e

**PWA no celular** — instalável na tela inicial e acessível no 4G/5G via Tailscale.

https://github.com/user-attachments/assets/0f4ffcca-632e-419d-9956-7f16f7c67437

**Módulo financeiro** — deu origem ao spin-off [`finance-tracker`](https://github.com/lennontsky/finance-tracker).

https://github.com/user-attachments/assets/4c23b6d4-6fb7-4ef3-852c-fb6898f218db

> **Easter egg:** em `/configuracoes` dá para ligar os **Efeitos Cinematográficos** (vem desligado por padrão). Ele usa sprites locais (`apps/web/public/effects/`) + áudio retrô sintetizado pela Web Audio API para comemorar ações com explosões, confete ou fogos, e respeita `prefers-reduced-motion` automaticamente.

## Como funciona

- **Monorepo `pnpm`:** `packages/shared` (schemas Zod e tipos), `apps/api` (Fastify + Drizzle ORM + Swagger em `/docs`) e `apps/web` (React 18 + Vite PWA + Tailwind + Recharts).
- **PostgreSQL 17:** migrado de SQLite com pipeline ETL idempotente e validação por SHA-256 ([ADR-003](docs/adrs/003-migracao-postgresql.md)).
- **Regras de arquitetura em CI:** `pnpm check:architecture` valida fronteiras entre pacotes, ausência de SDKs externos/telemetria, isolamento por `user_id` e nomenclatura descritiva das migrações.
- **Docker multi-ambiente:** `dev` (`docker-compose.dev.yml`), `staging` (`docker-compose.staging.yml` com Caddy na `:8080`) e `prod` (`docker-compose.yml` com Caddy na `:4242` e container non-root `USER node`).
- **Deploy e testes:** deploy de produção faz backup automático (`pg_dump` + `uploads`) e rollback se o build ou `/api/health` falhar; suíte com 120 arquivos e 743 testes em Vitest + Testing Library.

## Como rodar

Pré-requisitos: Node.js >= 22, `pnpm` e Docker + Docker Compose.

```bash
git clone https://github.com/lennontsky/health-tracker.git
cd health-tracker
pnpm install
cp .env.example .env
pnpm db:up          # PostgreSQL 17 local
pnpm db:migrate     # migrações Drizzle
pnpm db:seed        # opcional: dados fictícios
pnpm dev            # web em :5173, API/Swagger em :3333/docs
```

Atalhos úteis: `pnpm test`, `pnpm check:architecture`, `pnpm staging:up`, `pnpm prod:up`, `pnpm prod:backup`, `pnpm prod:deploy`.

## Roadmap

O que está no radar para as próximas entregas (acompanhe também em [`docs/roadmap.md`](docs/roadmap.md) e nas [Issues](https://github.com/lennontsky/health-tracker/issues)):

- **Notificações locais (PC e celular):** motor próprio de lembretes para remédios (com múltiplos horários), rotina e hábitos, app leve de bandeja no Windows e Web Push no Android via HTTPS local ([#311](https://github.com/lennontsky/health-tracker/issues/311)).
- **Hub da Consulta (`/consultas/:id`):** roteiro pré-consulta em abas, espaço para feedback do médico e documentos da consulta no mesmo lugar ([#304](https://github.com/lennontsky/health-tracker/issues/304)).
- **Galeria das plantas:** ficha individual com timeline de cuidados e comparativo polaroid "Dia 1 vs atual" ([#290](https://github.com/lennontsky/health-tracker/issues/290)).
- **Atalhos rápidos no PWA:** App Shortcuts e deep links (`/?quick=...`) para abrir registros direto do ícone do celular ([#292](https://github.com/lennontsky/health-tracker/issues/292)).
- **Mais controle na rotina:** aba dedicada de atividade física ([#160](https://github.com/lennontsky/health-tracker/issues/160)), eventos públicos/privados na agenda da família ([#214](https://github.com/lennontsky/health-tracker/issues/214)) e reordenação manual nas listas ([#149](https://github.com/lennontsky/health-tracker/issues/149)).

## Documentação e projetos irmãos

- [Infraestrutura, Tailscale e Backup](docs/infra.md)
- [Deploy Zero-RCE (Private Ops Runner)](docs/guides/deploy-prod-runner.md)
- [Migração para servidor doméstico 24/7](docs/guides/home-server-migration.md)
- [ADRs (`docs/adrs/`)](docs/adrs/): [ADR-001](docs/adrs/001-filtro-global-subject.md), [ADR-002](docs/adrs/002-calendario-e-sistema-de-tags.md), [ADR-003](docs/adrs/003-migracao-postgresql.md)

Projetos irmãos que rodam junto no mesmo servidor:
- [`finance-tracker`](https://github.com/lennontsky/finance-tracker) — spin-off financeiro que saiu daqui.
- [`homelab-bot`](https://github.com/lennontsky/homelab-bot) — bot do servidor doméstico para monitoramento, alertas e comandos no homelab.
- [`tab-finder`](https://github.com/lennontsky/tab-finder) — ferramenta local para buscar e abrir tablaturas Guitar Pro e TuxGuitar.

<details>
<summary>Créditos de assets open-source (CC-BY / CC0)</summary>

Todos os sprites e texturas ficam versionados localmente em `apps/web/public/effects/` e `apps/web/public/boards/` (detalhes completos em [`effects/LICENSE.txt`](apps/web/public/effects/LICENSE.txt) e [`boards/LICENSE.txt`](apps/web/public/boards/LICENSE.txt)). Os sons retrô são sintetizados em tempo real via Web Audio API.

| Asset | Autor | Fonte | Licença |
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
