# 🗺️ Roadmap de Execução & Arquitetura de Backlog

Este documento define a ordem recomendada de desenvolvimento das issues no **GitHub Projects (Kanban Health Tracker)**, agrupadas por correlação técnica, dependências, prontidão e impacto de UX/Produto.

---

## 🏷️ Mapeamento de Labels de Features

Todas as issues do Backlog, Refine, Ready e em execução são categorizadas pelas seguintes tags:

| Label | Domínio / Escopo |
| :--- | :--- |
| `feature: medications` | Medicamentos, prescrições, tomadas diárias e visão consolidada familiar |
| `feature: home` | Tela inicial, widgets de resumo diário, atalhos rápidos e timeline |
| `feature: calendar` | Calendário integrado, eventos manuais, duplicação e visualizações |
| `feature: mood` | Slider e registro contínuo de humor, tags e notas reflexivas |
| `feature: design-system` | Componentes compartilhados (`Textarea`, `DateRangePicker`, form controls) |
| `feature: backup` | Exportação e restauração completa de dados em JSON local |
| `feature: onboarding` | Wizard de primeiro acesso e setup inicial dos membros da casa |
| `feature: biometrics` | Sinais vitais, glicemia, pressão e ficha médica consolidada |
| `feature: family` | Membros da família, perfis, fotos e autenticação/permissões |
| `feature: meals` | Refeições, nutrição, categorização por tags e receitas/ingredientes |
| `feature: symptoms` | Sintomas, intensidade, ciclo menstrual e reações adversas |
| `feature: habits` | Rastreamento de hábitos diários, planejador de rotina e metas |
| `feature: appointments` | Consultas médicas, especialidades, anexos e agendamentos recorrentes |
| `feature: lists` | Módulo de Listas Personalizadas e Tarefas |
| `feature: dnd` | Interatividade Drag-and-Drop (atualmente em backlog exploratório/Dump) |

---

## 🌊 Ondas de Desenvolvimento (Sequenciamento Lógico)

```mermaid
flowchart TD
    subgraph Onda1["~~Onda 1: Quick Wins & Usabilidade (Concluída ✅)~~"]
        O1_1["~~#108 Slider Linear de Humor (Merged)~~"]
        O1_2["~~#94 Duplicar Evento no Calendário (Merged)~~"]
    end

    subgraph Onda2["~~Onda 2: Visão Familiar de Medicamentos (Concluída ✅)~~"]
        O2_1["~~#112 API Visão Familiar (Merged)~~"]
        O2_2["~~#113 Web Visão Familiar & Widget Home (Merged)~~"]
        O2_1 --> O2_2
    end

    subgraph Onda3["Onda 3: Dashboard & Design System (Em Andamento 🟡)"]
        O3_1["~~#87 Atalhos Rápidos da Home (Merged)~~"]
        O3_2["#140 API Concluídos no Daily Summary (Ready)"]
        O3_3["#22 Eventos Futuros na Home (Backlog)"]
        O3_4["#18 Componente Textarea DS (Backlog)"]
        O3_5["#27 Filtro DateRangePicker DS (Backlog)"]
    end

    subgraph Onda4["Onda 4: Ciclo de Vida & Integridade de Dados (Em Andamento 🔄)"]
        O4_1["~~#109 Backup & Restauração JSON (Merged)~~"]
        O4_2["#145 Isolamento de Listas Privadas (In Progress)"]
        O4_3["#125 Deduplicação de Tags Legadas (Ready)"]
        O4_4["#110 Wizard de Onboarding Inicial (Dump/Aguardando)"]
    end

    subgraph Onda5["Onda 5: Quick Wins de Usabilidade & Infra Local (Ativa / Em Refino 🚀)"]
        O5_1["#132 Web Fotos de Perfil (Refine P0)"]
        O5_2["#210 Health Check da API Local (Ready P0)"]
        O5_3["#107 Emojis nos Eventos da Agenda (Refine P0)"]
        O5_4["#169 Listas Vinculadas a Eventos (Refine P1)"]
    end

    subgraph Onda6["Onda 6: Saúde Clínica & Gestão de Tempo da Casa (Próxima Prioridade 🩺)"]
        O6_1["#114 Rastreamento de Ciclo Menstrual (Backlog P0)"]
        O6_2["#118 Planejador de Rotina e Tempo (Ready P0)"]
        O6_3["#15 Rastreamento de Hábitos e Metas (Ready P0)"]
        O6_2 -.-> O6_3
    end

    subgraph Onda7["Onda 7: Atividade Física & Mural Familiar (Social 🏃)"]
        O7_1["#161 Mural Polaroid na Home (In Progress)"]
        O7_2["#156 Tag Exercício e Categorias (Backlog)"]
        O7_3["#159 Emojis de Reações (Backlog)"]
        O7_4["#160 Página de Atividade Física (Backlog)"]
        O7_5["#162 UX Apenas Meus no Widget (Backlog)"]
        O7_1 --> O7_2 --> O7_4
    end

    subgraph Onda8["Onda 8: Gestão Familiar, Identidade & Segurança 👨‍👩‍👧"]
        O8_1["#39 Autenticação e Sessão Local (Waiting for Review)"]
        O8_2["#36 Controle de Acesso a Módulos (Backlog)"]
        O8_3["#38 Alteração e Reset de Senhas (Backlog)"]
    end

    subgraph Onda9["Onda 9: Calendário Avançado & Recorrência RRULE 📅"]
        O9_1["#99 Recorrência de Eventos RRULE (Backlog)"]
        O9_2["#101 Recorrência em Consultas Médicas (Backlog)"]
        O9_3["#128 Contas Fixas no Calendário (Backlog)"]
    end

    subgraph Onda10["Onda 10: Listas, Mídias de Lazer & Nutrição Avançada 📚"]
        O10_1["#170 Arquivamento de Listas (Backlog)"]
        O10_2["#14 Catálogo de Séries e Livros (Backlog)"]
        O10_3["#10 Tags em Refeições (Backlog)"]
        O10_4["#4 Receitas & Ingredientes (Backlog)"]
        O10_5["#25 Sintomas x Substâncias (Backlog)"]
    end

    Onda1 --> Onda2 --> Onda3 --> Onda4 --> Onda5 --> Onda6 --> Onda7 --> Onda8 --> Onda9 --> Onda10
```

---

### ~~Onda 1: Quick Wins & Bugfixes Visuais (Concluída ✅)~~
> **Objetivo:** Resolver débitos de usabilidade imediata com baixíssimo risco de regressão.

1. ~~**[#108](https://github.com/lennontsky/health-tracker/issues/108)** `fix(web): substituir grid quebrada do seletor de humor por slider linear continuo (-5 a +5)`~~
   - **Status:** `Concluído` (PR [#111](https://github.com/lennontsky/health-tracker/pull/111)) | **Tamanho:** `S` | **Tags:** `feature: mood`, `bug`
2. ~~**[#94](https://github.com/lennontsky/health-tracker/issues/94)** `feat(calendar): Adicionar ação de duplicar evento no modal de detalhes do Calendário`~~
   - **Status:** `Concluído` (PR [#106](https://github.com/lennontsky/health-tracker/pull/106)) | **Tamanho:** `S` | **Tags:** `feature: calendar`

---

### ~~Onda 2: Visão Familiar de Medicamentos (Concluída ✅)~~
> **Objetivo:** Permitir que o cuidador da casa visualize em um único ponto o status das medicações de todos os membros e pets no dia.

1. ~~**[#112](https://github.com/lennontsky/health-tracker/issues/112)** `feat(api): contratos e endpoints para visão familiar de medicamentos e suporte a escopo no daily-summary`~~
   - **Status:** `Concluído` (PR [#115](https://github.com/lennontsky/health-tracker/pull/115)) | **Tamanho:** `S` | **Tags:** `feature: medications`
2. ~~**[#113](https://github.com/lennontsky/health-tracker/issues/113)** `feat(web): interface da visão familiar de medicamentos e toggle no widget diário da Home`~~
   - **Status:** `Concluído` (PR [#116](https://github.com/lennontsky/health-tracker/pull/116)) | **Tamanho:** `S` | **Tags:** `feature: medications`, `feature: home`

---

### Onda 3: Dashboard & Padronização de Interface (Em Andamento 🟡)
> **Objetivo:** Flexibilizar o dashboard da Home e criar componentes reutilizáveis para evitar retrabalho nas telas futuras.

1. ~~**[#87](https://github.com/lennontsky/health-tracker/issues/87)** `feat(web): permitir personalização e reordenação dos atalhos rápidos da tela inicial`~~
   - **Status:** `Concluído` (PR [#124](https://github.com/lennontsky/health-tracker/pull/124)) | **Tamanho:** `S` | **Tags:** `feature: home`
2. **[#140](https://github.com/lennontsky/health-tracker/issues/140)** `feat(api): incluir medicamentos concluídos do dia no payload do daily-summary`
   - **Status:** `Ready` | **Tamanho:** `S` | **Tags:** `feature: medications`, `feature: home`
3. **[#22](https://github.com/lennontsky/health-tracker/issues/22)** `feat(home): destacar eventos futuros na Linha do Tempo Diária com estilo planejado`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: home`, `feature: calendar`
4. **[#18](https://github.com/lennontsky/health-tracker/issues/18)** `refactor(web): criar componente reutilizável Textarea no design system`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: design-system`
5. **[#27](https://github.com/lennontsky/health-tracker/issues/27)** `feat(web): padronizar filtro DateRangePicker nos dashboards de métricas`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: design-system`

---

### Onda 4: Ciclo de Vida & Integridade de Dados (Em Execução 🔄)
> **Objetivo:** Oferecer segurança contra perdas de dados e integridade em listas privadas e tags.

1. ~~**[#109](https://github.com/lennontsky/health-tracker/issues/109)** `feat(api,web): Backup e Restauração de Dados em formato JSON`~~
   - **Status:** `Concluído` (PR [#168](https://github.com/lennontsky/health-tracker/pull/168)) | **Tamanho:** `M` | **Tags:** `feature: backup`
2. **[#145](https://github.com/lennontsky/health-tracker/issues/145)** `fix(lists): listas marcadas como privadas aparecem para outros usuários`
   - **Status:** `In progress` | **Tamanho:** `M` | **Tags:** `bug`
3. **[#125](https://github.com/lennontsky/health-tracker/issues/125)** `fix(api): deduplicação segura de tags legadas, migração de vínculos e validação de unicidade`
   - **Status:** `Ready` | **Tamanho:** `S` | **Tags:** `bug`

---

### Onda 5: Quick Wins de Usabilidade & Infra Local (Ativa / Em Refino 🚀)
> **Objetivo:** Melhorias imediatas de alta percepção de valor: avatares visuais, feedback de conexão LAN e usabilidade ágil de agenda/listas.

1. **[#132](https://github.com/lennontsky/health-tracker/issues/132)** `feat(web): interface de upload e exibição de fotos de perfil para membros e dependentes`
   - **Status:** `Refine` | **Prioridade:** `P0` | **Tamanho:** `S` | **Tags:** `feature: family`
   - **Escopo:** Componente de preview, corte e exibição do avatar nos seletores de perfil e cabeçalhos.
2. **[#210](https://github.com/lennontsky/health-tracker/issues/210)** `feat(infra/web): indicador visual de status de conexão e health check da API local`
   - **Status:** `Ready` | **Prioridade:** `P0` | **Tamanho:** `S` | **Tags:** `feature: home`
   - **Escopo:** Ping periódico na API local e indicador visual de conectividade na rede doméstica.
3. **[#107](https://github.com/lennontsky/health-tracker/issues/107)** `feat(calendar): permitir seleção de ícone ou emoji nos eventos do calendário`
   - **Status:** `Refine` | **Prioridade:** `P0` | **Tamanho:** `S` | **Tags:** `feature: calendar`
   - **Escopo:** Seletor de emoji ao criar/editar eventos e renderização destacada nas visões mensal e semanal.
4. **[#169](https://github.com/lennontsky/health-tracker/issues/169)** `feat(calendar/lists): sugerir e vincular criacao de listas personalizadas a eventos da agenda`
   - **Status:** `Refine` | **Prioridade:** `P1` | **Tamanho:** `M` | **Tags:** `feature: calendar`, `feature: lists`
   - **Escopo:** Ação rápida para anexar ou criar checklists vinculadas a compromissos do calendário.

---

### Onda 6: Saúde Clínica & Gestão de Tempo da Casa (Próxima Prioridade 🩺)
> **Objetivo:** Registro de ciclo menstrual 100% privado e distribuição equilibrada de tempo/hábitos da rotina familiar.

1. **[#114](https://github.com/lennontsky/health-tracker/issues/114)** `feat(cycle): módulo de rastreamento de ciclo menstrual, sintomas e fluxo`
   - **Status:** `Backlog` | **Prioridade:** `P0` | **Tamanho:** `M` | **Tags:** `feature: symptoms`
   - **Escopo:** Registro de fluxo, intensidade, sintomas físicos/emocionais e histórico cíclico local.
2. **[#118](https://github.com/lennontsky/health-tracker/issues/118)** `feat(routine): planejador de distribuição de rotina e metas de tempo por área da vida`
   - **Status:** `Ready` | **Prioridade:** `P0` | **Tamanho:** `M` | **Tags:** `feature: habits`
   - **Escopo:** Balanceamento semanal de horas entre trabalho, sono, exercícios, família e lazer com metas de tempo.
3. **[#15](https://github.com/lennontsky/health-tracker/issues/15)** `feat(habits): módulo de rastreamento de hábitos e metas de rotina`
   - **Status:** `Ready` | **Prioridade:** `P0` | **Tamanho:** `G` | **Tags:** `feature: habits`

---

### Onda 7: Atividade Física & Mural Familiar (Social 🏃)
> **Objetivo:** Introduzir o registro social e visual de exercícios físicos na rotina da família.

1. **[#161](https://github.com/lennontsky/health-tracker/issues/161)** `feat(home): mural de atividades da família em estilo álbum polaroid com reações e frequência semanal`
   - **Status:** `In progress` | **Tamanho:** `M` | **Tags:** `feature: home`
2. **[#156](https://github.com/lennontsky/health-tracker/issues/156)** `feat: configurar tag 'Exercício' em produção e criar seletor de categorias de atividade física`
   - **Status:** `Backlog` | **Tamanho:** `S`
3. **[#159](https://github.com/lennontsky/health-tracker/issues/159)** `feat(family): gerenciar customização dos 5 emojis de reações de atividades físicas`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: family`
4. **[#160](https://github.com/lennontsky/health-tracker/issues/160)** `feat: criar página e aba de Atividade Física no menu principal`
   - **Status:** `Backlog` | **Tamanho:** `M`
5. **[#162](https://github.com/lennontsky/health-tracker/issues/162)** `refine: definir UX, métricas e privacidade da visão 'Apenas meus' no widget de atividades físicas`
   - **Status:** `Backlog` | **Tags:** `feature: home`

---

### Onda 8: Gestão Familiar, Identidade & Segurança 👨‍👩‍👧
> **Objetivo:** Autenticação local robusta, controle de senhas e matriz de permissões por módulo.

1. **[#39](https://github.com/lennontsky/health-tracker/issues/39)** `feat(auth): sistema de autenticação local e controle de sessão`
   - **Status:** `Waiting for Review` | **Tamanho:** `M` | **Tags:** `feature: family`
2. **[#36](https://github.com/lennontsky/health-tracker/issues/36)** `feat(family): controle de acesso a módulos por membro da família`
   - **Status:** `Backlog` | **Tamanho:** `M` | **Tags:** `feature: family`
3. **[#38](https://github.com/lennontsky/health-tracker/issues/38)** `feat(family): fluxo de alteração e reset administrativo de senhas`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: family`

---

### Onda 9: Calendário Avançado & Recorrência RRULE 📅
> **Objetivo:** Motor de recorrência para eventos, consultas médicas periódicas e contas do mês.

1. **[#99](https://github.com/lennontsky/health-tracker/issues/99)** `feat(api): suporte a eventos recorrentes com RRULE, expansão on-the-fly e exceções`
   - **Status:** `Backlog` | **Tamanho:** `L` | **Tags:** `feature: calendar`
2. **[#101](https://github.com/lennontsky/health-tracker/issues/101)** `feat(appointments): suporte a recorrência para agendamento de consultas médicas`
   - **Status:** `Backlog` | **Tamanho:** `M` | **Tags:** `feature: appointments`
3. **[#128](https://github.com/lennontsky/health-tracker/issues/128)** `[Módulo Financeiro] Integração de Contas Fixas com o Calendário Familiar`
   - **Status:** `Backlog` | **Tamanho:** `M`

---

### Onda 10: Planejador de Refeições, Mídias de Lazer & Nutrição Avançada 📚
> **Objetivo:** Funcionalidades de suporte ao estilo de vida, planejamento alimentar da casa e aprofundamento nutricional.

1. **[#218](https://github.com/lennontsky/health-tracker/issues/218)** `feat(meals): Planejador Semanal de Refeições da Família (Meal Planner)`
   - **Status:** `Backlog` | **Tamanho:** `M` | **Tags:** `feature: meals`
   - **Escopo:** Matriz semanal interativa de 4 slots por dia, flexibilidade para receitas ou texto livre, clonagem de semana anterior e confirmação de consumo em 1 clique.

2. **[#170](https://github.com/lennontsky/health-tracker/issues/170)** `feat(lists): suporte a arquivamento e visualizacao de listas arquivadas`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: lists`
3. **[#14](https://github.com/lennontsky/health-tracker/issues/14)** `feat(media): acompanhamento e catálogo de leituras e mídias de lazer (livros, séries e quadrinhos)`
   - **Status:** `Backlog` | **Tamanho:** `M`
4. **[#10](https://github.com/lennontsky/health-tracker/issues/10)** `feat(meals): suporte a tags e categorização nutricional em refeições`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: meals`
5. **[#4](https://github.com/lennontsky/health-tracker/issues/4)** `feat(meals): cadastro de receitas, ingredientes e consumo fracionado`
   - **Status:** `Backlog` | **Tamanho:** `M` | **Tags:** `feature: meals`
6. **[#25](https://github.com/lennontsky/health-tracker/issues/25)** `feat(symptoms): relacionamento entre registros de substâncias e sintomas`
   - **Status:** `Backlog` | **Tags:** `feature: symptoms`

---

### 📦 Itens em Amadurecimento / Dump
Os seguintes itens foram movidos para a coluna **Dump** para despoluir o backlog ativo:
* **[#146](https://github.com/lennontsky/health-tracker/issues/146)**, **[#147](https://github.com/lennontsky/health-tracker/issues/147)**, **[#149](https://github.com/lennontsky/health-tracker/issues/149)**, **[#150](https://github.com/lennontsky/health-tracker/issues/150)**: Pacote de interatividade Drag-and-Drop (`feature: dnd`).
* **[#209](https://github.com/lennontsky/health-tracker/issues/209)**: `registro offline` (aguardando detalhamento de sincronização).

---

## 📌 Regras de Trabalho em Equipe & Ciclo de Desenvolvimento

1. **Puxando uma issue:** Utilize a skill `/develop-issue <número>` para iniciar a branch padronizada (`feat/issue-<número>/<nome-da-branch>` ou `fix/issue-<número>/<nome-da-branch>`).
2. **Dependências:** Não inicie a issue Web antes de o PR da issue de API correspondente estar aprovado ou mesclado na branch `main`.
3. **Validação Arquitetural Obrigatória:** Execute `node scripts/check-architecture.mjs` e `pnpm build` antes de propor qualquer PR.
4. **Pull Requests:** Todos os PRs devem conter a descrição padronizada, vincular o fechamento da issue usando `Closes #<número>` e seguir a regra de validação manual antes do commit/push.
