---
trigger: model_decision
description: Diretrizes e padrão obrigatório para criação e abertura de Pull Requests (PRs)
---

# Padrão para Abertura de Pull Requests (PRs)

Sempre que for abrir um Pull Request no projeto Health Tracker, siga rigorosamente esta estrutura e boas práticas:

## 1. Nomenclatura da Branch
Utilize nomes semânticos para a branch:
- `feat/<modulo-ou-feature>`: para novas funcionalidades (ex: `feat/consultas-anexos-especialidades`)
- `fix/<modulo-ou-bug>`: para correções de bugs
- `refactor/<modulo>`: para refatorações sem alteração de comportamento externo
- `docs/<assunto>`: para alterações exclusivas de documentação

## 2. Título do Pull Request
- Siga o padrão Conventional Commits:
  - `feat(consultas): suporte a múltiplos anexos e seleção de especialidade por tags`
  - `feat(refeicoes): inclusão de horário manual e edição de registros`
  - `fix(mood): corrigir validação de score no endpoint patch`

## 3. Template Obrigatório no Corpo do PR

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
- [ ] \`pnpm build\` executado com 0 erros em todo o monorepo.
- [ ] Documentação do projeto (\`docs/README.md\` ou similar) atualizada.
- [ ] Sem quebras de layout responsivo no PWA / mobile.
```

## 4. Regras Estritas de Merge
> [!WARNING]
> **Nenhum PR pode ser mergeado na branch `main` se não tiver uma issue associada.**
> Certifique-se de que o corpo do PR contém `Closes #<numero_da_issue>`.
