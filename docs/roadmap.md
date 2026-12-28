# 🗺️ Roadmap de Execução & Arquitetura de Backlog

Este documento define a ordem recomendada de desenvolvimento das issues no **GitHub Projects (Kanban Health Tracker)**, agrupadas por correlação técnica, dependências, prontidão e impacto de UX/Produto.

---

## Próximas entregas (No radar)

- **Notificações locais (PC e celular):** motor próprio de lembretes para remédios (com múltiplos horários), rotina e hábitos, app leve de bandeja no Windows e Web Push no Android via HTTPS local ([#311](https://github.com/lennontsky/health-tracker/issues/311), [#312](https://github.com/lennontsky/health-tracker/issues/312), [#313](https://github.com/lennontsky/health-tracker/issues/313), [#314](https://github.com/lennontsky/health-tracker/issues/314), [#315](https://github.com/lennontsky/health-tracker/issues/315), [#316](https://github.com/lennontsky/health-tracker/issues/316)).
- **Hub da Consulta (`/consultas/:id`):** roteiro pré-consulta em abas, espaço para feedback do médico e documentos da consulta no mesmo lugar ([#304](https://github.com/lennontsky/health-tracker/issues/304), [#305](https://github.com/lennontsky/health-tracker/issues/305), [#306](https://github.com/lennontsky/health-tracker/issues/306)).
- **Galeria das plantas:** ficha individual com timeline de cuidados, comparativo polaroid "Dia 1 vs atual" e atalho na Home ([#284](https://github.com/lennontsky/health-tracker/issues/284), [#290](https://github.com/lennontsky/health-tracker/issues/290)).
- **Atalhos rápidos no PWA:** App Shortcuts e deep links (`/?quick=...`) para abrir registros direto do ícone do celular ([#292](https://github.com/lennontsky/health-tracker/issues/292)).
- **Mais controle na rotina:** aba dedicada de atividade física ([#160](https://github.com/lennontsky/health-tracker/issues/160)), eventos públicos/privados na agenda da família ([#214](https://github.com/lennontsky/health-tracker/issues/214)) e reordenação manual nas listas ([#149](https://github.com/lennontsky/health-tracker/issues/149)).

---

## 🏷️ Mapeamento de Labels de Features

Todas as issues do Backlog, Refine, Ready e em execução são categorizadas pelas seguintes tags:

| Label | Domínio / Escopo |
| :--- | :--- |
| `feature: finance` | Módulo Financeiro, contas fixas, empréstimos e parcelas |
| `feature: medications` | Medicamentos, prescrições, tomadas diárias e visão consolidada familiar |
| `feature: home` | Tela inicial, widgets de resumo diário, atalhos rápidos e timeline |
| `feature: calendar` | Calendário integrado, eventos manuais, duplicação e visualizações |
| `feature: mood` | Slider e registro contínuo de humor, tags e notas reflexivas |
| `feature: design-system` | Componentes compartilhados (`Textarea`, `DateRangePicker`, form controls) |
| `feature: backup` | Exportação e restauração completa de dados em JSON local |
| `feature: onboarding` | Wizard de primeiro acesso e setup inicial dos membros da casa |
| `feature: biometrics` | Sinais vitais, glicemia, pressão e ficha médica consolidada |
| `feature: family` | Membros da família, perfis, fotos e colaboração doméstica |
| `feature: meals` | Refeições, nutrição, categorização por tags, receitas e meal planner |
| `feature: symptoms` | Sintomas, intensidade, ciclo menstrual e reações adversas |
| `feature: habits` | Rastreamento de hábitos diários, planejador de rotina e metas |
| `feature: appointments` | Consultas médicas, especialidades, anexos e agendamentos recorrentes |
| `feature: lists` | Módulo de Listas Personalizadas e Tarefas |
| `feature: dnd` | Interatividade Drag-and-Drop (atualmente em backlog exploratório/Dump) |

---

## 🌊 Ondas de Desenvolvimento (Sequenciamento Lógico)

```mermaid
flowchart TD
    subgraph OndasEntregues["~~Ondas Anteriores & PostgreSQL (Concluídas ✅)~~"]
        O1_11["~~Ondas 1 a 11: Quick Wins, Medicamentos, Dashboard, Ciclo de Vida, Fotos, Ciclo Menstrual, Rotina/Hábitos, Mural Base, Meal Planner, PostgreSQL (#240) e Finanças & Quick Wins (#237, #239, #213, #236, #238, #241)~~"]
    end

    subgraph Onda12["Onda 12: Mural Familiar Essencial & Correções Visuais (Ativa 🚀)"]
        O12_1["#167 Filtro de Membro em Listas e Consultas (In Progress 🔄)"]
        O12_2["#221 Compartilhar Fotos no Mural Familiar (Backlog P1)"]
        O12_3["#222 Edição e Exclusão no Mural (Backlog P1)"]
        O12_4["#223 Visualizador Semanal & Layout sem Foto (Backlog P2)"]
    end

    subgraph Onda13["Onda 13: Backlog Estratégico & Expansões Futuras 📅"]
        O13_1["#269 Popover no Seletor de Emojis de Tags (Ready P1)"]
        O13_2["#273 Fix Sintoma de Dependente (Backlog P1)"]
        O13_3["#156 Tag Exercício & Categorias (Backlog P2)"]
        O13_4["#159 Reações & #160 Aba Atividade Física (Backlog P2)"]
        O13_5["#162 UX Apenas Meus no Widget (Backlog P2)"]
        O13_6["#18 Textarea DS & #27 DateRangePicker DS (Backlog P2)"]
        O13_7["#99 Recorrência RRULE & #214 Visibilidade Agenda (Backlog P2)"]
        O13_8["#270 Balanço PJ em Finanças (Backlog P2)"]
        O13_9["#25 Sintomas x Substâncias & #14 Catálogo Mídias (Backlog P2)"]
    end

    OndasEntregues --> Onda12 --> Onda13
```

---

### ~~Ondas 1 a 11 & Épica PostgreSQL (Concluídas ✅)~~
> **Histórico:** Módulos fundamentais consolidados, migração de banco de dados e refinamentos financeiros concluídos em produção.

- **Onda 1:** Slider linear de humor ([#108](https://github.com/lennontsky/health-tracker/issues/108)) e Duplicação no Calendário ([#94](https://github.com/lennontsky/health-tracker/issues/94)).
- **Onda 2:** Visão familiar de medicamentos na API ([#112](https://github.com/lennontsky/health-tracker/issues/112)) e Web/Widget ([#113](https://github.com/lennontsky/health-tracker/issues/113)).
- **Onda 3:** Personalização de atalhos ([#87](https://github.com/lennontsky/health-tracker/issues/87)), Medicamentos concluídos no Daily Summary ([#140](https://github.com/lennontsky/health-tracker/issues/140)) e Eventos futuros ([#22](https://github.com/lennontsky/health-tracker/issues/22)).
- **Onda 4:** Backup/Restauração JSON ([#109](https://github.com/lennontsky/health-tracker/issues/109)), Deduplicação de tags ([#125](https://github.com/lennontsky/health-tracker/issues/125)) e Isolamento de listas ([#145](https://github.com/lennontsky/health-tracker/issues/145)).
- **Onda 5:** Upload de fotos de perfil ([#132](https://github.com/lennontsky/health-tracker/issues/132)), Health check de API local ([#210](https://github.com/lennontsky/health-tracker/issues/210)), Emojis em eventos ([#107](https://github.com/lennontsky/health-tracker/issues/107)) e Listas vinculadas à agenda ([#169](https://github.com/lennontsky/health-tracker/issues/169)).
- **Onda 6:** Ciclo menstrual ([#114](https://github.com/lennontsky/health-tracker/issues/114)), Planejador de rotina ([#118](https://github.com/lennontsky/health-tracker/issues/118)) e Hábitos diários ([#15](https://github.com/lennontsky/health-tracker/issues/15)).
- **Onda 7 (Base):** Mural Polaroid familiar na Home ([#161](https://github.com/lennontsky/health-tracker/issues/161)).
- **Onda 9 (Recorrência Base & Contas):** Recorrência em consultas ([#101](https://github.com/lennontsky/health-tracker/issues/101)) e Contas fixas na agenda ([#128](https://github.com/lennontsky/health-tracker/issues/128)).
- **Onda 10 (Alimentação & Listas):** Meal Planner semanal ([#218](https://github.com/lennontsky/health-tracker/issues/218)), Arquivamento de listas ([#170](https://github.com/lennontsky/health-tracker/issues/170)), Tags em refeições ([#10](https://github.com/lennontsky/health-tracker/issues/10)) e Consumo fracionado/receitas ([#4](https://github.com/lennontsky/health-tracker/issues/4)).
- **Épica #240:** Migração completa da infraestrutura de dados de SQLite para PostgreSQL 17 ([#242](https://github.com/lennontsky/health-tracker/issues/242), [#243](https://github.com/lennontsky/health-tracker/issues/243), [#244](https://github.com/lennontsky/health-tracker/issues/244), [#245](https://github.com/lennontsky/health-tracker/issues/245)).
- **Onda 11 (Finanças & Quick Wins Operacionais):**
  - ~~**[#237](https://github.com/lennontsky/health-tracker/issues/237)** Adicionar data de pagamento no modal de quitar parcela (PR [#265](https://github.com/lennontsky/health-tracker/pull/265))~~
  - ~~**[#239](https://github.com/lennontsky/health-tracker/issues/239)** Padronizar campo 'Quem pagou' com dropdown familiar (PR [#266](https://github.com/lennontsky/health-tracker/pull/266))~~
  - ~~**[#213](https://github.com/lennontsky/health-tracker/issues/213)** Abrir detalhes do evento ao clicar na badge no card da lista (PR [#268](https://github.com/lennontsky/health-tracker/pull/268))~~
  - ~~**[#236](https://github.com/lennontsky/health-tracker/issues/236)** Sync com a main no develop-issue (PR [#250](https://github.com/lennontsky/health-tracker/pull/250))~~
  - ~~**[#238](https://github.com/lennontsky/health-tracker/issues/238)** Editar data de pagamento de parcelas quitadas (PR [#254](https://github.com/lennontsky/health-tracker/pull/254))~~
  - ~~**[#241](https://github.com/lennontsky/health-tracker/issues/241)** Desmarcar conta fixa no mês no planejamento orçamentário (PR [#267](https://github.com/lennontsky/health-tracker/pull/267))~~

---

### Onda 12: Mural Familiar Essencial & Correções Visuais (Ativa 🚀)
> **Objetivo:** Garantir que o mural social da família funcione com fotos compartilhadas entre membros, permita manutenção de postagens e resolva vazamento de privacidade contextual.

1. **[#167](https://github.com/lennontsky/health-tracker/issues/167)** `fix(privacy): vazamento de listas pessoais entre membros da familia e suporte a visibilidade em consultas`
   - **Status:** `In progress` 🔄 (Branch `fix/issue-167/privacy-visibility-lists-appointments`) | **Prioridade:** `P2` | **Tamanho:** `M` | **Tags:** `bug`, `feature: family`
   - **Escopo:** Correção no filtro de perfil ativo para exibição de listas e consultas médicas no frontend.
2. **[#221](https://github.com/lennontsky/health-tracker/issues/221)** `feat(mural): compartilhar fotos e atividades no mural entre membros da família`
   - **Status:** `Backlog` | **Prioridade:** `P1` | **Tamanho:** `S` | **Tags:** `feature: home`, `feature: family`, `enhancement`
   - **Escopo:** Ajustar escopo dos endpoints e widgets para exibir postagens e fotos de todos os perfis da mesma família.
3. **[#222](https://github.com/lennontsky/health-tracker/issues/222)** `feat(mural): acoes de edicao e exclusao de atividades fisicas e eventos no mural`
   - **Status:** `Backlog` | **Prioridade:** `P1` | **Tamanho:** `S` | **Tags:** `feature: home`, `feature: family`, `enhancement`
   - **Escopo:** Ações diretas de edição e exclusão de fotos e atividades postadas pelo autor no widget da Home.
4. **[#223](https://github.com/lennontsky/health-tracker/issues/223)** `feat(mural): melhorias no visualizador semanal com recorrencias e layout polaroid sem foto`
   - **Status:** `Backlog` | **Prioridade:** `P2` | **Tamanho:** `S` | **Tags:** `feature: home`, `enhancement`
   - **Escopo:** Manter proporção estética de Polaroid mesmo para atividades sem foto e refinar visualizador semanal.

---

### Onda 13: Backlog Estratégico & Expansões Futuras 📅
> **Objetivo:** Funcionalidades avançadas, catálogo de lazer, componentes de design system e motor de recorrência RRULE.

- **Atividade Física Expandida:**
  - **[#156](https://github.com/lennontsky/health-tracker/issues/156)** `feat: configurar tag 'Exercício' em produção e criar seletor de categorias de atividade física` (`Backlog`, `P2`, `S`)
  - **[#159](https://github.com/lennontsky/health-tracker/issues/159)** `feat(family): gerenciar customização dos 5 emojis de reações de atividades físicas` (`Backlog`, `P2`, `S`)
  - **[#160](https://github.com/lennontsky/health-tracker/issues/160)** `feat: criar página e aba de Atividade Física no menu principal` (`Backlog`, `P2`, `M`)
  - **[#162](https://github.com/lennontsky/health-tracker/issues/162)** `refine: definir UX, métricas e privacidade da visão 'Apenas meus' no widget de atividades físicas` (`Backlog`, `P2`, `S`)
- **Calendário Avançado & Agenda:**
  - **[#99](https://github.com/lennontsky/health-tracker/issues/99)** `feat(api): suporte a eventos recorrentes com RRULE, expansão on-the-fly e exceções` (`Backlog`, `P2`, `L`)
  - **[#214](https://github.com/lennontsky/health-tracker/issues/214)** `feat(calendar): permitir selecionar visibilidade pública ou privada para compartilhamento de eventos na família` (`Backlog`, `P2`, `M`)
- **Design System & Padronização:**
  - **[#18](https://github.com/lennontsky/health-tracker/issues/18)** `refactor(web): criar componente reutilizável Textarea no design system` (`Backlog`, `P2`, `S`)
  - **[#27](https://github.com/lennontsky/health-tracker/issues/27)** `feat(web): padronizar filtro DateRangePicker nos dashboards de métricas` (`Backlog`, `P2`, `S`)
- **Saúde Clínica & Lazer:**
  - **[#25](https://github.com/lennontsky/health-tracker/issues/25)** `feat(symptoms): relacionamento entre registros de substâncias e sintomas` (`Backlog`, `P2`, `M`)
  - **[#14](https://github.com/lennontsky/health-tracker/issues/14)** `feat(media): acompanhamento e catálogo de leituras e mídias de lazer (livros, séries e quadrinhos)` (`Backlog`, `P2`, `M`)

---

### 📦 Itens em Amadurecimento / Dump
Os seguintes itens foram movidos para a coluna **Dump** para manter o fluxo de trabalho focado e evitar complexidade desnecessária:
- **Autenticação & Senhas:** [#39](https://github.com/lennontsky/health-tracker/issues/39) (Login local), [#38](https://github.com/lennontsky/health-tracker/issues/38) (Reset administrativo de senhas) e [#36](https://github.com/lennontsky/health-tracker/issues/36) (Controle de acesso por módulo) — descartados em favor de um sistema doméstico 100% aberto e colaborativo.
- **Interatividade Drag-and-Drop (`feature: dnd`):** [#146](https://github.com/lennontsky/health-tracker/issues/146), [#147](https://github.com/lennontsky/health-tracker/issues/147), [#149](https://github.com/lennontsky/health-tracker/issues/149), [#150](https://github.com/lennontsky/health-tracker/issues/150).
- **Outros:** [#209](https://github.com/lennontsky/health-tracker/issues/209) (Registro offline sem sincronização) e [#110](https://github.com/lennontsky/health-tracker/issues/110) (Setup wizard de primeiro acesso).

---

## 📌 Regras de Trabalho em Equipe & Ciclo de Desenvolvimento

1. **Puxando uma issue:** Utilize a skill `/develop-issue <número>` para iniciar a branch padronizada (`feat/issue-<número>/<nome-da-branch>` ou `fix/issue-<número>/<nome-da-branch>`).
2. **Dependências:** Não inicie a issue Web antes de o PR da issue de API correspondente estar aprovado ou mesclado na branch `main`.
3. **Validação Arquitetural Obrigatória:** Execute `node scripts/check-architecture.mjs` e `pnpm build` antes de propor qualquer PR.
4. **Pull Requests:** Todos os PRs devem conter a descrição padronizada, vincular o fechamento da issue usando `Closes #<número>` e seguir a regra de validação manual antes do commit/push.
