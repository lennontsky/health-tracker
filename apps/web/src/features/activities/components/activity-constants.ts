import type { ActivityCategory, ActivityImpact } from '@health-tracker/shared';
import type { LucideIcon } from 'lucide-react';
import {
  Briefcase,
  Dumbbell,
  Frown,
  Gamepad2,
  Meh,
  Smile,
  Sparkles,
  Users,
} from 'lucide-react';

export const ACTIVITY_CATEGORIES: {
  value: ActivityCategory;
  label: string;
  icon: LucideIcon;
}[] = [
  { value: 'social', label: 'Social', icon: Users },
  { value: 'work', label: 'Trabalho', icon: Briefcase },
  { value: 'exercise', label: 'Exercício', icon: Dumbbell },
  { value: 'hobby', label: 'Lazer / Hobby', icon: Gamepad2 },
  { value: 'other', label: 'Outro', icon: Sparkles },
];

export const ACTIVITY_IMPACTS: {
  value: ActivityImpact;
  label: string;
  description: string;
  color: string;
  icon: LucideIcon;
}[] = [
  {
    value: 'positive',
    label: 'Positivo',
    description: 'Fez bem / revigorante',
    color: '#10b981',
    icon: Smile,
  },
  {
    value: 'neutral',
    label: 'Neutro',
    description: 'Sem grande impacto',
    color: '#64748b',
    icon: Meh,
  },
  {
    value: 'negative',
    label: 'Negativo',
    description: 'Estressante / cansativo',
    color: '#ef4444',
    icon: Frown,
  },
];

