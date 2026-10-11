---
name: validate-architecture
description: Audita a branch atual contra os padrões e decisões de arquitetura da documentação do Health Tracker (docs/README.md, docs/adrs/ e .agents/rules/). Use antes de abrir um PR ou como checklist final de desenvolvimento.
---

# Validação e Auditoria Arquitetural

Esta skill audita o código desenvolvido na branch atual contra as premissas inegociáveis, decisões arquiteturais (ADRs) e regras do monorepo **Health Tracker**.

Execute os passos a seguir sempre que solicitado ou antes de submeter um Pull Request:

---

## 1. Mapeamento do Escopo da Branch

1. Obtenha a lista de arquivos alterados em relação à branch `main`:
   ```bash
   git diff --name-only origin/main...HEAD
   ```
2. Inspecione o conteúdo das alterações:
   ```bash
   git diff origin/main...HEAD
   ```
3. Valide o nome da branch atual:
   ```bash
   git branch --show-current
   ```
   - Confirme se o nome segue estritamente a convenção `.agents/rules/git-and-pr.md`:
     `<tipo>/issue-<numero_da_issue>/<nome-da-branch>` (ex: `feat/issue-42/consultas-anexos`, `fix/issue-15/score-humor`).
   - Tipos permitidos: `feat`, `fix`, `refactor`, `docs`, `improvements`, `test`.

---

## 2. Validação Estática e Automatizada

Execute o script de verificação de limites arquiteturais e o build do monorepo:

```bash
pnpm check:architecture
pnpm build
```

- Se `pnpm check:architecture` falhar: trate os erros apontados como violações bloqueantes de fronteira ou imports indevidos.
- Se `pnpm build` falhar: trate os erros de tipagem/compilação como bloqueantes.

---

## 3. Auditoria Semântica dos 4 Pilares Arquiteturais

Analise as mudanças do `git diff` contra os 4 pilares:

### Pilar 1: Premissas Inegociáveis & Privacidade (`docs/README.md`)
- [ ] **100% Local**: Nenhum envio de dados, telemetria ou chamadas a APIs em nuvem/externas (zero analytics, zero serviços terceiros).
- [ ] **Padronização Temporal**: Timestamps persistidos no backend exclusivamente em UTC ISO-8601 (`YYYY-MM-DDTHH:mm:ss.sssZ`) e convertidos para o fuso do usuário na camada de UI via `apps/web/src/lib/date.ts`.
- [ ] **Mídias e Arquivos**: Armazenamento estritamente local (ex: volume local `/data/uploads`), sem upload em nuvem.

### Pilar 2: Multi-inquilino e Banco de Dados (`.agents/rules/database-and-migrations.md`)
- [ ] **Isolamento de Usuário**: Todas as tabelas relacionais em `apps/api/src/db/schema.ts` possuem o campo `userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' })`.
- [ ] **Filtro nas Queries**: Todos os endpoints e consultas no banco filtram obrigatoriamente pelo `userId` autenticado.
- [ ] **Migrações Drizzle**: Se houve criação ou alteração de tabelas no schema, a migração SQL correspondente foi gerada em `apps/api/drizzle/` via `pnpm db:generate`.

### Pilar 3: Decisões Arquiteturais Vigentes (`docs/adrs/`)
- [ ] **Aderência aos ADRs**: Verifique os arquivos em `docs/adrs/`.
  - *ADR 001 (Filtro Global por Subject)*: Em módulos clínicos e de saúde com suporte a dependentes, a API e o front-end devem receber e propagar o filtro por `X-Subject-Id` / `subjectId`.
- [ ] **Novas Decisões**: Se a branch introduz uma nova convenção arquitetural ou quebra de padrão, verifique se um novo documento em `docs/adrs/` foi redigido.

### Pilar 4: Fronteiras do Monorepo & Padrões de Código (`.agents/rules/coding-standards.md`, `frontend-pwa.md`, `git-and-pr.md`)
- [ ] **Nomenclatura da Branch**: O nome da branch respeita rigorosamente o padrão `<tipo>/issue-<numero_da_issue>/<nome-da-branch>`.
- [ ] **Contratos Centralizados**: Novos schemas Zod e tipos TypeScript estão declarados em `packages/shared/src/schemas/` e reexportados em `packages/shared/src/index.ts`.
- [ ] **Isolamento entre Pacotes**: `apps/web` e `apps/api` consomem `@health-tracker/shared` e nunca importam arquivos diretamente um do outro.
- [ ] **Camada Web e Mobile-First**: O frontend usa TanStack Query para comunicação com a API, mantém suporte responsivo/PWA e Night Mode.

---

## 4. Emissão do Relatório de Auditoria

Apresente o resultado ao usuário no seguinte formato estruturado:

```markdown
### 📋 Relatório de Validação Arquitetural

| Pilar | Status | Observações |
|---|---|---|
| 1. Premissas & Privacidade | [APROVADO / ATENÇÃO / REPROVADO] | ... |
| 2. Multi-inquilino & Banco | [APROVADO / ATENÇÃO / REPROVADO] | ... |
| 3. Decisões Arquiteturais (ADRs) | [APROVADO / ATENÇÃO / REPROVADO] | ... |
| 4. Fronteiras do Monorepo | [APROVADO / ATENÇÃO / REPROVADO] | ... |

#### 🔎 Apontamentos Detalhados:
- **Arquivo:Linha**: Descrição da violação (se houver) + recomendação de correção.

#### 🏁 Veredito Final:
- **[APTA PARA PR]** ou **[NECESSITA AJUSTES]**
```

Se o veredito for **NECESSITA AJUSTES**, liste as correções mandatórias antes que qualquer commit ou PR seja realizado.
