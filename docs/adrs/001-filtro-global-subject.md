# ADR-001: Filtro Global por SubjectId

**Status:** Accepted
**Date:** 2026-10-03

## Context
O aplicativo permitia selecionar membros da família, mas a visualização de dados operava sempre baseada no usuário logado no backend, sem filtro específico por perfil na interface e no banco de dados. Como o sistema evoluiu para uma ficha clínica de acompanhamento familiar (biometria, sono, humor de dependentes e pets), precisávamos de um mecanismo seguro para fatiar os dados visualizados sem criar falhas de vazamento de contexto (ex: inserir um dado sem querer no perfil de outra pessoa).

## Decision
Optamos por implementar um **Filtro Global Front-to-Back**:
1. **Frontend (`SubjectContext`):** Mantém o estado global (`activeSubjectId`) sincronizado com o `localStorage`. O `react-query` usa essa chave em *todos* os `query-keys` da aplicação. Modais de criação leem desse contexto silenciosamente.
2. **Backend (`API`):** Todos os endpoints de listagem (GET) passam a receber e priorizar a query `?subjectId=...`, retornando os registros correspondentes *desde que* o subject pertença à família do usuário autenticado.

## Consequences
**Prós:**
- Arquitetura plug-and-play: novos módulos já nascerão sabendo filtrar por subject apenas lendo a query string.
- UX limpa: O usuário não precisa ficar re-selecionando o perfil em cada aba ou formulário.

**Contras:**
- Risco de regressão (cache-misses): Qualquer nova rota no Frontend precisa lembrar de injetar a dependência do `activeSubjectId` no React Query, senão mostrará dados misturados.
