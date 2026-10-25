# Health Tracker

Um PWA para acompanhamento local e privado de humor, medicamentos, sintomas, sono, refeições, consultas médicas e calendário de compromissos com suporte a múltiplos membros e dependentes.

## 🚀 Arquitetura & Stack

Este projeto é um monorepo usando `pnpm workspaces` contendo:
- **`apps/api`**: Back-end com [Fastify](https://fastify.dev/), [Better SQLite3](https://github.com/WiseLibs/better-sqlite3) e [Drizzle ORM](https://orm.drizzle.team/).
- **`apps/web`**: Front-end com [React](https://react.dev/), [Vite](https://vitejs.dev/) + [VitePWA](https://vite-pwa-org.netlify.app/), [Tailwind CSS](https://tailwindcss.com/) com suporte nativo a Modo Claro/Escuro (Night Mode) e [Recharts](https://recharts.org/) para visualizações.
- **`packages/shared`**: Tipagens e esquemas [Zod](https://zod.dev/) compartilhados entre o front-end e o back-end para manter integridade ponta a ponta.

## 📦 Como Rodar Localmente

### Pré-requisitos
- Node.js >= 22
- pnpm instalado (`npm i -g pnpm`)

### Instalação
1. Clone o repositório.
2. Instale as dependências:
   ```bash
   pnpm install
   ```
3. Configure os perfis iniciais da sua família no arquivo `apps/api/src/db/seed.config.ts` (ex: adicionando parceiro(a), filhos, pets). Em seguida, crie e popule o banco de dados inicial (SQLite):
   ```bash
   pnpm db:generate
   pnpm db:migrate
   pnpm db:seed
   ```
   > **Dica**: Estes comandos são atalhos configurados no `package.json` da raiz que redirecionam para o projeto da API (`apps/api`). Você não precisa entrar na pasta da API para rodar as migrações!

### Iniciando o Modo de Desenvolvimento
```bash
pnpm dev
```
Isso iniciará:
- A API na porta `3333` (com Swagger disponível em `http://localhost:3333/docs`)
- O Vite na porta `5173`
- Ao final, o terminal exibirá as URLs para acessar o PWA no celular usando a mesma rede Wi-Fi ou pelo endereço mDNS dinâmico.

## 🌍 Ambientes de Execução: Desenvolvimento vs. Produção Local

### Ambiente de Desenvolvimento (Hot-reload)
Ideal para programar e testar alterações rapidamente.
- O Front-end roda na porta **5173** (com fallback caso ocupada).
- A API roda na porta **3333**.
- **Como iniciar:**
  ```bash
  pnpm dev
  ```
  Isso levantará os servidores e exibirá no terminal as URLs para acesso via celular ou computador.

### Ambiente de Produção Local (Docker)
Ideal para rodar a aplicação em casa de forma definitiva (ex: Raspberry Pi, NAS ou servidor doméstico), servindo a versão já compilada (mais rápida e leve).
- A aplicação toda roda na porta padrão **80** (gerenciada via Caddy reverse proxy no Docker Compose).
- O banco de dados utilizado é o **SQLite**. O SQLite é um banco de dados poderoso mas muito simples: ele é baseado em arquivo, não exigindo que você rode uma instância de banco de dados separada (como PostgreSQL ou MySQL) nem que configure usuários/senhas. 
- **Persistência Segura:** Em produção, os dados da aplicação e o banco SQLite ficam salvos num "Volume" mapeado na sua máquina (na pasta `./data/sqlite`). Isso garante que os dados não sejam perdidos caso o container do Docker reinicie ou seja atualizado!
- **Como iniciar:**
  ```bash
  pnpm prod:up
  ```
  O aplicativo estará disponível em `http://localhost` (ou IP da máquina na rede local: `http://<ip-do-servidor>`).

- **Como parar:**
  ```bash
  pnpm prod:down
  ```

- **Como atualizar a produção com a `main` em 1 comando (`prod:deploy`):**
  ```bash
  pnpm prod:deploy
  ```
  *(ou `bash scripts/deploy-prod.sh` no Git Bash)*
  Mesmo rodando de dentro da pasta de desenvolvimento (`~/dev/pessoal/health-tracker`), o script:
  1. Verifica se o **Docker Desktop** está rodando (e o inicia automaticamente se estiver fechado).
  2. Acessa o diretório de produção (`C:\Users\clara\dev\pessoal\prod\health-tracker`, configurável via `HT_PROD_DIR`) e atualiza a branch `main` (`git pull --ff-only origin main`).
  3. Faz backup preventivo automático do banco SQLite em `data/backups/` (mantendo os últimos 5 backups).
  4. Executa `docker compose down` + `docker compose up -d --build` e exibe o banner com os IPs de acesso na rede local.

### Ambiente de Homologação Local (Staging Pré-Merge)
Ideal para testar qualquer branch local antes de abrir PR ou mergear na `main`, rodando em contêineres Docker idênticos a produção sem interferir na produção ativa:
- Roda na porta **8080** (via Caddy reverse proxy) e com banco PostgreSQL 17 isolado (`health_tracker_staging` / `pgdata_staging`).
- **Como iniciar:**
  ```bash
  pnpm staging:up
  ```
  Disponível em `http://localhost:8080` (ou `http://<ip-da-maquina>:8080` no celular pelo mesmo Wi-Fi).
- **Como sincronizar dados reais de produção para teste (opcional):**
  ```bash
  pnpm staging:sync-data
  ```
- **Como ver logs e parar:**
  ```bash
  pnpm staging:logs
  pnpm staging:down
  ```

## 🔒 Acesso Remoto Seguro (Tailscale & MagicDNS)

Para acessar o **Health Tracker** fora de casa (no 4G/5G ou Wi-Fi externo) com segurança total e sem expor portas na internet:

1. **Instale o Tailscale** no computador/servidor hospedeiro e no seu smartphone.
2. **Autentique ambos os dispositivos** na mesma conta (Tailnet).
3. **Ative o MagicDNS** no painel de administração do Tailscale.
4. Acesse pelo celular ou navegador usando o hostname (ex: `http://sistema-zinho`).

> 📖 Para ver o guia completo de instalação do Tailscale e como trocar o hostname no futuro, acesse o guia de infraestrutura em [`docs/infra.md`](docs/infra.md).

## 💾 Backup e Migração do Banco de Dados (SQLite)

Os dados da sua família ficam salvos com segurança em um arquivo local no caminho `./data/sqlite/health-tracker.db`.

- **Backup Automático no Deploy:** Sempre que você roda `pnpm prod:deploy`, um backup com timestamp é criado automaticamente em `./data/backups/` (mantendo as 5 versões mais recentes).
- **Backup Manual:** Basta copiar a pasta `./data/sqlite` para um pendrive, HD externo ou serviço de nuvem privada.
- **Restauração / Migração para novo servidor:** Instale o Docker no novo servidor, copie a pasta `./data/sqlite` para a raiz do repositório no novo servidor e execute `pnpm prod:up`.

> 📖 Para scripts de backup automático e instruções detalhadas de migração para servidores 24/7, consulte [`docs/infra.md`](docs/infra.md).

## 🛡️ Regras de Contribuição (Git & PRs)

- Use Conventional Commits (`feat(modulo): ...`, `fix(modulo): ...`).
- Crie branches semânticas seguindo o padrão obrigatório: `<tipo>/issue-<numero_da_issue>/<nome-da-branch>` (ex: `feat/issue-42/consultas-anexos`, `fix/issue-15/score-humor`).
- **IMPORTANTE:** Nenhum Pull Request (PR) pode ser mergeado na branch `main` se não tiver uma issue associada. Inclua `Closes #<numero_da_issue>` no corpo do seu PR.

## 🤖 Agent Skills

Este repositório possui Skills customizadas (em `.agents/skills`) para padronizar o comportamento dos Agentes Autônomos de IA que atuam no repositório:

- **`bug-to-backlog`**: Atua como QA/Triagem. Recebe relatos de erros, investiga o impacto no código interativamente e estrutura uma Issue oficial de *Bug* com passos de reprodução, expectativa, logs, causa raiz provável e sugestão de prioridade (`Refine` ou `Ready`).
- **`idea-to-backlog`**: Atua como Product Manager. Realiza o "discovery" de ideias vagas com o usuário, refinando requisitos de banco de dados, UX e MVP antes de criar uma Issue oficial de nova *Feature*.
- **`refine-issue` / `develop-issue` / `resolve-issue`**: Guiam o refinamento e desenvolvimento de código seguindo o fluxo do GitHub Projects (`Dump` -> `Refine` -> `Ready` -> `In Progress` -> `Waiting for Review`).
- **`address-feedback`**: Usa feedbacks apontados pelo usuário no PR em revisão e garante o conserto local da branch e o push atualizado.
- **`validate-architecture`**: Audita a branch atual contra os 4 pilares arquiteturais do monorepo antes de abrir PRs.
- **`deploy-prod`**: Atualiza o ambiente de produção local (`C:\Users\clara\dev\pessoal\prod\health-tracker`) sincronizando a `main`, iniciando o Docker Desktop automaticamente se estiver fechado, fazendo backup do SQLite e recriando os containers (`prod:down` + `prod:up`).
