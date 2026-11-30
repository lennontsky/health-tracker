# Documentação do Projeto: Health Tracker Local

## 1. Visão Geral e Premissas
O **Health Tracker** é uma aplicação autônoma e local voltada ao acompanhamento integrado de métricas de saúde pessoal (humor, medicamentos, sintomas, sono e refeições)[cite: 1].

* **Privacidade Absoluta**: Funciona 100% em rede local (LAN), sem dependências de serviços em nuvem ou chamadas para APIs de terceiros[cite: 1].
* **Custo Zero**: Utiliza exclusivamente ferramentas, bibliotecas e bancos de dados open-source e gratuitos[cite: 1].
* **Execução Containerizada**: Configurado para rodar via `docker-compose` com volumes persistentes para dados e mídias[cite: 1].
* **Interface Responsiva (PWA)**: Aplicação web mobile-first acessível em smartphones e desktops via IP local[cite: 1].
* **Modo Escuro (Night Mode)**: Suporte completo a temas Claro (Light) e Escuro (Dark) com alternância rápida na barra lateral (desktop) e na navegação inferior (mobile), persistido exclusivamente no navegador via `localStorage` sem chamadas a servidores para garantir 100% de privacidade.
* **Arquitetura Multi-inquilino**: Todas as tabelas possuem `user_id` relacional[cite: 1]. Na Fase 1, um middleware injeta o usuário padrão (`00000000-0000-0000-0000-000000000001`)[cite: 1].
* **Padronização Temporal**: Timestamps salvos no banco de dados em UTC ISO-8601 (`YYYY-MM-DDTHH:mm:ss.sssZ`) e formatados para o fuso local no front-end[cite: 1].

---

## 2. Tech Stack

* **Gerenciamento de Monorepo**: `pnpm` workspaces[cite: 1].
* **Back-end (`apps/api`)**: Node.js, TypeScript, Fastify, Drizzle ORM e SQLite (`better-sqlite3`)[cite: 1].
  * **Governança de Migrações**: Todas as migrações geradas pelo Drizzle ORM possuem nomenclatura semântica obrigatória em `snake_case` auditada pelo script de arquitetura (`pnpm check:architecture`). Migrações iniciais legadas (`0001` e `0002`) são preservadas como exceções históricas protegidas (ver `.agents/rules/descriptive-migrations.md`).
* **Front-end (`apps/web`)**: React, Vite, Tailwind CSS, TanStack Query (React Query), Recharts e Lucide React[cite: 1].
* **Pacote Compartilhado (`packages/shared`)**: Validações com Zod e tipos TypeScript exportados[cite: 1].
* **Infraestrutura**: Docker e Docker Compose[cite: 1].

---

## 3. Requisitos Funcionais (RF)

* **RF01 - Módulo de Humor (Escala -5 a +5)**:
    * Registro do humor utilizando a escala clínica de **-5 a +5**[cite: 1]:
        * **+5**: Mania / Crise de irritabilidade ou agitação[cite: 1]
        * **+4**: Eufórica / Irritabilidade importante[cite: 1]
        * **+3**: Hipomania[cite: 1]
        * **+2**: Energizada[cite: 1]
        * **+1**: Levemente Bem[cite: 1]
        * **0**: Neutro / Estável (Eutímico)[cite: 1]
        * **-1**: Hipotimia Leve[cite: 1]
        * **-2**: Apatia e Anedonia[cite: 1]
        * **-3**: Depressão Moderada[cite: 1]
        * **-4**: Paralisada / Depressão Grave[cite: 1]
        * **-5**: Crise Depressiva / Mista[cite: 1]
    * Suporte a múltiplos registros diários, tags de sentimentos/gatilhos e diário em texto livre[cite: 1].

* **RF02 - Módulo de Medicamentos**:
    * Cadastro de medicamentos (nome, dosagem, horário recomendado)[cite: 1].
    * Registro da confirmação de tomada com timestamp real (`taken_at`) e observações[cite: 1].
    * Permissão para edição do histórico de tomadas[cite: 1].
    * Visão consolidada familiar de adesão medicamentosa (`GET /api/medications/family-overview`), agrupando medicamentos ativos e progresso diário por membro e dependente (crianças e pets).
    * Suporte a escopo familiar no Resumo Diário (`GET /api/daily-summary?scope=family`), enriquecendo as pendências de medicamentos com o paciente (`subjectName` e `subjectType`).

* **RF03 - Módulo Independente de Sintomas**:
    * Catálogo de sintomas recorrentes (ex: Enxaqueca, Enjoo, Tontura)[cite: 1].
    * Registro de ocorrências com intensidade (1 a 5), data/hora, observações e vínculo opcional a uma medicação[cite: 1].

* **RF04 - Módulo de Sono**:
    * Registro de episódios de sono/cochilos com horário de início (`start_time`) e fim (`end_time`)[cite: 1].
    * Pontuação de qualidade (1 a 5) e cálculo de duração[cite: 1].

* **RF05 - Módulo de Refeições**:
    * Classificação por categoria (Café da Manhã, Almoço, Jantar, Lanche)[cite: 1].
    * Descrição textual dos alimentos e upload local de fotos (`/data/uploads`)[cite: 1].

* **RF06 - Dashboard Unificado**:
    * Gráfico contínuo no tempo (Recharts) acompanhando a variação de humor[cite: 1].
    * Correlação visual no mesmo painel com marcadores de medicamentos tomados, surtos de sintomas e períodos de sono[cite: 1].
    * Card de destaque com a(s) próxima(s) consulta(s) médica(s) agendada(s).

* **RF07 - Módulo de Consultas Médicas**:
    * Agendamento de consultas futuras (`scheduled`) ou registro de consultas já realizadas (`completed`), com possibilidade de cancelamento (`cancelled`) e rascunhos (`draft`).
    * **Seletor de Duração e Presets Rápidos**:
        * Definição obrigatória da duração da consulta com valor padrão de 60 minutos (1h).
        * Chips com presets rápidos: `15 min`, `30 min`, `45 min`, `1h`, `1 dia` e opção `Personalizado` (com seleção manual de data e horário de término via input `datetime-local`).
        * Recálculo dinâmico do término ao alterar a data/hora da consulta e validação de formulário impedindo término anterior ou igual ao início.
        * Suporte na edição com pré-seleção automática do preset correspondente ou ativação do campo personalizado.
        * **Validação e Fallback no Servidor**: O contrato Zod (`appointmentSchema` em `@health-tracker/shared`) valida com `.refine` que `endTime > appointmentAt`. Na ausência de `endTime` na requisição, o servidor da API aplica o fallback automático de `appointmentAt + 60 minutos`.

    * **Visualização Completa de Horários e Duração**:
        * Exibição do intervalo e duração nos cards de consultas (`AppointmentList`) e no destaque de Próxima Consulta do Dashboard (`HomePage`), ex: `04/10/2026 das 10:30 às 11:30 (1h)`.
    * **Especialidade como Tag / Sugestão**: Seletor inteligente de especialidade com sugestões pré-definidas (Psiquiatria, Cardiologia, etc.), inclusão automática de especialidades já utilizadas e criação de novas tags livres. Exibição com badge/tag na listagem.
    * **Armazenamento de Receitas e Múltiplos Anexos (PDFs e Imagens até 25MB)**:
        * Suporte a múltiplos arquivos anexados por consulta (receitas, atestados, pedidos de exames, laudos).
        * Categorização dos documentos (`prescription`, `certificate`, `exam_request`, `report`, `other`).
        * **Controle de Validade de Documentos**: Opção de definir validade (com atalho de checkbox para +30 dias da consulta) e alerta visual de validade/vencimento.
        * Ações de visualização em nova aba, download e exclusão de anexos com limpeza em disco.
    * **Hub da Consulta (`/consultas/:id`)**: Página especialista dedicada por consulta organizada em 3 abas principais (**Roteiro**, **Feedback do Médico** e **Documentos**):
        * **Roteiro Pré-consulta Estruturado**: Abas temáticas com contadores de progresso, templates iniciais por especialidade (`APPOINTMENT_PREP_TEMPLATES`), checklist interativo com atualização otimista e notas opcionais, edição inline, Toast com **Desfazer (Undo)** ao excluir tópico, exportação em texto simples (`Copiar como texto`) e compatibilidade com `preNotes` legado.
        * **Feedback do Médico (Pós-consulta)**: Aba dedicada para orientações (`postNotes`), conclusão rápida da consulta e agendamento automático de retorno (`returnDate`).
        * **Documentos**: Gestão completa de anexos diretamente na página da consulta, além de indicador de progresso (`prepSummary`) nos cards de `/consultas` e na Home (`/`).
    * Seções recolhíveis de anotações de **pré-consulta** (legado) e **pós-consulta** no modal de edição rápida.
    * Se um `returnDate` (data de retorno) for informado ao salvar/editar uma consulta, o sistema cria automaticamente uma nova consulta com status `scheduled` para essa data, herdando a especialidade e o profissional — eliminando a necessidade de recadastro manual do retorno.
    * Histórico separado em abas "Agendadas" e "Realizadas".

* **RF08 - Módulo de Calendário**:
    * Visão temporal unificada com suporte a alternância dinâmica entre visualização **Mensal** (grid de 7 colunas com dias e pílulas de compromissos) e **Semanal** (grid proporcional de 24 horas estilo Google Calendar).
    * Suporte a eventos de dia inteiro (`isAllDay`) com barra destacada e eventos cronometrados com posicionamento vertical proporcional (`top` e `height`).
    * Criação e edição rápida de eventos ao clicar diretamente no dia ou no slot de horário.
    * Detalhamento e edição em popover/modal com ajuste rápido de horários e atalho direto para a página de consultas quando o item for uma consulta médica.
    * Integração com o seletor familiar/multiusuário (`SubjectSelector`), filtrando automaticamente compromissos do perfil selecionado.

* **RF09 - Sistema Transversal de Tags**:
    * Catálogo de tags coloridas (`name`, `color`, `isSystem`) com suporte a criação dinâmica durante a edição/criação de eventos.
    * **Regra de Integração com Consultas**: Ao criar um evento com a tag "Saúde", o compromisso é registrado diretamente na tabela de consultas médicas (`status: scheduled`) com a tag vinculada, garantindo presença unificada tanto no Calendário quanto na aba Consultas Médicas sem duplicação de cards.

* **RF10 - Módulo de Listas Personalizadas**:
    * Criação e gerenciamento de listas customizadas (tarefas, mala de viagem, compras, recados).
    * Suporte a visibilidade pessoal (`personal`) ou pública (`public`), mantendo filtragem relacional por `user_id`.
    * Conteúdo híbrido integrando **Notas Markdown** (texto formatado, negrito, itálico, listas) e **Checklist Estruturado** (`list_items`).
    * Reordenação automática do checklist ao marcar/desmarcar itens (itens concluídos são riscados e movidos para o final da lista sem remoção).
    * Widget interativo na página inicial (`HomePage`) para checklists de listas em destaque.
    * Página dedicada `/listas` para CRUD completo de listas e itens.

* **RF11 - Módulo Financeiro Familiar**:
    * Gestão orçamentária e financeira 100% compartilhada entre os membros da família (Clara & Lennon), local e privada.
    * **Lançamento Rápido**: Registro ágil de despesas e receitas com indicação automática do autor (`created_by_user_id`), forma de pagamento (*Pix, Cartão de Crédito, Cartão de Débito, VR/VA, Dinheiro*) e vínculo opcional a dependentes/pets (ADR-001).
    * **Planejamento Orçamentário e Metas por Categoria**: Tela dedicada para definição da renda mensal familiar esperada e distribuição dos tetos por categoria (*Alimentação, Moradia, Pets, Mudança, Família, Saúde, etc.*).
    * **Visualizações Gráficas**: Gráfico de rosquinha (Donut Chart) com a fatia percentual de cada categoria no orçamento total e gráfico de barras comparando Orçado vs. Realizado.
    * **Contas Fixas & Recorrência**: Associação de contas fixas diretamente dentro de cada categoria, com cálculo de margem para gastos variáveis e ação de quitação com ajuste do valor real pago.
    * **Extrato Consolidado**: Histórico com filtros instantâneos por autor (*Todos, Clara, Lennon*) e tipo (*Todos, Gastos, Entradas*).

* **RF12 - Backup e Restauração de Dados em Formato JSON**:
    * Operação 100% local no navegador e na API local, sem envio de dados para terceiros.
    * **Exportação Completa**: Download de arquivo JSON padronizado (`health-tracker-backup-YYYY-MM-DD.json`) contendo todas as 23 tabelas do sistema, timestamp UTC e versão do schema.
    * **Restauração com Dois Modos em Transação Atômica SQLite**:
        * **Substituir tudo (`replace`)**: Limpeza do banco respeitando ordem reversa de chaves estrangeiras e reinserção dos dados do backup.
        * **Mesclar dados (`merge`)**: Preservação dos dados locais e inclusão apenas de novos registros via `onConflictDoNothing` por ID.
    * Tela dedicada `/configuracoes` com avisos de segurança, seleção intuitiva de arquivos e invalidação global imediata de cache no TanStack Query.

* **RF13 - Ficha Clínica e Evolução Biométrica do Membro (`/familia/perfil/:id`)**:
    * Prontuário individualizado para cada membro adulto ou dependente (criança/pet) da família.
    * **Evolução Biométrica**: Registro de Peso (kg) e Altura (cm) com data/hora e observações, cálculo automático de IMC estimado e tabela histórica de evolução.
    * **Resumo Médico Consolidado**: Exibição unificada das prescrições de medicamentos ativas e das próximas/últimas consultas médicas vinculadas ao `subjectId` do perfil.

---


## 4. Esquema de Banco de Dados (SQLite / Relacional)

```text
 Users
 ├── id (UUID / PK)
 ├── family_id (FK -> Families.id)
 ├── name (TEXT)
 ├── role (TEXT)
 ├── avatar_url (TEXT / Opcional)
 └── created_at (TIMESTAMP)

 Tags
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 ├── name (TEXT)
 ├── color (TEXT)
 ├── is_system (BOOLEAN)
 └── created_at (TIMESTAMP)

 Events
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 ├── family_id (FK -> Families.id)
 ├── created_by_user_id (FK -> Users.id)
 ├── subject_id (UUID / Indexado)
 ├── tag_id (FK -> Tags.id / Opcional)
 ├── title (TEXT)
 ├── description (TEXT)
 ├── location (TEXT)
 ├── start_time (TIMESTAMP)
 ├── end_time (TIMESTAMP)
 ├── is_all_day (BOOLEAN)
 └── created_at (TIMESTAMP)

 Symptoms (Catálogo)
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 └── name (TEXT)

 SymptomLogs (Ocorrências)
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 ├── symptom_id (FK -> Symptoms.id)
 ├── intensity (INTEGER) [1..5]
 ├── logged_at (TIMESTAMP)
 ├── medication_log_id (FK -> MedicationLogs.id / Opcional)
 └── notes (TEXT)

 Medications
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 ├── name (TEXT)
 ├── dosage (TEXT)
 ├── scheduled_time (TEXT)
 └── doses_per_day (INTEGER)

 MedicationLogs
 ├── id (UUID / PK)
 ├── medication_id (FK -> Medications.id)
 ├── user_id (FK -> Users.id)
 ├── taken_at (TIMESTAMP)
 └── notes (TEXT)

 MoodLogs
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 ├── score (INTEGER) [-5..+5]
 ├── label (TEXT)
 ├── tags (TEXT / JSON)
 ├── notes (TEXT)
 └── logged_at (TIMESTAMP)

 SleepLogs
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 ├── start_time (TIMESTAMP)
 ├── end_time (TIMESTAMP)
 ├── quality (INTEGER) [1..5]
 └── notes (TEXT)

 Meals
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 ├── category (TEXT)
 ├── description (TEXT)
 ├── photo_path (TEXT)
 └── eaten_at (TIMESTAMP)

 Appointments
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 ├── family_id (FK -> Families.id)
 ├── created_by_user_id (FK -> Users.id)
 ├── subject_id (UUID / Indexado)
 ├── tag_id (FK -> Tags.id / Opcional)
 ├── specialty (TEXT)
 ├── professional_name (TEXT)
 ├── appointment_at (TIMESTAMP)
 ├── end_time (TIMESTAMP / Opcional)
 ├── status (TEXT) ['scheduled' | 'completed' | 'cancelled' | 'draft']
 ├── pre_notes (TEXT / Opcional)
 ├── post_notes (TEXT / Opcional)
 ├── return_date (TIMESTAMP / Opcional)
 └── created_at (TIMESTAMP)

 AppointmentAttachments
 ├── id (UUID / PK)
 ├── appointment_id (FK -> Appointments.id)
 ├── user_id (FK -> Users.id)
 ├── file_name (TEXT)
 ├── file_path (TEXT)
 ├── file_type (TEXT)
 ├── file_size (INTEGER)
 ├── category (TEXT) ['prescription' | 'certificate' | 'exam_request' | 'report' | 'other']
 ├── expires_at (TIMESTAMP / Opcional)
 └── created_at (TIMESTAMP)

 AppointmentPrepSections
 ├── id (UUID / PK)
 ├── appointment_id (FK -> Appointments.id)
 ├── user_id (FK -> Users.id)
 ├── title (TEXT)
 ├── position (INTEGER)
 ├── created_at (TIMESTAMP)
 └── updated_at (TIMESTAMP)

 AppointmentPrepItems
 ├── id (UUID / PK)
 ├── section_id (FK -> AppointmentPrepSections.id)
 ├── appointment_id (FK -> Appointments.id)
 ├── user_id (FK -> Users.id)
 ├── label (TEXT)
 ├── note (TEXT / Opcional)
 ├── is_checked (BOOLEAN)
 ├── position (INTEGER)
 ├── created_at (TIMESTAMP)
 └── updated_at (TIMESTAMP)

 BiometricLogs
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 ├── family_id (FK -> Families.id / Opcional)
 ├── created_by_user_id (FK -> Users.id / Opcional)
 ├── subject_id (UUID / Indexado)
 ├── weight (REAL / Opcional)
 ├── height (REAL / Opcional)
 ├── logged_at (TIMESTAMP)
 ├── notes (TEXT / Opcional)
 └── created_at (TIMESTAMP)

 Plants
 ├── id (UUID / PK)
 ├── user_id (FK -> Users.id)
 ├── family_id (FK -> Families.id / Opcional)
 ├── created_by_user_id (FK -> Users.id / Opcional)
 ├── name (TEXT)
 ├── species (TEXT / Opcional)
 ├── environment (TEXT) ['indoor' | 'outdoor']
 ├── started_at (TIMESTAMP)
 ├── cover_photo_url (TEXT / Opcional)
 ├── phase (TEXT) ['germination' | 'seedling' | 'vegetative' | 'flowering' | 'harvested' | 'archived']
 ├── phase_started_at (TIMESTAMP)
 ├── photoperiod (TEXT) ['18/6' | '12/12' | '20/4' | '24/0' | 'natural' | 'custom']
 ├── custom_photoperiod (TEXT / Opcional)
 ├── led_on_time (TEXT / Opcional)
 ├── led_off_time (TEXT / Opcional)
 ├── notes (TEXT / Opcional)
 ├── created_at (TIMESTAMP)
 └── updated_at (TIMESTAMP)

 PlantLogs
 ├── id (UUID / PK)
 ├── plant_id (FK -> Plants.id)
 ├── user_id (FK -> Users.id)
 ├── family_id (FK -> Families.id / Opcional)
 ├── created_by_user_id (FK -> Users.id / Opcional)
 ├── event_type (TEXT) ['watering' | 'nutrient' | 'led_on' | 'led_off' | 'pruning' | 'photo_update']
 ├── plant_phase (TEXT)
 ├── logged_at (TIMESTAMP)
 ├── water_volume_ml (INTEGER / Opcional)
 ├── nutrient_name (TEXT / Opcional)
 ├── nutrient_dosage (TEXT / Opcional)
 ├── pruning_action (TEXT / Opcional)
 ├── height_cm (DOUBLE PRECISION / Opcional)
 ├── photo_url (TEXT / Opcional)
 ├── notes (TEXT / Opcional)
 └── created_at (TIMESTAMP)
```

---

## 5. API — Rotas Principais

Documentação interativa completa (Swagger UI) disponível em `http://localhost:3333/docs` com a API rodando.

| Módulo | Rotas |
| --- | --- |
| Humor | `GET/POST/PATCH/DELETE /api/mood` |
| Medicamentos | `GET/POST/PATCH/DELETE /api/medications`, `GET/POST/PATCH/DELETE /api/medications/log` |
| Sintomas | `GET/POST /api/symptoms`, `GET/POST/PATCH/DELETE /api/symptoms/log` |
| Sono | `GET/POST/PATCH/DELETE /api/sleep` |
| Refeições | `GET/POST/DELETE /api/meals` (multipart para foto) |
| **Biometria** | `GET/POST /api/biometrics` (filtro `?subjectId=`), `DELETE /api/biometrics/:id` |
| **Consultas** | `GET /api/appointments` (filtro `?status=&subjectId=`), `GET /api/appointments/:id`, `GET /api/appointments/specialties`, `POST /api/appointments`, `PUT /api/appointments/:id`, `DELETE /api/appointments/:id`, `POST /api/appointments/:id/attachments` (multipart), `DELETE /api/appointments/:id/attachments/:attachmentId`, `POST/PATCH/DELETE /api/appointments/:id/prep-sections`, `POST /api/appointments/:id/prep-sections/apply-template`, `POST /api/appointments/:id/prep-sections/:sectionId/items`, `PATCH/DELETE /api/appointments/:id/prep-items/:itemId` |
| **Família** | `GET /api/family/members-and-dependents`, `POST/PATCH/DELETE /api/family/members`, `POST/DELETE /api/family/members/:id/avatar` (multipart), `POST/PATCH/DELETE /api/family/dependents` |
| **Tags** | `GET/POST /api/tags`, `PATCH/DELETE /api/tags/:id` |
| **Eventos** | `GET/POST /api/events` (filtro `?startDate=&endDate=&subjectId=`), `GET/PATCH/DELETE /api/events/:id` |
| **Calendário** | `GET /api/calendar` (feed unificado com filtros `?startDate=&endDate=&subjectId=`) |
| Dashboard | `GET /api/dashboard` (inclui `upcomingAppointments`) |
| **Plantas / Cultivo** | `GET/POST /api/plants`, `GET/PATCH/DELETE /api/plants/:id`, `POST /api/plants/upload` (multipart), `POST /api/plants/led/batch`, `POST /api/plants/:id/logs`, `PATCH/DELETE /api/plants/:id/logs/:logId` |
| **Backup & Dados** | `GET /api/backup`, `POST /api/backup/restore` |

---

## 6. 🤖 Agent Skills

Este projeto possui extensões (em `.agents/skills`) para governar os Agentes Autônomos (Google Antigravity, etc), todas padronizadas para gravar descrições e comentários via `--body-file` em UTF-8 no GitHub CLI (`gh`):

- **`bug-to-backlog`**: Recebe prints/erros, faz perguntas iterativas e cria a Issue estruturada do Bug com causa raiz para entrar no backlog de desenvolvimento.
- **`idea-to-backlog`**: Atua como PM de discovery, convertendo pedidos abstratos do usuário em features fechadinhas e estruturadas na coluna Backlog/Refine.
- **`organize-dump`**: Analisa, agrupa e refina ideias soltas acumuladas no Dump do GitHub Projects.
- **`organize-backlog`**: Alinhamento estratégico do Backlog e Roadmap via entrevista interativa (modo grill-me), triando cards entre Refine, Backlog e Dump, aplicando labels e atualizando o `docs/roadmap.md`.
- **`refine-issue`**: Analisa issues no Backlog ou Refine, elabora plano de implementação detalhado e move para Ready após aprovação.
- **`develop-issue`**: Pega uma issue da coluna Ready, atribui ao desenvolvedor responsável, implementa seguindo o plano aprovado, valida localmente e em homologação (staging), sincroniza com a main via rebase assistido e abre o Pull Request com assignee.
- **`resolve-issue`**: Automatiza o ciclo ponta a ponta de resolução de uma issue (plano, implementação, auditoria arquitetural e abertura de PR).
- **`address-feedback`**: Escopo focado. Pega um PR ativo, lê os feedbacks apontados pelo humano via GitHub CLI e aplica correções na branch.
- **`validate-architecture`**: Audita a branch atual contra as premissas inegociáveis do projeto, decisões arquiteturais (ADRs) e limites do monorepo (`docs/README.md`, `docs/adrs/` e `.agents/rules/`).
- **`deploy-prod`**: Atualiza o ambiente de produção local sincronizando a branch `main`, fazendo backup do banco SQLite e recriando os containers Docker.

---

## 7. 🗺️ Planejamento e Roadmap

Para consultar a análise detalhada do backlog, agrupamento por domínio técnico e ordem recomendada de execução em ondas, consulte o documento persistente:
* [Roadmap de Execução & Backlog](roadmap.md)