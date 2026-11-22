---
description: Diretrizes de Design System, tokens visuais (Tailwind CSS) e uso obrigatório dos primitivos UI no front-end
globs: apps/web/**/*
---

# Design System & Padronização Visual

## 1. Paleta Neutra Oficial (`slate-*`)
- **`slate-*` é a única família de cinzas permitida** em `apps/web`.
- **Proibido** utilizar `gray-*`, `zinc-*`, `neutral-*` ou `stone-*` em novos componentes ou refatorações, evitando conflitos de tonalidade no Modo Escuro (`dark:`).

### Tokens de Superfície e Borda
- **Fundo de Página:** `bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100`
- **Card / Widget Principal:** `rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900`
- **Superfície Secundária / Bloco Interno:** `rounded-xl border border-slate-200/70 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/50`
- **Inputs / Controles de Formulário:** `rounded-lg border border-slate-200 bg-white text-slate-700 focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-500`
- **Divisórias:** `border-slate-100 dark:border-slate-800`

### Tokens de Tipografia e Hierarquia
- **Título de Página (`PageHeader`):** `text-2xl font-bold text-slate-800 dark:text-slate-100`
- **Título de Widget / Card (`WidgetCard`):** `text-base font-semibold text-slate-800 dark:text-slate-100`
- **Subtítulo / Descrição Curta:** `text-xs text-slate-500 dark:text-slate-400`
- **Corpo de Texto Padrão:** `text-sm text-slate-700 dark:text-slate-200`
- **Texto Auxiliar / Muted:** `text-xs text-slate-400 dark:text-slate-500`

---

## 2. Cores Semânticas (Light & Dark Mode)
Use as variantes semânticas padronizadas (como no componente `Badge`):
- **`neutral` (`slate`):** Metadados, contadores neutros, tags gerais.
- **`indigo`:** Cor primária da marca, links, ações principais e foco.
- **`emerald`:** Sucesso, itens concluídos, hábitos realizados, indicadores positivos.
- **`amber`:** Avisos, pendências, atenção moderada, destaques.
- **`rose` / `red`:** Ações destrutivas, erros de validação, alertas críticos.
- **`violet`:** Categorias especiais, rituais noturnos, bem-estar.

---

## 3. Uso Obrigatório dos Primitivos (`apps/web/src/components/ui/`)
Antes de criar marcação HTML estilizada manualmente, utilize os componentes compartilhados exportados por `apps/web/src/components/ui`:

- **`WidgetCard`**: Container padrão para widgets da Home e blocos de dashboard (suporta `title`, `subtitle`, `icon`, `iconClassName`, `headerAction` e `children`).
- **`Card`**: Container simples para agrupamento visual leve.
- **`Badge`**: Pílula semântica (`neutral`, `indigo`, `emerald`, `amber`, `rose`, `violet`) com suporte a tamanhos (`sm`, `md`) e ícones.
- **`EmptyState`**: Estado vazio padronizado com ícone circular, título, descrição e ação opcional (`action` ou botão).
- **`Field` / `Textarea` / `Select`**: Controles de formulário com `forwardRef`, `label`, mensagem de `error` e suporte completo a tema claro/escuro. Nunca crie `<textarea>` manual fora do Design System.
- **`Button`**: Botão padrão com variantes `primary`, `secondary`, `danger` e `ghost`.
- **`Modal` / `ConfirmDialog`**: Modais e diálogos de confirmação (com variantes `danger` e `primary` e estado `isLoading`).
- **`UserAvatar` / `TagInput` / `RangeSlider` / `CollapsibleSection`**: Componentes utilitários padronizados.
