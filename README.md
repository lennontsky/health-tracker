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
- A aplicação toda roda na porta **8080**.
- O banco de dados utilizado é o **SQLite**. O SQLite é um banco de dados poderoso mas muito simples: ele é baseado em arquivo, não exigindo que você rode uma instância de banco de dados separada (como PostgreSQL ou MySQL) nem que configure usuários/senhas. 
- **Persistência Segura:** Em produção, os dados da aplicação e o banco SQLite ficam salvos num "Volume" mapeado na sua máquina (na pasta `./data/sqlite`). Isso garante que os dados não sejam perdidos caso o container do Docker reinicie ou seja atualizado!
- **Como iniciar:**
  ```bash
  pnpm prod:up
  ```
  O aplicativo estará disponível em `http://localhost:8080` (ou IP da máquina na rede local: `http://<ip-do-servidor>:8080`).

- **Como parar:**
  ```bash
  pnpm prod:down
  ```

## 🛡️ Regras de Contribuição (Git & PRs)

- Use Conventional Commits (`feat(modulo): ...`, `fix(modulo): ...`).
- Crie branches semânticas: `feat/<feature>`, `fix/<bug>`, etc.
- **IMPORTANTE:** Nenhum Pull Request (PR) pode ser mergeado na branch `main` se não tiver uma issue associada. Inclua `Closes #<numero_da_issue>` no corpo do seu PR.

## 🤖 Agent Skills

Este repositório possui Skills customizadas (em `.agents/skills`) para padronizar o comportamento dos Agentes Autônomos de IA que atuam no repositório:

- **`bug-to-backlog`**: Atua como QA/Triagem. Recebe relatos de erros, investiga o impacto no código interativamente e estrutura uma Issue oficial de *Bug* com passos de reprodução, expectativa, logs, causa raiz provável e sugestão de prioridade (`Refine` ou `Ready`).
- **`idea-to-backlog`**: Atua como Product Manager. Realiza o "discovery" de ideias vagas com o usuário, refinando requisitos de banco de dados, UX e MVP antes de criar uma Issue oficial de nova *Feature*.
- **`gerenciar-ciclo-de-vida-issue`**: Skill mestre. Guia o desenvolvimento de código dependendo da fase do GitHub Projects (Dump -> Refine -> Ready -> In Progress -> Waiting for Review).
- **`address-feedback`**: Usa feedbacks apontados pelo usuário no PR em revisão e garante o conserto local da branch e o push atualizado.
