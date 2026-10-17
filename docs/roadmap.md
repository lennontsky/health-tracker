# 🗺️ Roadmap de Execução & Arquitetura de Backlog

Este documento define a ordem recomendada de desenvolvimento das issues no **GitHub Projects (Kanban Health Tracker)**, agrupadas por correlação técnica, dependências, prontidão e impacto de UX/Produto.

---

## 🏷️ Mapeamento de Labels de Features

Todas as issues do Backlog, Ready e em execução são categorizadas pelas seguintes tags:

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
| `feature: symptoms` | Sintomas, intensidade, reações adversas e correlações com substâncias |
| `feature: habits` | Rastreamento de hábitos diários e metas de rotina |
| `feature: appointments` | Consultas médicas, especialidades, anexos e agendamentos recorrentes |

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
        O4_4["#110 Wizard de Onboarding Inicial (Backlog)"]
    end

    subgraph Onda5["Onda 5: Atividade Física & Mural Familiar (Ready 🚀)"]
        O5_1["#156 Tag Exercício e Categorias (Ready)"]
        O5_2["#157 Duração e Foto em Exercícios (Ready)"]
        O5_3["#159 Emojis de Reações (Ready)"]
        O5_4["#161 Mural Polaroid na Home (Ready)"]
        O5_5["#160 Página de Atividade Física (Backlog)"]
        O5_1 --> O5_2 --> O5_4
        O5_3 --> O5_4
        O5_4 --> O5_5
    end

    subgraph Onda6["Onda 6: Identidade Familiar, Fotos & Gestão de Acessos"]
        O6_1["~~#37 API Fotos de Perfil (Merged)~~"]
        O6_2["#132 Web Upload e Fotos de Perfil (Backlog)"]
        O6_3["#36 Controle de Acesso a Módulos (Backlog)"]
        O6_4["#38 Alteração e Reset de Senhas (Backlog)"]
        O6_5["#39 Autenticação e Sessão Local (Backlog)"]
        O6_1 --> O6_2
    end

    subgraph Onda7["Onda 7: Saúde Clínica & Nutrição Avançada"]
        O7_0["~~#151 Fix Persistência Subject em Sintomas (Merged)~~"]
        O7_1["#65 API Logs de Biometria (Backlog)"]
        O7_2["#66 Web Ficha Clínica do Membro (Backlog)"]
        O7_3["#10 Tags em Refeições (Backlog)"]
        O7_4["#4 Receitas & Ingredientes (Backlog)"]
        O7_5["#25 Sintomas x Substâncias (Backlog)"]
        O7_6["#101 Consultas Recorrentes (Backlog)"]
        O7_7["#154 Indicador de Doses Diárias (Backlog)"]
        O7_1 --> O7_2
        O7_3 --> O7_4
    end

    subgraph Onda8["Onda 8: Módulo Financeiro & Calendário Familiar"]
        O8_0["~~MVP Financeiro: #98, #100, #133, #142 (Merged)~~"]
        O8_1["#128 Contas Fixas no Calendário (Backlog)"]
        O8_2["#129 Dívidas e Parcelamentos Longos (Backlog)"]
    end

    subgraph Onda9["Onda 9: Hábitos, Listas Avançadas & Interatividade Drag-and-Drop"]
        O9_1["#15 Rastreamento de Hábitos (Backlog)"]
        O9_2["#169 Listas Vinculadas a Eventos (Backlog)"]
        O9_3["#170 Arquivamento de Listas (Backlog)"]
        O9_4["#146, #147, #149, #150 Drag-and-Drop UX (Backlog)"]
    end

    Onda1 --> Onda2 --> Onda3 --> Onda4 --> Onda5 --> Onda6 --> Onda7 --> Onda8 --> Onda9
```

---

### ~~Onda 1: Quick Wins & Bugfixes Visuais (Concluída ✅)~~
> **Objetivo:** Resolver débitos de usabilidade imediata com baixíssimo risco de regressão.

1. ~~**[#108](https://github.com/lennontsky/health-tracker/issues/108)** `fix(web): substituir grid quebrada do seletor de humor por slider linear continuo (-5 a +5)`~~
   - **Status:** `Concluído` (PR [#111](https://github.com/lennontsky/health-tracker/pull/111)) | **Tamanho:** `S` | **Tags:** `feature: mood`, `bug`
   - **Entrega:** Substituiu botões discretos por slider horizontal contínuo com feedback tátil e rótulos descritivos.
2. ~~**[#94](https://github.com/lennontsky/health-tracker/issues/94)** `feat(calendar): Adicionar ação de duplicar evento no modal de detalhes do Calendário`~~
   - **Status:** `Concluído` (PR [#106](https://github.com/lennontsky/health-tracker/pull/106)) | **Tamanho:** `S` | **Tags:** `feature: calendar`
   - **Entrega:** Adicionou ação rápida para duplicar agendamentos preservando metadados e tags.

---

### ~~Onda 2: Visão Familiar de Medicamentos (Concluída ✅)~~
> **Objetivo:** Permitir que o cuidador da casa visualize em um único ponto o status das medicações de todos os membros e pets no dia.

1. ~~**[#112](https://github.com/lennontsky/health-tracker/issues/112)** `feat(api): contratos e endpoints para visão familiar de medicamentos e suporte a escopo no daily-summary`~~
   - **Status:** `Concluído` (PR [#115](https://github.com/lennontsky/health-tracker/pull/115)) | **Tamanho:** `S` | **Tags:** `feature: medications`
   - **Entrega:** Endpoint consolidado `GET /api/medications/family-overview` e suporte a escopo familiar no dashboard diário.
2. ~~**[#113](https://github.com/lennontsky/health-tracker/issues/113)** `feat(web): interface da visão familiar de medicamentos e toggle no widget diário da Home`~~
   - **Status:** `Concluído` (PR [#116](https://github.com/lennontsky/health-tracker/pull/116)) | **Tamanho:** `S` | **Tags:** `feature: medications`, `feature: home`
   - **Entrega:** Toggle "Apenas eu / Família" no widget da Home e visão agregada no painel de membros.

---

### Onda 3: Dashboard & Padronização de Interface (Em Andamento 🟡)
> **Objetivo:** Flexibilizar o dashboard da Home e criar componentes reutilizáveis para evitar retrabalho nas telas futuras.

1. ~~**[#87](https://github.com/lennontsky/health-tracker/issues/87)** `feat(web): permitir personalização e reordenação dos atalhos rápidos da tela inicial`~~
   - **Status:** `Concluído` (PR [#124](https://github.com/lennontsky/health-tracker/pull/124)) | **Tamanho:** `S` | **Tags:** `feature: home`
   - **Entrega:** Reordenação e personalização de atalhos da tela inicial persistidos localmente.
2. **[#140](https://github.com/lennontsky/health-tracker/issues/140)** `feat(api): incluir medicamentos concluídos do dia no payload do daily-summary`
   - **Status:** `Ready` | **Tamanho:** `S` | **Tags:** `feature: medications`, `feature: home`
   - **Racional:** Disponibilizar os itens já tomados no payload do resumo diário para enriquecer a experiência do widget sem requisições adicionais.
3. **[#22](https://github.com/lennontsky/health-tracker/issues/22)** `feat(home): destacar eventos futuros na Linha do Tempo Diária com estilo planejado`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: home`, `feature: calendar`
4. **[#18](https://github.com/lennontsky/health-tracker/issues/18)** `refactor(web): criar componente reutilizável Textarea no design system`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: design-system`
5. **[#27](https://github.com/lennontsky/health-tracker/issues/27)** `feat(web): padronizar filtro DateRangePicker nos dashboards de métricas`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: design-system`

---

### Onda 4: Ciclo de Vida, Integridade de Dados & Onboarding (Em Execução 🔄)
> **Objetivo:** Oferecer segurança contra perdas de dados, assegurar integridade de listas/tags e guiar novos usuários.

1. ~~**[#109](https://github.com/lennontsky/health-tracker/issues/109)** `feat(api,web): Backup e Restauração de Dados em formato JSON`~~
   - **Status:** `Concluído` (PR [#168](https://github.com/lennontsky/health-tracker/pull/168)) | **Tamanho:** `M` | **Tags:** `feature: backup`
   - **Entrega:** Exportação completa das tabelas em arquivo JSON sanitizado e restauração transacional com recálculo de hashes e validação Zod.
2. **[#145](https://github.com/lennontsky/health-tracker/issues/145)** `fix(lists): listas marcadas como privadas aparecem para outros usuários`
   - **Status:** `In progress` | **Tamanho:** `M` | **Tags:** `bug`
   - **Racional:** Garantir isolamento rígido de visibilidade de listas privadas por membro (`subject_id`).
3. **[#125](https://github.com/lennontsky/health-tracker/issues/125)** `fix(api): deduplicação segura de tags legadas, migração de vínculos e validação de unicidade`
   - **Status:** `Ready` | **Tamanho:** `S` | **Tags:** `bug`
   - **Racional:** Sanitizar duplicidades de tags acumuladas no banco SQLite e garantir índice único com integridade referencial.
4. **[#110](https://github.com/lennontsky/health-tracker/issues/110)** `feat(web): Wizard de Setup Inicial (Onboarding) no primeiro acesso`
   - **Status:** `Backlog` | **Tamanho:** `M` | **Tags:** `feature: onboarding`
   - **Racional:** Fluxo guiado de primeiro acesso para criar perfil do admin, adicionar membros e configurar primeiros medicamentos/rotinas.

---

### Onda 5: Atividade Física & Mural Familiar (Próxima Entrega / Ready 🚀)
> **Objetivo:** Introduzir o registro social e visual de exercícios físicos na rotina da família, estimulando engajamento e constância.

1. **[#156](https://github.com/lennontsky/health-tracker/issues/156)** `feat: configurar tag 'Exercício' em produção e criar seletor de categorias de atividade física`
   - **Status:** `Ready` | **Tamanho:** `S`
   - **Escopo:** Garantir a tag de sistema 'Exercício' e categorias padronizadas (Caminhada, Musculação, Corrida, Ciclismo, Yoga, etc.).
2. **[#157](https://github.com/lennontsky/health-tracker/issues/157)** `feat(calendar): adicionar campos de categoria, duração e foto para eventos com tag 'Exercício'`
   - **Status:** `Ready` | **Tamanho:** `M` | **Tags:** `feature: calendar`
   - **Escopo:** Extensão do schema e formulário de eventos para registrar modalidade, minutos praticados e foto do treino.
3. **[#159](https://github.com/lennontsky/health-tracker/issues/159)** `feat(family): gerenciar customização dos 5 emojis de reações de atividades físicas`
   - **Status:** `Ready` | **Tamanho:** `S` | **Tags:** `feature: family`
   - **Escopo:** Permitir que a família personalize os 5 emojis usados para reagir aos treinos postados no mural.
4. **[#161](https://github.com/lennontsky/health-tracker/issues/161)** `feat(home): mural de atividades da família em estilo álbum polaroid com reações e frequência semanal`
   - **Status:** `Ready` | **Tamanho:** `M` | **Tags:** `feature: home`
   - **Escopo:** Widget visual na Home com cards em formato de foto polaroid, contadores de frequência semanal e reações interativas em tempo real.
5. **[#160](https://github.com/lennontsky/health-tracker/issues/160)** `feat: criar página e aba de Atividade Física no menu principal`
   - **Status:** `Backlog` | **Tamanho:** `M`
   - **Escopo:** Visão dedicada com histórico completo de treinos, métricas agregadas por membro e evolução mensal.

---

### Onda 6: Identidade Familiar, Fotos & Gestão de Acessos
> **Objetivo:** Personalização visual dos membros da casa e controle de acesso granular por papel (adulto, jovem, cuidador).

1. ~~**[#37](https://github.com/lennontsky/health-tracker/issues/37)** `feat(api): upload e suporte a persistência de fotos de perfil para membros e dependentes`~~
   - **Status:** `Concluído` (PR [#131](https://github.com/lennontsky/health-tracker/pull/131)) | **Tamanho:** `S` | **Tags:** `feature: family`
   - **Entrega:** Storage local e rotas de upload para avatar de membros e dependentes.
2. **[#132](https://github.com/lennontsky/health-tracker/issues/132)** `feat(web): interface de upload e exibição de fotos de perfil para membros e dependentes`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: family`
   - **Escopo:** Componente de preview, corte e avatar exibido nos seletores de perfil e cabeçalhos.
3. **[#36](https://github.com/lennontsky/health-tracker/issues/36)** `feat(family): controle de acesso a módulos por membro da família`
   - **Status:** `Backlog` | **Tamanho:** `M` | **Tags:** `feature: family`
4. **[#38](https://github.com/lennontsky/health-tracker/issues/38)** `feat(family): fluxo de alteração e reset administrativo de senhas`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: family`
5. **[#39](https://github.com/lennontsky/health-tracker/issues/39)** `feat(auth): sistema de autenticação local e controle de sessão`
   - **Status:** `Backlog` | **Tamanho:** `M` | **Tags:** `feature: family`

---

### Onda 7: Saúde Clínica & Nutrição Avançada
> **Objetivo:** Expandir a capacidade de acompanhamento médico e nutricional com granularidade alta e correlação sintomática.

1. **Correções & Estabilidade de Sintomas:**
   - ~~**[#151](https://github.com/lennontsky/health-tracker/issues/151)** `fix(api): persistir subjectId na criacao de sintomas e logs de sintomas`~~
     - **Status:** `Concluído` (PR [#171](https://github.com/lennontsky/health-tracker/pull/171)) | **Tags:** `feature: symptoms`, `bug`
2. **Biometria & Ficha Clínica:**
   - **[#65](https://github.com/lennontsky/health-tracker/issues/65)** `feat(api): infraestrutura, schemas e rotas de logs de biometria` (Backend) | **Status:** `Backlog` | **Tamanho:** `M`
   - **[#66](https://github.com/lennontsky/health-tracker/issues/66)** `feat(web): página de Ficha Clínica e resumo médico do membro` (Frontend - consome #65) | **Status:** `Backlog` | **Tamanho:** `M`
3. **Nutrição & Receitas:**
   - **[#10](https://github.com/lennontsky/health-tracker/issues/10)** `feat(meals): suporte a tags e categorização nutricional em refeições` | **Status:** `Backlog` | **Tamanho:** `S`
   - **[#4](https://github.com/lennontsky/health-tracker/issues/4)** `feat(meals): cadastro de receitas, ingredientes e consumo fracionado` | **Status:** `Backlog` | **Tamanho:** `M`
4. **Correlações e Acompanhamento:**
   - **[#25](https://github.com/lennontsky/health-tracker/issues/25)** `feat(symptoms): relacionamento entre registros de substâncias e sintomas` | **Status:** `Backlog`
   - **[#101](https://github.com/lennontsky/health-tracker/issues/101)** `feat(appointments): suporte a recorrência para agendamento de consultas médicas` | **Status:** `Backlog`
   - **[#154](https://github.com/lennontsky/health-tracker/issues/154)** `fix(web): exibir indicador de doses diárias na listagem de medicamentos` | **Status:** `Backlog`

---

### Onda 8: Módulo Financeiro & Gestão Integrada
> **Objetivo:** Acompanhamento financeiro familiar integrado ao calendário e visão orçamentária doméstica.

1. ~~**MVP Financeiro (Concluído ✅):** Transações de receitas e despesas, categorias, parcelamentos e visão mensal (Issues #98, #100, #133, #142 implementadas).~~
2. **Evolução & Sincronização de Contas:**
   - **[#128](https://github.com/lennontsky/health-tracker/issues/128)** `[Módulo Financeiro] Integração de Contas Fixas com o Calendário Familiar` | **Status:** `Backlog` | **Tamanho:** `M`
   - **[#129](https://github.com/lennontsky/health-tracker/issues/129)** `[Módulo Financeiro] Controle de Dívidas, Empréstimos e Parcelamentos Longos` | **Status:** `Backlog` | **Tamanho:** `M`

---

### Onda 9: Hábitos, Listas Avançadas & Interatividade Drag-and-Drop
> **Objetivo:** Rotinas comportamentais, listas compartilhadas e experiência moderna de interação fluida.

1. **[#15](https://github.com/lennontsky/health-tracker/issues/15)** `feat(habits): módulo de rastreamento de hábitos e metas de rotina` | **Status:** `Backlog`
2. **[#169](https://github.com/lennontsky/health-tracker/issues/169)** `feat(calendar/lists): sugerir e vincular criacao de listas personalizadas a eventos da agenda` | **Status:** `Backlog`
3. **[#170](https://github.com/lennontsky/health-tracker/issues/170)** `feat(lists): suporte a arquivamento e visualizacao de listas arquivadas` | **Status:** `Backlog`
4. **Pacote de Interatividade Drag-and-Drop:**
   - **[#146](https://github.com/lennontsky/health-tracker/issues/146)** `feat(dnd): drag‑and‑drop no calendário (abrir modal)`
   - **[#147](https://github.com/lennontsky/health-tracker/issues/147)** `feat(dnd): suporte a drag‑and‑drop para mouse e touch`
   - **[#149](https://github.com/lennontsky/health-tracker/issues/149)** `feat(dnd): lista reordenável`
   - **[#150](https://github.com/lennontsky/health-tracker/issues/150)** `feat(dnd): reordenar botões do menu`

---

## 📌 Regras de Trabalho em Equipe & Ciclo de Desenvolvimento

1. **Puxando uma issue:** Utilize a skill `/develop-issue <número>` para iniciar a branch padronizada (`feat/issue-<número>/<nome-da-branch>` ou `fix/issue-<número>/<nome-da-branch>`).
2. **Dependências:** Não inicie a issue Web antes de o PR da issue de API correspondente estar aprovado ou mesclado na branch `main`.
3. **Validação Arquitetural Obrigatória:** Execute `node scripts/check-architecture.mjs` e `pnpm build` antes de propor qualquer PR.
4. **Pull Requests:** Todos os PRs devem conter a descrição padronizada, vincular o fechamento da issue usando `Closes #<número>` e seguir a regra de validação manual antes do commit/push.
