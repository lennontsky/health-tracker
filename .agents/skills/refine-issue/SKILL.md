---
name: refine-issue
description: Use esta skill para analisar issues nas colunas Backlog ou Refine do GitHub Projects. Elabora um plano de implementação detalhado, estima a complexidade e prepara a tarefa para desenvolvimento, movendo-a para Ready após aprovação.
---
# Refine Issue Workflow

Siga este passo a passo para refinar uma issue antes de iniciar o desenvolvimento:

## 1. Compreender o Problema e o Contexto
- Use o comando `gh issue view <numero_da_issue>` para ler a descrição e comentários.
- Explore o código-fonte (especialmente a documentação em `docs/` e regras em `.agents/rules/`) para entender o impacto.
- Verifique se a mudança afeta múltiplos pacotes no monorepo (ex: alterar Zod schema em `packages/shared` antes de mexer em `apps/api` ou `apps/web`).

## 2. Elaborar o Plano de Implementação
Escreva um rascunho do plano contendo:
- **Resumo do Entendimento:** O que precisa ser feito.
- **Arquivos Afetados:** Quais arquivos serão criados, modificados ou removidos.
- **Preocupações e Alertas:** Possíveis efeitos colaterais (ex: quebra de tipagem, migração de banco no Drizzle/SQLite).
- **Estimativa de Complexidade (Size):** XS (Muito Pequeno), S (Pequeno), M (Médio), L (Grande), XL (Muito grande).
- **Sub-tarefas (Checklist):** Se a issue for complexa (Size G), sugira quebrá-la em sub-tarefas no formato de checklist.

## 3. Comentar e Aguardar Aprovação
- Adicione o plano elaborado como um comentário na issue usando `gh issue comment <numero> --body "<seu_plano>"`.
- **PARE A EXECUÇÃO AQUI.** Apresente o plano ao usuário e aguarde a aprovação explícita antes de prosseguir.

## 4. Atualizar o Board
Após a aprovação explícita do usuário:
- Adicione a label de tamanho (ex: `size: S`, `size: L`, `size: XL`) usando `gh issue edit`.
- Atualize a issue no GitHub Projects movendo-a para a coluna **Ready**.
