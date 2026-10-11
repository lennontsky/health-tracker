---
name: develop-issue
description: Use esta skill para pegar uma issue da coluna Ready no GitHub Projects, implementar o código estritamente de acordo com o plano aprovado, realizar testes locais e criar um Pull Request, movendo a issue para Waiting for Review.
---
# Develop Issue Workflow

Siga este passo a passo para implementar uma solução já refinada:

## 1. Inicialização
- Confirme que a issue possui um plano de implementação aprovado nos comentários ou descrição.
- Identifique o desenvolvedor responsável pela execução:
  - Verifique a conta do GitHub autenticada no CLI (`gh api user --jq .login`) e/ou configurações locais do git (`git config user.name` / `git config user.email`).
  - Caso haja dúvida ou múltiplos perfis configurados (ex: entre Stella e Lennon), pergunte explicitamente quem está assumindo a demanda.
- Atribua o desenvolvedor à issue:
  `gh issue edit <numero-da-issue> --add-assignee <username>`
- Mova o card da issue para a coluna **In Progress** no GitHub Projects.
- Crie uma nova branch a partir da `main`: `git checkout -b <tipo>/issue-<numero_da_issue>/<nome-da-branch>` (ex: `feat/issue-42/consultas-anexos`, `fix/issue-15/score-humor`).

## 2. Implementação
- Escreva o código seguindo estritamente o plano de implementação aprovado.
- Respeite as regras arquiteturais do projeto documentadas em `.agents/rules/` e a separação do monorepo (`apps/api`, `apps/web`, `packages/shared`).
- Se houver mudanças no banco de dados, certifique-se de gerar e aplicar as migrações adequadas do Drizzle ORM.

## 3. Validação Local & Auditoria Arquitetural
- Execute as validações de fronteira e tipo:
  - `pnpm check:architecture`
  - `pnpm build`
- Execute a skill `validate-architecture` para auditar o diff contra as regras e ADRs do projeto.
- Respeite a regra `.agents/rules/manual-validation-before-commit.md`: apresente as instruções de teste e aguarde a validação explícita do usuário antes de commitar ou fazer push.

## 4. Criar Pull Request e Atualizar Status
Execute os comandos git abaixo para criar o PR com regras estritas:

```bash
# 1. Faça o commit usando Conventional Commits
git add .
git commit -m "<tipo>(<modulo>): <mensagem-descritiva>"

# 2. Empurre a branch
git push -u origin <tipo>/issue-<numero_da_issue>/<nome-da-branch>

# 3. Abra o PR vinculando a issue, atribuindo ao desenvolvedor e definindo @lennontsky como reviewer
gh pr create --assignee <username> --reviewer lennontsky --title "<tipo>(<modulo>): <titulo>" --body "## 📌 Contexto & Motivação
Este PR implementa a solução aprovada na issue #X.
Closes #X

---
## 📝 Changelog
- [x] Mudança XYZ"
```

Após abrir o PR, mova o card da issue para a coluna **Waiting for Review** no GitHub Projects.
