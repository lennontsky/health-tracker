# 🗺️ Roadmap de Execução & Arquitetura de Backlog

Este documento define a ordem recomendada de desenvolvimento das issues no **GitHub Projects (Kanban Health Tracker)**, agrupadas por correlação técnica, dependências e impacto de UX/Produto.

---

## 🏷️ Mapeamento de Labels de Features

Todas as issues do Backlog e Ready são categorizadas pelas seguintes tags:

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
    subgraph Onda1["Onda 1: Quick Wins & Bugfixes Visuais"]
        O1_1["#108 Slider Linear de Humor (Ready)"]
        O1_2["#94 Duplicar Evento no Calendário (Ready)"]
    end

    subgraph Onda2["Onda 2: Visão Familiar de Medicamentos"]
        O2_1["#112 API Visão Familiar (Ready)"]
        O2_2["#113 Web Visão Familiar & Widget Home (Backlog)"]
        O2_1 --> O2_2
    end

    subgraph Onda3["Onda 3: Dashboard & Design System"]
        O3_1["#87 Atalhos Rápidos da Home (Ready)"]
        O3_2["#22 Eventos Futuros na Home (Backlog)"]
        O3_3["#18 Componente Textarea DS (Backlog)"]
        O3_4["#27 Filtro DateRangePicker DS (Backlog)"]
    end

    subgraph Onda4["Onda 4: Ciclo de Vida & Dados"]
        O4_1["#109 Backup & Restauração JSON (Ready)"]
        O4_2["#110 Wizard de Onboarding (Ready)"]
    end

    subgraph Onda5["Onda 5: Saúde Clínica & Nutrição"]
        O5_1["#65 API Logs de Biometria (Backlog)"]
        O5_2["#66 Web Ficha Clínica do Membro (Backlog)"]
        O5_1 --> O5_2
        O5_3["#10 Tags em Refeições (Backlog)"]
        O5_4["#4 Receitas & Ingredientes (Backlog)"]
        O5_3 --> O5_4
        O5_5["#25 Sintomas x Substâncias (Backlog)"]
        O5_6["#101 Consultas Recorrentes (Backlog)"]
    end

    subgraph Onda6["Onda 6: Hábitos & Autenticação Multi-Perfil"]
        O6_1["#15 Rastreamento de Hábitos (Backlog)"]
        O6_2["#39 Login com PIN/Senha (Backlog)"]
        O6_3["#38 Recuperação de Acesso (Backlog)"]
        O6_4["#36 Permissões por Papel (Backlog)"]
        O6_5["#37 Upload/Foto Perfil (Done)"]
    end

    Onda1 --> Onda2 --> Onda3 --> Onda4 --> Onda5 --> Onda6
```

---

### Onda 1: Quick Wins & Bugfixes Visuais (Entrega Imediata)
> **Objetivo:** Resolver débitos de usabilidade imediata com baixíssimo risco de regressão.

1. **[#108](https://github.com/lennontsky/health-tracker/issues/108)** `fix(web): substituir grid quebrada do seletor de humor por slider linear continuo (-5 a +5)`
   - **Status:** `Ready` | **Tamanho:** `S` | **Tags:** `feature: mood`, `bug`
   - **Racional:** Corrige a visualização do modal de humor no mobile e desktop, padronizando a escala clínica contínua.
2. **[#94](https://github.com/lennontsky/health-tracker/issues/94)** `feat(calendar): Adicionar ação de duplicar evento no modal de detalhes do Calendário`
   - **Status:** `Ready` | **Tamanho:** `S` | **Tags:** `feature: calendar`
   - **Racional:** Adiciona atalho "Duplicar" pré-preenchendo o formulário de evento para o mesmo dia ou dia seguinte.

---

### Onda 2: Visão Familiar de Medicamentos (Continuidade de Módulo)
> **Objetivo:** Permitir que o cuidador da casa visualize em um único ponto o status das medicações de todos os membros e pets no dia.

1. **[#112](https://github.com/lennontsky/health-tracker/issues/112)** `feat(api): contratos e endpoints para visão familiar de medicamentos e suporte a escopo no daily-summary`
   - **Status:** `Ready` | **Tamanho:** `S` | **Tags:** `feature: medications`
   - **Escopo:** Cria `GET /api/medications/family-overview` e adiciona query param `scope=family` no `/api/dashboard/daily-summary`.
2. **[#113](https://github.com/lennontsky/health-tracker/issues/113)** `feat(web): interface da visão familiar de medicamentos e toggle no widget diário da Home`
   - **Status:** `Backlog` (Mover para `Ready` após #112) | **Tamanho:** `S` | **Tags:** `feature: medications`, `feature: home`
   - **Dependência:** Depende da API da #112.
   - **Escopo:** Tabela/cards de membros na página `/membros` com progresso de tomadas e toggle "Apenas eu / Toda a família" no widget da Home.

---

### Onda 3: Dashboard & Padronização de Interface (Design System)
> **Objetivo:** Flexibilizar o dashboard da Home e criar componentes reutilizáveis para evitar retrabalho nas telas futuras.

1. **[#87](https://github.com/lennontsky/health-tracker/issues/87)** `feat(web): permitir personalização e reordenação dos atalhos rápidos da tela inicial`
   - **Status:** `Ready` | **Tamanho:** `S` | **Tags:** `feature: home`
   - **Racional:** Permite ao usuário escolher quais atalhos aparecem no topo da Home (persistido no `localStorage`).
2. **[#22](https://github.com/lennontsky/health-tracker/issues/22)** `feat(home): destacar eventos futuros na Linha do Tempo Diária com estilo planejado`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: home`, `feature: calendar`
3. **[#18](https://github.com/lennontsky/health-tracker/issues/18)** `refactor(web): criar componente reutilizável Textarea no design system`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: design-system`
4. **[#27](https://github.com/lennontsky/health-tracker/issues/27)** `feat(web): padronizar filtro DateRangePicker nos dashboards de métricas`
   - **Status:** `Backlog` | **Tamanho:** `S` | **Tags:** `feature: design-system`

---

### Onda 4: Confiabilidade de Dados & Primeiro Acesso
> **Objetivo:** Oferecer segurança ao usuário local contra perdas de dados e proporcionar boa experiência inicial.

1. **[#109](https://github.com/lennontsky/health-tracker/issues/109)** `feat(api,web): Backup e Restauração de Dados em formato JSON`
   - **Status:** `Ready` | **Tamanho:** `M` | **Tags:** `feature: backup`
   - **Racional:** Exportar e restaurar SQLite de forma íntegra via arquivo JSON baixável pelo navegador.
2. **[#110](https://github.com/lennontsky/health-tracker/issues/110)** `feat(web): Wizard de Setup Inicial (Onboarding) no primeiro acesso`
   - **Status:** `Ready` | **Tamanho:** `M` | **Tags:** `feature: onboarding`
   - **Racional:** Fluxo guiado de primeiro acesso para criar perfil do admin, adicionar membros e configurar primeiros medicamentos/rotinas.

---

### Onda 5: Saúde Clínica & Nutrição
> **Objetivo:** Expandir a capacidade de acompanhamento médico e nutricional com granularidade alta.

1. **Biometria & Ficha Clínica:**
   - **[#65](https://github.com/lennontsky/health-tracker/issues/65)** `feat(api): infraestrutura, schemas e rotas de logs de biometria` (Backend)
   - **[#66](https://github.com/lennontsky/health-tracker/issues/66)** `feat(web): página de Ficha Clínica e resumo médico do membro` (Frontend - consome #65)
2. **Nutrição & Receitas:**
   - **[#10](https://github.com/lennontsky/health-tracker/issues/10)** `feat(meals): suporte a tags e categorização nutricional em refeições` (Base)
   - **[#4](https://github.com/lennontsky/health-tracker/issues/4)** `feat(meals): cadastro de receitas, ingredientes e consumo fracionado` (Expansão de #10)
3. **Correlações e Agendamentos:**
   - **[#25](https://github.com/lennontsky/health-tracker/issues/25)** `feat(symptoms): relacionamento entre registros de substâncias e sintomas`
   - **[#101](https://github.com/lennontsky/health-tracker/issues/101)** `feat(appointments): suporte a recorrência para agendamento de consultas médicas`

---

### Onda 6: Hábitos & Autenticação Multi-Perfil (Fase 2)
> **Objetivo:** Segurança granular e separação por membros familiares (crianças, adultos, pets).

1. **[#15](https://github.com/lennontsky/health-tracker/issues/15)** `feat(habits): módulo de rastreamento de hábitos e metas de rotina`
2. **Trilha de Autenticação Familiar:**
   - **[#39](https://github.com/lennontsky/health-tracker/issues/39)** `feat(auth): login individualizado por PIN ou senha por membro da família`
   - **[#38](https://github.com/lennontsky/health-tracker/issues/38)** `feat(auth): recuperação de acesso do administrador e troca de PIN/senha`
   - **[#36](https://github.com/lennontsky/health-tracker/issues/36)** `feat(family): sistema de permissões por perfil (admin, adulto, criança, pet)`
   - **[#37](https://github.com/lennontsky/health-tracker/issues/37)** ~~`feat(family): upload e corte de foto de perfil com preview local`~~ *(Concluído / Duplicado com #158)*

---

## 📌 Regras de Trabalho em Equipe

1. **Puxando uma issue:** Utilize a skill `/develop-issue <número>` para iniciar a branch padronizada (`feat/issue-<número>/<nome-da-branch>` ou `fix/issue-<número>/<nome-da-branch>`).
2. **Dependências:** Não inicie a issue Web antes de o PR da issue de API correspondente estar aprovado ou mesclado.
3. **Pull Requests:** Todos os PRs devem fechar suas issues usando a sintaxe padrão `Closes #<número>` e passar na validação local de lint e build (`pnpm build`).
