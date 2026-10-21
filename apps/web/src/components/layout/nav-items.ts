import type { LucideIcon } from 'lucide-react';
import {
  Home,
  LineChart,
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
} from 'lucide-react';

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Início', icon: Home },
  { to: '/financeiro', label: 'Financeiro', icon: Wallet },
  { to: '/calendario', label: 'Calendário', icon: Calendar },
  { to: '/rotina', label: 'Rotina Semanal', icon: CalendarRange },
  { to: '/habitos', label: 'Hábitos', icon: Target },
  { to: '/listas', label: 'Listas', icon: ListCheck },
  { to: '/analytics', label: 'Análises', icon: LineChart },

  { to: '/ciclo', label: 'Ciclo Menstrual', icon: Droplet },
  { to: '/humor', label: 'Humor', icon: Smile },
  { to: '/medicamentos', label: 'Remédios', icon: Pill },
  { to: '/sintomas', label: 'Sintomas', icon: Activity },
  { to: '/sono', label: 'Sono', icon: Moon },
  { to: '/refeicoes', label: 'Refeições', icon: UtensilsCrossed },
  { to: '/substancias', label: 'Substâncias', icon: Cigarette },
  { to: '/consultas', label: 'Consultas', icon: CalendarClock },
  { to: '/familia', label: 'Família', icon: Users },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
];
