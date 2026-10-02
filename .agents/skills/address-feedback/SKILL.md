---
name: address-feedback
description: Use esta skill para aplicar correções e feedbacks apontados pelo humano em um Pull Request que está nas colunas Waiting for Review ou In Review do GitHub Projects.
---
# Address Feedback Workflow

Siga este passo a passo para aplicar revisões em código:

## 1. Entender o Feedback
- Leia os comentários recentes no Pull Request ou na Issue correspondente usando o GitHub CLI (`gh pr view <numero> --comments`).
- Confirme se você está na branch correta do PR (`git branch`).

## 2. Implementar as Correções
- Faça as alterações nos arquivos solicitados pelo revisor.
- Não altere escopos que não foram mencionados no feedback, a menos que seja estritamente necessário para a correção funcionar.

## 3. Validar e Atualizar o PR
- Rode o `pnpm build` ou a checagem de tipos (`pnpm typecheck`) para garantir a estabilidade.
- Faça o commit das alterações:
  - `git add .`
  - `git commit -m "fix: aplica feedbacks de revisao"`
- Empurre as mudanças para atualizar o PR existente: `git push`.
- Avise o humano que as alterações foram feitas e que o PR está pronto para uma nova validação.
