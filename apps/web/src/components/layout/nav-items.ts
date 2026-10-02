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
} from 'lucide-react';

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Início', icon: Home },
  { to: '/analytics', label: 'Análises', icon: LineChart },
  { to: '/humor', label: 'Humor', icon: Smile },
  { to: '/medicamentos', label: 'Remédios', icon: Pill },
  { to: '/sintomas', label: 'Sintomas', icon: Activity },
  { to: '/sono', label: 'Sono', icon: Moon },
  { to: '/refeicoes', label: 'Refeições', icon: UtensilsCrossed },
  { to: '/consultas', label: 'Consultas', icon: CalendarClock },
];
