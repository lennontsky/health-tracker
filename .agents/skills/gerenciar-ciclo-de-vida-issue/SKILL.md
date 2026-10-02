---
name: gerenciar-ciclo-de-vida-issue
description: >-
  Skill mestre para automatizar todo o ciclo de vida do desenvolvimento no monorepo do projeto Health Tracker. Orienta o agente a atuar corretamente dependendo de qual coluna o card se encontra no GitHub Projects (Dump, Refine, Ready, In Progress, Waiting for Review).
---
# Ciclo de Vida de Desenvolvimento - Workflow

Você deve adaptar seu comportamento com base na fase em que a tarefa se encontra. Sempre utilize o GitHub CLI (`gh`) para visualizar issues e ler os comentários. O projeto é um monorepo (Node.js/Fastify, React, SQLite).

Identifique o objetivo do usuário e siga estritamente o fluxo correspondente abaixo:

---

## FASE 1: Organizar Ideias (Coluna: Dump)
*Objetivo: Transformar anotações em tarefas estruturadas.*
1. Liste os itens na coluna **Dump**.
2. Analise a viabilidade respeitando a regra de ser um app 100% local e offline.
3. Proponha um agrupamento e reescrita dos itens para deixá-los claros.
4. Sugira quais itens devem ir para o **Backlog**.
5. **AGUARDE APROVAÇÃO.** Somente após a aprovação, edite as issues e mova os cards.

---

## FASE 2: Refinar Tarefa (Colunas: Backlog / Refine)
*Objetivo: Planejar a arquitetura antes de codar.*
1. Leia a descrição da issue (`gh issue view <numero>`).
2. Analise os arquivos afetados no monorepo (`apps/api`, `apps/web`, `packages/shared`).
3. Escreva um comentário com um **Plano de Implementação Detalhado**:
   - Resumo da solução.
   - Arquivos que serão criados/modificados.
   - Estimativa de tamanho/complexidade (Size: P, M, ou G).
4. **AGUARDE APROVAÇÃO.** Não escreva código ainda.
5. Após aprovação, adicione a label de Size na issue e mova o card para **Ready**.

---

## FASE 3: Desenvolvimento (Coluna: Ready -> In Progress)
*Objetivo: Escrever o código validado.*
1. Mova a issue para **In Progress**.
2. Crie uma nova branch a partir da `main` (`git checkout -b <tipo>/<nome-da-feature>`).
3. Implemente a solução seguindo **estritamente** o plano aprovado na Fase 2.
4. Execute verificações de tipo/builds locais (`pnpm typecheck` / `pnpm build`) para garantir estabilidade.
5. Faça o commit usando Conventional Commits.
6. Crie o PR associando a issue (`Closes #<numero>`) e detalhando o changelog.
7. Mova o card da issue para **Waiting for Review**.

---

## FASE 4: Aplicar Feedbacks (Colunas: Waiting for Review / In Review)
*Objetivo: Corrigir código de um PR já existente.*
1. Leia os comentários mais recentes no PR (`gh pr view <numero> --comments`).
2. Confirme se está na branch correta.
3. Faça as alterações solicitadas sem alterar escopos não mencionados.
4. Rode as validações locais novamente.
5. Faça o commit (`git commit -m "fix: aplica feedbacks de revisao"`) e faça o `git push` na mesma branch.
6. Avise o humano que o PR foi atualizado e está pronto para nova validação.
