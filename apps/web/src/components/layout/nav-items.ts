import type { LucideIcon } from 'lucide-react';
import {
  Home,
  LineChart,
  HeartPulse,
  Pill,
  Smile,
  Activity,
  Moon,
  UtensilsCrossed,
  CalendarClock,
  Calendar,
  CalendarRange,
  Cigarette,
  Users,
  ListCheck,
  Wallet,
  Settings,
  Target,
  Droplet,
  Sprout,
} from 'lucide-react';

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

export type NavCategoryAccent = {
  /** Cor do ícone quando o grupo/item está inativo */
  icon: string;
  /** Cor do ícone quando o grupo/item está ativo */
  activeIcon: string;
  /** Destaque do cabeçalho do grupo recolhível quando uma rota filha está ativa */
  activeHeader: string;
  /** Destaque de um item filho ou direto quando ativo */
  activeItem: string;
  /** Borda lateral da lista de subitens no Sidebar */
  border: string;
  /** Destaque do botão da categoria na BottomNav quando ativo */
  bottomNavActive: string;
  /** Indicador superior ou pílula de destaque na BottomNav */
  bottomNavIndicator: string;
};

export type NavCategory = {
  id: string;
  label: string;
  mobileLabel: string;
  icon: LucideIcon;
  items: NavItem[];
  /** Itens exibidos no popover mobile (ex: Saúde inclui Análises no mobile) */
  mobileItems?: NavItem[];
  /** Indica se o menu mobile desta categoria inclui o controle de tema Claro/Escuro */
  includeThemeToggleOnMobile?: boolean;
  accent: NavCategoryAccent;
};

export const HOME_NAV_ITEM: NavItem = {
  to: '/',
  label: 'Início',
  icon: Home,
};

export const ANALYTICS_NAV_ITEM: NavItem = {
  to: '/analytics',
  label: 'Análises',
  icon: LineChart,
};

/**
 * Itens de topo/destaque exibidos fora de grupos recolhíveis na Sidebar desktop.
 */
export const NAV_TOP_ITEMS: NavItem[] = [HOME_NAV_ITEM, ANALYTICS_NAV_ITEM];

const SAUDE_ITEMS: NavItem[] = [
  { to: '/humor', label: 'Humor', icon: Smile },
  { to: '/medicamentos', label: 'Remédios', icon: Pill },
  { to: '/sintomas', label: 'Sintomas', icon: Activity },
  { to: '/sono', label: 'Sono', icon: Moon },
  { to: '/substancias', label: 'Substâncias', icon: Cigarette },
  { to: '/ciclo', label: 'Ciclo Menstrual', icon: Droplet },
  { to: '/consultas', label: 'Consultas', icon: CalendarClock },
];

const ROTINA_ITEMS: NavItem[] = [
  { to: '/calendario', label: 'Calendário', icon: Calendar },
  { to: '/rotina', label: 'Rotina Semanal', icon: CalendarRange },
  { to: '/habitos', label: 'Hábitos', icon: Target },
  { to: '/listas', label: 'Listas', icon: ListCheck },
];

const ALIMENTACAO_ITEMS: NavItem[] = [
  { to: '/refeicoes', label: 'Refeições', icon: UtensilsCrossed },
];

const FINANCAS_ITEMS: NavItem[] = [
  { to: '/financeiro', label: 'Financeiro', icon: Wallet },
];

const CASA_ITEMS: NavItem[] = [
  { to: '/plantas', label: 'Plantas', icon: Sprout },
  { to: '/familia', label: 'Família', icon: Users },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
];

/**
 * Estrutura centralizada de categorias da navegação principal.
 * Cada categoria possui paleta temática sutil compatível com Light e Dark Mode (usando slate-* como neutro).
 */
export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'saude',
    label: 'Saúde',
    mobileLabel: 'Saúde',
    icon: HeartPulse,
    items: SAUDE_ITEMS,
    mobileItems: [...SAUDE_ITEMS, ANALYTICS_NAV_ITEM],
    accent: {
      icon: 'text-rose-500 dark:text-rose-400',
      activeIcon: 'text-rose-600 dark:text-rose-400',
      activeHeader:
        'bg-rose-50/80 text-rose-700 font-semibold dark:bg-rose-950/40 dark:text-rose-300',
      activeItem:
        'bg-rose-50 text-rose-600 font-semibold dark:bg-rose-950/60 dark:text-rose-400',
      border: 'border-rose-200/80 dark:border-rose-900/50',
      bottomNavActive: 'text-rose-600 dark:text-rose-400 font-semibold',
      bottomNavIndicator: 'bg-rose-500 dark:bg-rose-400',
    },
  },
  {
    id: 'rotina',
    label: 'Rotina & Organização',
    mobileLabel: 'Rotina',
    icon: CalendarRange,
    items: ROTINA_ITEMS,
    accent: {
      icon: 'text-indigo-500 dark:text-indigo-400',
      activeIcon: 'text-indigo-600 dark:text-indigo-400',
      activeHeader:
        'bg-indigo-50/80 text-indigo-700 font-semibold dark:bg-indigo-950/40 dark:text-indigo-300',
      activeItem:
        'bg-indigo-50 text-indigo-600 font-semibold dark:bg-indigo-950/60 dark:text-indigo-400',
      border: 'border-indigo-200/80 dark:border-indigo-900/50',
      bottomNavActive: 'text-indigo-600 dark:text-indigo-400 font-semibold',
      bottomNavIndicator: 'bg-indigo-500 dark:bg-indigo-400',
    },
  },
  {
    id: 'alimentacao',
    label: 'Alimentação',
    mobileLabel: 'Alimentação',
    icon: UtensilsCrossed,
    items: ALIMENTACAO_ITEMS,
    accent: {
      icon: 'text-amber-500 dark:text-amber-400',
      activeIcon: 'text-amber-600 dark:text-amber-400',
      activeHeader:
        'bg-amber-50/80 text-amber-700 font-semibold dark:bg-amber-950/40 dark:text-amber-300',
      activeItem:
        'bg-amber-50 text-amber-700 font-semibold dark:bg-amber-950/60 dark:text-amber-400',
      border: 'border-amber-200/80 dark:border-amber-900/50',
      bottomNavActive: 'text-amber-600 dark:text-amber-400 font-semibold',
      bottomNavIndicator: 'bg-amber-500 dark:bg-amber-400',
    },
  },
  {
    id: 'financas',
    label: 'Finanças',
    mobileLabel: 'Finanças',
    icon: Wallet,
    items: FINANCAS_ITEMS,
    accent: {
      icon: 'text-emerald-500 dark:text-emerald-400',
      activeIcon: 'text-emerald-600 dark:text-emerald-400',
      activeHeader:
        'bg-emerald-50/80 text-emerald-700 font-semibold dark:bg-emerald-950/40 dark:text-emerald-300',
      activeItem:
        'bg-emerald-50 text-emerald-700 font-semibold dark:bg-emerald-950/60 dark:text-emerald-400',
      border: 'border-emerald-200/80 dark:border-emerald-900/50',
      bottomNavActive: 'text-emerald-600 dark:text-emerald-400 font-semibold',
      bottomNavIndicator: 'bg-emerald-500 dark:bg-emerald-400',
    },
  },
  {
    id: 'casa',
    label: 'Casa & Sistema',
    mobileLabel: 'Casa',
    icon: Settings,
    items: CASA_ITEMS,
    includeThemeToggleOnMobile: true,
    accent: {
      icon: 'text-violet-500 dark:text-violet-400',
      activeIcon: 'text-violet-600 dark:text-violet-400',
      activeHeader:
        'bg-violet-50/80 text-violet-700 font-semibold dark:bg-violet-950/40 dark:text-violet-300',
      activeItem:
        'bg-violet-50 text-violet-600 font-semibold dark:bg-violet-950/60 dark:text-violet-400',
      border: 'border-violet-200/80 dark:border-violet-900/50',
      bottomNavActive: 'text-violet-600 dark:text-violet-400 font-semibold',
      bottomNavIndicator: 'bg-violet-500 dark:bg-violet-400',
    },
  },
];

/**
 * Lista plana de todos os itens de navegação (mantida para compatibilidade).
 */
export const NAV_ITEMS: NavItem[] = [
  ...NAV_TOP_ITEMS,
  ...NAV_CATEGORIES.flatMap((category) => category.items),
];

export function isNavItemActive(pathname: string, itemTo: string): boolean {
  if (itemTo === '/') {
    return pathname === '/';
  }
  return pathname === itemTo || pathname.startsWith(`${itemTo}/`);
}

export function isCategoryActive(
  pathname: string,
  category: NavCategory,
  options?: { isMobile?: boolean },
): boolean {
  const itemsToCheck =
    options?.isMobile && category.mobileItems ? category.mobileItems : category.items;
  return itemsToCheck.some((item) => isNavItemActive(pathname, item.to));
}
