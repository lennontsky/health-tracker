# 📋 Changelog — Health Tracker

Todas as mudanças notáveis do **Health Tracker** são documentadas automaticamente neste arquivo seguindo [Semantic Versioning (SemVer)](https://semver.org/lang/pt-BR/) e [Conventional Commits](https://www.conventionalcommits.org/pt-br/).

---

## [v1.4.1] - 2026-11-20

### 🔧 Outras Alterações
- remover upload de artefatos para eliminar cota de storage (`6303b81`)

## [v1.4.0] - 2026-11-20

### ✨ Novidades (Features)
- **lists:** suporte a categorizacao e filtro por categorias (#275) (`abd5b60`)

### ⚡ Melhorias & Refatorações
- **ci:** migrar workflows para runner self-hosted (#277) (`3c6566e`)

## [v1.3.2] - 2026-11-02

### 🔧 Outras Alterações
- **ci:** support native Linux self-hosted runner on /opt/health-tracker (#272) (`ddc227e`)

## [v1.3.1] - 2026-10-26

### 🐛 Correções (Bug Fixes)
- **lists:** permitir abrir modal de detalhes do evento ao clicar na badge no card da lista (`6a71acc`)

## [v1.3.0] - 2026-10-25

### ✨ Novidades (Features)
- **finance:** permitir desmarcar conta fixa no mes no planejamento orcamentario (`98d823d`)

## [v1.2.1] - 2026-10-25

### 🐛 Correções (Bug Fixes)
- **web:** padronizar campo 'Quem pagou' com dropdown de membros da familia (#239) (`2bbd568`)

## [v1.2.0] - 2026-10-25

### ✨ Novidades (Features)
- **finance:** adicionar data de pagamento no modal de quitar parcela (#237) (`b12147f`)

## [v1.1.1] - 2026-10-25

### 🐛 Correções (Bug Fixes)
- **infra:** autenticar git fetch/pull no runner LocalSystem via GITHUB_TOKEN (#255) (`9df4781`)

## [v1.1.0] - 2026-10-25

### ✨ Novidades (Features)
- **web:** badge STAGING + versao, modal de changelog, gerador SemVer e sync de fotos em homol (#253, #257, #261) (`de594b6`)

## [v1.0.0] - 2026-10-25

### ✨ Novidades (Features)
- **Infraestrutura & Banco Concorrente (PostgreSQL 17)**: Migração completa do armazenamento relacional para PostgreSQL 17 em container dedicado com cutover automático e validação SHA-256.
- **Backup & Restore Unificado 3-2-1 (`#256`)**: Novos comandos `pnpm prod:backup` e `pnpm prod:restore` empacotando banco PostgreSQL (`.dump`) + pasta física de mídias (`uploads.tar.gz`) com espelhamento externo via `HT_BACKUP_MIRROR_DIR`.
- **Ambiente de Homologação Local (`#246`, `#253`, `#257`)**: Stack Docker isolado na porta `:8080` (`pnpm staging:up`), sincronização completa de banco e fotos (`pnpm staging:sync-data`), etiqueta visual `STAGING` e modal interativo de Changelog no app.
- **Gestão Familiar & Multi-usuário**: Perfis independentes para membros da família, dependentes e pets, com autenticação JWT e seletor rápido de contexto.
- **Módulos de Saúde, Rotina, Ciclo, Refeições, Finanças e Listas**: Acompanhamento integrado de humor, medicações, sintomas, hábitos diários, ciclo menstrual, diário alimentar com receitas, calendário familiar com polaroids e controle financeiro.

### 🐛 Correções (Bug Fixes)
- **Resiliência de Auto-Restart e Deploy (`#255`)**: Adicionada política `restart: unless-stopped` no container da aplicação e execução Git 100% não-interativa (`GIT_TERMINAL_PROMPT=0` e `GCM_INTERACTIVE=never`) no Self-Hosted Runner.

### 📚 Documentação
- **Guia Mestre do Servidor Doméstico 24/7 (`#258`)**: Documentação didática completa em `docs/guides/home-server-migration.md` cobrindo blindagem do Windows 10/11, Tailscale MagicDNS (`sistema-zinho`), backup agendado e preparação para Linux Server.
