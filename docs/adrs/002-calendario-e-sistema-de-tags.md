# ADR-002: Arquitetura do Calendário Unificado e Sistema Transversal de Tags

**Status:** Accepted  
**Date:** 2026-10-03  

## Context
O aplicativo necessitava de uma visão cronológica ampla das rotinas de saúde e bem-estar dos membros da família, contemplando tanto eventos genéricos (ex: exercícios, terapias, compromissos familiares) quanto consultas médicas formais já gerenciadas no módulo de Consultas (`appointments`). Além disso, era necessária uma taxonomia flexível e visual (Tags com cores) para classificar compromissos e filtrar visualizações nos modos Mensal (grid clássico) e Semanal (linha do tempo proporcional de 24 horas).

Surgiu o desafio arquitetural de evitar duplicidade de registros entre "Eventos de Calendário" e "Consultas Médicas", mantendo uma fonte única de verdade (Single Source of Truth) para ambos os domínios.

## Decision
1. **Sistema Transversal de Tags (`tags`):**
   - Criação da tabela `tags` vinculada a `users` e `families`.
   - Provisionamento automático de tags padrão do sistema (`Saúde`, `Pessoal`, `Trabalho`, `Lazer`, `Urgente`), sendo as tags de sistema protegidas contra exclusão (`isSystem: true`).
   - Associação de `tag_id` tanto na tabela `events` quanto na tabela `appointments`.

2. **Unificação de Domínio e Redirecionamento da Tag "Saúde":**
   - Compromissos criados no calendário sob a categoria/tag "Saúde" são gravados diretamente como consultas médicas na tabela `appointments` com `status: scheduled`.
   - Isso garante sincronização instantânea e bidirecional com a aba de Consultas Médicas sem redundância de dados ou sincronização manual entre tabelas.

3. **Feed Agregado no Backend (`/api/calendar`):**
   - O endpoint `/api/calendar` realiza a busca combinada em `events` e `appointments` para a faixa de datas (`start` e `end`) e perfil (`subjectId`) solicitados, normalizando os itens em uma estrutura homogênea com tipagem compartilhada (`CalendarItem`).

4. **Visão Semanal Proporcional 24h & Tratamento de Colisão:**
   - Adicionada coluna `end_time` em `appointments` para viabilizar o cálculo proporcional de altura no calendário.
   - Implementado algoritmo de detecção de colisão no frontend (`WeekView`), particionando a largura da coluna horizontalmente entre compromissos sobrepostos no mesmo horário.

## Consequences
**Prós:**
- **Zero Duplicação:** Consultas criadas pelo calendário aparecem nas listagens clínicas e vice-versa.
- **Flexibilidade Visual:** Tags transversais permitem filtragem e identificação rápida no calendário e abas correlatas.
- **Experiência de Usuário Fluida:** Suporte completo a navegação mensal e semanal proporcional 24h com renderização em tempo real de cards redimensionados.

**Contras:**
- O serviço de agregação do calendário precisa mapear dinamicamente os campos de entidades distintas (`events` e `appointments`).
