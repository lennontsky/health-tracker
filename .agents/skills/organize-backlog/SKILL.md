---
name: organize-backlog
description: Realiza o alinhamento estratégico do Backlog e do Roadmap com o usuário. Agrupa issues por domínio, conduz uma entrevista ativa de priorização (estilo grill-me), tria cards entre Refine, Backlog e Dump, aplica labels e atualiza o docs/roadmap.md.
---
# Organize Backlog & Roadmap Alignment Workflow

Siga rigorosamente este fluxo para conduzir uma sessão de refinamento macroscópico do backlog e alinhamento do roadmap:

## 1. Mapear o Backlog Atual
- Liste todas as issues que estão atualmente na coluna **Backlog** do GitHub Projects (`kanban health tracker`, ID `PVT_kwHOAQRdGc4BlYZS`, Owner `lennontsky`):
  ```powershell
  gh project item-list 6 --owner lennontsky --limit 200 --format json
  ```
- Agrupe as issues por domínio/tema usando as labels de feature existentes (`feature: calendar`, `feature: family`, `feature: habits`, `feature: medications`, etc.) ou criando agrupamentos temáticos lógicos.
- Identifique o tamanho do backlog e a quantidade de itens por tema.

## 2. Entrevista de Priorização (Grill-me Mode)
Apresente o panorama geral do Backlog e inicie uma conversa ativa e questionadora com o usuário:
- **Desafiar Valor Real:** Questione se o item resolve uma dor real e frequente da rotina diária/familiar atual ou se é apenas uma ideia conceitual ("nice to have").
- **Expor Trade-offs:** Confronte itens concorrentes (*"Se você tivesse que escolher entre ter a feature X ou a feature Y pronta neste mês, qual traria mais alívio ou utilidade imediata?"*).
- **Mapear Dependências:** Identifique pré-requisitos técnicos ou de UX (ex: back-end antes de front-end, design system antes de telas complexas).
- **Condução Iterativa:** Conduza a entrevista por blocos temáticos ou utilizando perguntas estruturadas (via ferramenta `ask_question` ou turnos diretos de chat), mantendo o diálogo dinâmico e focado.

## 3. Elaborar a Proposta de Triagem e Ondas
Com base nas respostas do usuário, elabore um plano de ação claro contendo:
- **Cards para `Refine`:** As 3 a 5 issues prioritárias da próxima onda que precisam de detalhamento técnico de arquitetura para se tornarem `Ready`.
- **Cards para `Backlog`:** Itens validados e desejados, mas sequenciados para ondas futuras.
- **Cards para `Dump` ou Fechamento:** Itens que perderam sentido, são duplicados ou precisam ser repensados antes de qualquer esforço.
- **Labels e Metadados:** Proposta de labels faltantes (`feature:*`, `size:*`, prioridade `P0`, `P1`, `P2`).
- **Rascunho de Atualização do `docs/roadmap.md`:** Nova estrutura de ondas (diagrama Mermaid e detalhamento textual) refletindo a estratégia acordada.

> [!IMPORTANT]
> **PARE A EXECUÇÃO AQUI:** Apresente a proposta completa ao usuário e aguarde a aprovação explícita antes de efetuar qualquer alteração no GitHub ou nos arquivos do repositório.

## 4. Atualizar o Board e o Roadmap
Após a aprovação do usuário:
1. **Configurar Encoding:**
   ```powershell
   [Console]::InputEncoding = [Console]::OutputEncoding = $OutputEncoding = [System.Text.Encoding]::UTF8
   ```
2. **Atualizar Cards no GitHub Projects:**
   - Mova os cards selecionados para as respectivas colunas (`Refine`: `e61cbcab`, `Backlog`: `f75ad846`, `Dump`: `484cff46`) usando:
     ```powershell
     gh project item-edit --project-id "PVT_kwHOAQRdGc4BlYZS" --id "<item_id>" --field-id "PVTSSF_lAHOAQRdGc4BlYZSzhkFfl8" --single-select-option-id "<option_id>"
     ```
   - Atualize labels e prioridades das issues via `gh issue edit`.
3. **Atualizar `docs/roadmap.md`:**
   - Edite o arquivo com o novo diagrama das ondas de desenvolvimento, dependências e status atualizados de cada issue.
4. **Resumo Final:**
   - Entregue um relatório conciso com as movimentações realizadas e recomende a próxima ação imediata (ex: rodar `/refine-issue <numero>` na issue prioritária da nova onda).
