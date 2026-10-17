---
description: Regras para criação de branches, commits e vinculação de PRs
alwaysApply: true
---

# Workflow de Git e PRs

## Padrão de Commits
Siga estritamente o formato Conventional Commits:
- `feat(api): adiciona rota de registro de atividades`
- `fix(web): corrige fuso horario na listagem do feed`
- `docs: atualiza guia de execucao local no README`

## Nomenclatura da Branch
Utilize nomes semânticos para a branch seguindo estritamente o padrão obrigatório:
`<tipo>/issue-<numero_da_issue>/<nome-da-branch>`

Tipos permitidos: `feat`, `fix`, `refactor`, `docs`, `improvements`, `test`.

Exemplos:
- `feat/issue-42/consultas-anexos-especialidades`: para novas funcionalidades
- `fix/issue-15/score-humor-endpoint`: para correções de bugs
- `refactor/issue-28/modal-sono`: para refatorações sem alteração de comportamento externo
- `docs/issue-90/guia-execucao-local`: para alterações de documentação
- `improvements/issue-163/padronizacao-nomenclatura-branches`: para melhorias gerais, manutenção ou tarefas de tooling

## Título do Pull Request
- Siga o padrão Conventional Commits:
  - `feat(consultas): suporte a múltiplos anexos e seleção de especialidade por tags`
  - `feat(refeicoes): inclusão de horário manual e edição de registros`
  - `fix(mood): corrigir validação de score no endpoint patch`

### Preservação de Branch Pós-Merge ([keep-branch])
Por padrão, ao mergear um Pull Request na branch `main`, a branch remota correspondente é automaticamente excluída pelo workflow de CI (`.github/workflows/cleanup-branch.yml`).
Caso seja necessário manter a branch remota ativa após o merge, inclua a tag `[keep-branch]` no título do Pull Request:
- Exemplo: `feat(consultas): suporte a múltiplos anexos [keep-branch]`
- O workflow identificará a tag no título e preservará a branch remota no repositório.

## Regras para Pull Requests
1. Todo PR deve obrigatoriamente referenciar a Issue que resolve no corpo (`Closes #X`).
2. Adicione obrigatoriamente `@lennontsky` como reviewer em todos os PRs criados (`--reviewer lennontsky`).
3. Nunca faça commits com mensagens genéricas como "fix", "update" ou "wip".
4. **Codificação UTF-8 no GitHub CLI (`gh`) no Windows PowerShell:** NUNCA passe textos multilinha com acentos ou emojis diretamente via flag `--body "..."` inline no terminal, pois o PowerShell corrompe caracteres UTF-8 e emojis (`??` / `?`). Sempre:
   - Configure o encoding UTF-8 na sessão antes de chamar o `gh`:
     `[Console]::InputEncoding = [Console]::OutputEncoding = $OutputEncoding = [System.Text.Encoding]::UTF8`
   - Salve o corpo do PR, Issue ou comentário em um arquivo temporário codificado em UTF-8 (ex: na pasta `scratch/` ou um `.tmp-gh-body.md` removido em seguida) e utilize **`--body-file <caminho-do-arquivo.md>`** nos comandos `gh pr create`, `gh pr edit`, `gh issue create`, `gh issue edit` e `gh issue comment`.

## Template Obrigatório no Corpo do PR

```markdown
## 📌 Contexto & Motivação
Breve resumo do que este PR resolve e por que a mudança foi necessária.
Issues vinculadas: Closes #<numero_da_issue>

---

## 📝 Changelog (O que mudou)
### Back-end
- [x] Mudança 1
- [x] Mudança 2

### Front-end / UI
- [x] Mudança 1
- [x] Mudança 2

### Banco de Dados & Configurações
- [x] Migrações geradas e aplicadas (se houver)

---

## 🧪 Checklist de Testes Locais
Roteiro passo a passo para o revisor testar na máquina local:
1. [ ] Rodar `pnpm dev`
2. [ ] Acessar a tela X e verificar Y
3. [ ] Executar ação Z e validar o resultado

---

## 🛡️ Checklist de Qualidade
- [ ] `pnpm build` executado com 0 erros em todo o monorepo.
- [ ] Documentação do projeto (`docs/README.md` ou similar) atualizada.
- [ ] Sem quebras de layout responsivo no PWA / mobile.
```

## Regras Estritas de Merge
Nenhum PR pode ser mergeado na branch `main` se não tiver uma issue associada. Certifique-se de que o corpo do PR contém `Closes #<numero_da_issue>`.
