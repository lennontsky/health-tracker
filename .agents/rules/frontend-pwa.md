---
description: Diretrizes de UI/UX e gerenciamento de estado no React
globs: apps/web/**/*
---

# Padrões Front-end React

## Diretrizes de Interface
1. **Mobile-First:** Todos os componentes Tailwind CSS devem ser construídos pensando primeiro em telas de smartphone, usando utilitários responsivos (`md:`, `lg:`) para telas maiores.
2. **Gerenciamento de Estado de API:** Use TanStack Query (React Query) para todas as requisições HTTP (`useQuery`, `useMutation`). Não use `useEffect` para fetch direto de dados.
3. **Invalidação de Cache:** Após criar, editar ou excluir um registro (ex: `MoodLog`, `MedicationLog`), invalide explicitamente as queries afetadas via `queryClient.invalidateQueries()`.
