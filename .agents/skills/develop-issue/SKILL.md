---
name: develop-issue
description: Use esta skill para pegar uma issue da coluna Ready no GitHub Projects, implementar o código estritamente de acordo com o plano aprovado, realizar testes locais, validar em homologação (staging), sincronizar com a main via rebase assistido e criar um Pull Request, movendo a issue para Waiting for Review.
---
# Develop Issue Workflow

Siga este passo a passo para implementar uma solução já refinada:

## 1. Inicialização
- Confirme que a issue possui um plano de implementação aprovado nos comentários ou descrição.
- Identifique o desenvolvedor responsável pela execução:
  - Verifique a conta do GitHub autenticada no CLI (`gh api user --jq .login`) e/ou configurações locais do git (`git config user.name` / `git config user.email`).
  - Caso haja dúvida ou múltiplos perfis configurados (ex: múltiplos colaboradores), pergunte explicitamente quem está assumindo a demanda.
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

## 4. Validação em Homologação Local (Staging)
Antes de pedir a aprovação para criação do PR, suba a aplicação no ambiente de homologação conteinerizado para validar a experiência de uso real (inclusive em dispositivos móveis no mesmo Wi-Fi):
1. **Subir Homologação:**
   ```powershell
   pnpm staging:up
   ```
2. **(Opcional) Espelhar Dados Reais de Produção:**
   Caso a feature dependa de massa de dados real ou migrações complexas:
   ```powershell
   pnpm staging:sync-data
   ```
3. **Instruções ao Usuário:**
   - Apresente os links de acesso desktop (`http://localhost:8080`) e mobile no Wi-Fi (`http://<ip-wifi>:8080`).
   - Apresente o roteiro de testes claro para validação da funcionalidade.
4. **Aguardar Validação Explícita:**
   - Respeite a regra `.agents/rules/manual-validation-before-commit.md`: aguarde o usuário testar e responder com aprovação explícita ("validado" ou "ok").
5. **Derrubar Homologação:**
   Após a aprovação do usuário:
   ```powershell
   pnpm staging:down
   ```

## 5. Sincronização com a Main (Fetch, Rebase & Resolução de Conflitos)
Disparada **obrigatoriamente logo após a validação e aprovação explícita do usuário** na etapa de homologação, garantindo que a branch esteja atualizada com a `main` antes do commit e abertura do PR:

1. **Guardar mudanças não commitadas:**
   ```powershell
   git stash push -u
   ```
2. **Atualizar referências remotas:**
   ```powershell
   git fetch --all --prune
   ```
3. **Aplicar rebase sobre a `origin/main`:**
   ```powershell
   git rebase origin/main
   ```
4. **Resolução de Conflitos no Rebase (Assistida):**
   - Caso ocorram conflitos durante o rebase, **PARE imediatamente**.
   - Para cada arquivo conflitante:
     - O agente deve inspecionar o arquivo e propor detalhadamente a resolução ao usuário.
     - **Aguardar a aprovação explícita** do usuário antes de rodar `git add <arquivo>` e `git rebase --continue`.
     - A opção de abortar (`git rebase --abort`) deve permanecer sempre informada e disponível caso o usuário decida interromper.
5. **Recuperar alterações do stash:**
   ```powershell
   git stash pop
   ```
   - Caso ocorram conflitos ao desempilhar o stash, aplicar rigorosamente a mesma regra assistida do passo anterior: propor a resolução, aguardar aprovação explícita do usuário e só então prosseguir.
6. **Sincronizar Dependências:**
   - Se o arquivo `pnpm-lock.yaml` tiver sido alterado na `main` ou no rebase:
     ```powershell
     pnpm install
     ```
7. **Tratar Colisão de Migrações Drizzle:**
   - Se a `main` tiver introduzido novas migrações que colidem em numeração de prefixo ou snapshots (`apps/api/drizzle/meta/_journal.json`) com migrações criadas na branch:
     - Descartar os arquivos de migração gerados localmente na branch.
     - Regenerar a migração via drizzle-kit (`pnpm --filter @health-tracker/api db:generate`), garantindo a sequência correta a partir do estado atual da `main`.
8. **Revalidação Obrigatória pós-rebase:**
   - Reexecute as checagens para garantir que o rebase e eventuais resoluções de conflito não introduziram quebras:
     - `pnpm check:architecture`
     - `pnpm build`
   - Caso ocorram falhas, corrija-as e revalide antes de prosseguir.
9. **Retomar Fluxo:**
   - Prossiga para a etapa de commit, push e abertura do PR.

## 6. Criar Pull Request e Atualizar Status
Para evitar corrupção de acentos e emojis (`??` / `?`) no Windows PowerShell, **nunca** passe o corpo do PR inline via `--body`. Salve o Markdown do template de PR em um arquivo temporário em UTF-8 (ex: na pasta `scratch/` do agente ou `.tmp-pr-body.md`) e use `--body-file`:

```powershell
# 1. Garanta o encoding UTF-8 na sessão PowerShell
[Console]::InputEncoding = [Console]::OutputEncoding = $OutputEncoding = [System.Text.Encoding]::UTF8

# 2. Faça o commit usando Conventional Commits
git add .
git commit -m "<tipo>(<modulo>): <mensagem-descritiva>"

# 3. Empurre a branch
# Se for o primeiro push da branch:
git push -u origin <tipo>/issue-<numero_da_issue>/<nome-da-branch>
# Se a branch já existir no repositório remoto (ou após rebase que reescreve histórico):
git push --force-with-lease -u origin <tipo>/issue-<numero_da_issue>/<nome-da-branch>

# 4. Abra o PR usando --body-file apontando para o arquivo UTF-8 (contendo o template de .agents/rules/git-and-pr.md)
gh pr create --assignee <username> --reviewer lennontsky --title "<tipo>(<modulo>): <titulo>" --body-file "<caminho_arquivo_utf8.md>"
```

*(Caso tenha criado o arquivo temporário dentro do repositório, remova-o imediatamente após o comando).*
Após abrir o PR, mova o card da issue para a coluna **Waiting for Review** no GitHub Projects:
```powershell
gh project item-edit --project-id "PVT_kwHOAQRdGc4BlYZS" --id "<item_id>" --field-id "PVTSSF_lAHOAQRdGc4BlYZSzhkFfl8" --single-select-option-id "dcc4c439"
```
