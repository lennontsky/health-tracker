---
name: resolve-issue
description: >-
  Use this skill to automate the process of resolving a GitHub issue. It guides you through refining the issue, implementing the code fix or feature, testing, and creating a Pull Request following the project's strict PR rules.
---
# Resolve Issue Workflow

Siga este passo a passo para automatizar a resolução de issues no projeto:

## 1. Compreender o Problema
Use o comando \`gh issue view <numero_da_issue>\` para ler a descrição da issue.
Explore os arquivos relacionados no código-fonte usando as ferramentas de leitura de arquivo ou de busca para entender como o módulo afetado funciona.

## 2. Criar Plano de Implementação (Aguardar Aprovação)
**CRÍTICO:** Antes de escrever qualquer código, apresente um plano de implementação detalhado para o usuário. 
Explique quais arquivos serão alterados, qual a abordagem técnica e aguarde a **aprovação explícita** do usuário antes de prosseguir. O ideal é ter, pelo menos 95% de certeza sobre a solução antes de implementá-la, na duvida pergunte ao usuário e avise-o quando tiver certeza o suficiente para implementar ou expresse sua preocupação com os pontos em aberto, sugerindo solução quando possivel.
Após a aprovação, salve o plano de implementação aprovado em um arquivo temporário UTF-8 e adicione-o como comentário na issue do GitHub usando `gh issue comment <numero> --body-file "<caminho_arquivo_utf8.md>"` (com `[Console]::InputEncoding = [Console]::OutputEncoding = $OutputEncoding = [System.Text.Encoding]::UTF8`).

## 3. Implementar a Solução
Crie, edite ou exclua os arquivos necessários para corrigir o bug ou adicionar a feature.
**Importante:** Atualize a documentação existente ou enriqueça com nova documentação se necessário.
Lembre-se das boas práticas de componentização (ex: se o usuário precisa editar algo, você pode precisar criar um componente de modal como o \`SleepEditModal\`).

## 4. Verificar & Auditar Arquitetura
- Execute `pnpm check:architecture` e `pnpm build` para garantir fronteiras, tipos e dependências válidas.
- Execute a skill `validate-architecture` para checar conformidade do diff com premissas locais e ADRs.
- Respeite a regra `.agents/rules/manual-validation-before-commit.md`: aguarde a aprovação manual do usuário antes de commitar ou subir a branch.

## 5. Criar Pull Request (Regras Estritas)
Para evitar corrupção de acentos e emojis (`??` / `?`) no Windows PowerShell, **nunca** passe o corpo do PR inline via `--body`. Salve o Markdown do template (`.agents/rules/git-and-pr.md`) em um arquivo temporário em UTF-8 e use `--body-file`. O projeto exige a associação obrigatória de issue no PR (`Closes #<numero>`).

\`\`\`powershell
# 1. Garanta o encoding UTF-8 na sessão PowerShell
[Console]::InputEncoding = [Console]::OutputEncoding = $OutputEncoding = [System.Text.Encoding]::UTF8

# 2. Crie uma nova branch
git checkout -b <tipo>/issue-<numero_da_issue>/<nome-da-branch>  # ex: feat/issue-42/..., fix/issue-15/...

# 3. Faça o commit usando Conventional Commits
git add .
git commit -m "fix(<modulo>): <mensagem-descritiva>"

# 4. Empurre a branch
git push -u origin <tipo>/issue-<numero_da_issue>/<nome-da-branch>

# 5. Abra o PR usando --body-file apontando para o arquivo UTF-8 (com a issue referenciada e @lennontsky como reviewer!)
gh pr create --reviewer lennontsky --title "fix(<modulo>): <titulo>" --body-file "<caminho_arquivo_utf8.md>"
\`\`\`
