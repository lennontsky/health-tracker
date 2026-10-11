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
Após a aprovação, adicione o plano de implementação aprovado como um comentário na issue do GitHub usando a CLI (`gh issue comment`).

## 3. Implementar a Solução
Crie, edite ou exclua os arquivos necessários para corrigir o bug ou adicionar a feature.
**Importante:** Atualize a documentação existente ou enriqueça com nova documentação se necessário.
Lembre-se das boas práticas de componentização (ex: se o usuário precisa editar algo, você pode precisar criar um componente de modal como o \`SleepEditModal\`).

## 4. Verificar & Auditar Arquitetura
- Execute `pnpm check:architecture` e `pnpm build` para garantir fronteiras, tipos e dependências válidas.
- Execute a skill `validate-architecture` para checar conformidade do diff com premissas locais e ADRs.
- Respeite a regra `.agents/rules/manual-validation-before-commit.md`: aguarde a aprovação manual do usuário antes de commitar ou subir a branch.

## 5. Criar Pull Request (Regras Estritas)
Execute os comandos git abaixo para criar o PR. O projeto exige a associação obrigatória de issue no PR (Closes #<numero>). Após criar o PR, atualize o status da issue no GitHub se aplicável.

\`\`\`bash
# 1. Crie uma nova branch
git checkout -b <tipo>/issue-<numero_da_issue>/<nome-da-branch>  # ex: feat/issue-42/..., fix/issue-15/...

# 2. Faça o commit usando Conventional Commits
git add .
git commit -m "fix(<modulo>): <mensagem-descritiva>"

# 3. Empurre a branch
git push -u origin <tipo>/issue-<numero_da_issue>/<nome-da-branch>

# 4. Abra o PR (com a issue referenciada no corpo e @lennontsky como reviewer!)
gh pr create --reviewer lennontsky --title "fix(<modulo>): <titulo>" --body "## 📌 Contexto & Motivação
Este PR resolve a issue #X.
Issues vinculadas: Closes #X

---

## 📝 Changelog
### <Seção>
- [x] Mudança XYZ"
\`\`\`
