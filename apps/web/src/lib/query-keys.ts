export const queryKeys = {
  mood: (subjectId?: string) => ['mood', subjectId ?? 'all'] as const,
  medications: (subjectId?: string) => ['medications', subjectId ?? 'all'] as const,
  medicationLogs: (subjectId?: string) => ['medications', 'log', subjectId ?? 'all'] as const,
  symptoms: (subjectId?: string) => ['symptoms', subjectId ?? 'all'] as const,
  symptomLogs: (subjectId?: string) => ['symptoms', 'log', subjectId ?? 'all'] as const,
  sleep: (subjectId?: string) => ['sleep', subjectId ?? 'all'] as const,
  meals: (subjectId?: string, tag?: string) => ['meals', subjectId ?? 'all', tag ?? 'all'] as const,
  activities: (subjectId?: string) => ['activities', subjectId ?? 'all'] as const,
  substances: (subjectId?: string) => ['substances', subjectId ?? 'all'] as const,
  biometrics: (subjectId?: string) => ['biometrics', subjectId ?? 'all'] as const,
  dailySummary: (date?: string, subjectId?: string, scope?: 'mine' | 'family') =>
    ['daily-summary', date ?? 'today', subjectId ?? 'all', scope ?? 'mine'] as const,
  familyMedicationsOverview: (date?: string) =>
    ['medications', 'family-overview', date ?? 'today'] as const,
  appointments: (status?: string, subjectId?: string) =>
    ['appointments', status ?? 'all', subjectId ?? 'all'] as const,
  appointmentDetail: (id: string, subjectId?: string) =>
    ['appointments', 'detail', id, subjectId ?? 'all'] as const,
  appointmentSpecialties: ['appointments', 'specialties'] as const,
  dashboard: (range: { startDate?: string; endDate?: string }, subjectId?: string) =>
    ['dashboard', range, subjectId ?? 'all'] as const,
  tags: ['tags'] as const,
  events: (filters?: { startDate?: string; endDate?: string; subjectId?: string }) =>
    ['events', filters ?? {}] as const,
  eventDetail: (id: string) => ['events', 'detail', id] as const,
  calendar: (filters?: { startDate?: string; endDate?: string; subjectId?: string }) =>
    ['calendar', filters ?? {}] as const,
  lists: (subjectId?: string, archived: boolean = false) => ['lists', subjectId ?? 'all', { archived }] as const,
  listDetail: (id: string, subjectId?: string) => ['lists', id, subjectId ?? 'all'] as const,
  physicalActivities: {
    feed: (subjectId?: string) => ['physical-activities', 'feed', subjectId ?? 'all'] as const,
    weeklyFrequency: (date?: string, subjectId?: string) =>
      ['physical-activities', 'weekly-frequency', date ?? 'current', subjectId ?? 'all'] as const,
  },
  recipes: () => ['recipes'] as const,
  mealPlans: (startDate?: string, endDate?: string) =>
    ['meal-plans', startDate ?? 'all', endDate ?? 'all'] as const,
  recipeDetail: (id: string) => ['recipes', id] as const,
  routine: (subjectId?: string) => ['routine', subjectId ?? 'all'] as const,
  routineSummary: (subjectId?: string) => ['routine', 'summary', subjectId ?? 'all'] as const,
  habits: (subjectId?: string) => ['habits', subjectId ?? 'all'] as const,
  habitsTodaySummary: (subjectId?: string, date?: string) => ['habits', 'summary', subjectId ?? 'all', date ?? 'today'] as const,
  habitDetail: (id: string, subjectId?: string) => ['habits', id, subjectId ?? 'all'] as const,
  cycle: {
    logs: (subjectId?: string, range?: { startDate?: string; endDate?: string }) =>
      ['cycle', 'logs', subjectId ?? 'all', range ?? {}] as const,
    predictions: (subjectId?: string) =>
      ['cycle', 'predictions', subjectId ?? 'all'] as const,
  },
  system: {
    health: ['system', 'health'] as const,
  },
  finance: {
    categories: ['finance', 'categories'] as const,
    categoriesByScope: (scope: 'personal' | 'business' = 'personal') =>
      ['finance', 'categories', scope] as const,
    transactions: (filters?: Record<string, unknown>) => ['finance', 'transactions', filters ?? {}] as const,
    recurringBills: (monthYear?: string) => ['finance', 'recurring-bills', monthYear ?? 'current'] as const,
    debts: (monthYear?: string) => ['finance', 'debts', monthYear ?? 'current'] as const,
    budget: (monthYear: string) => ['finance', 'budget', monthYear] as const,
    summary: (monthYear: string, scope: 'personal' | 'business' = 'personal') =>
      ['finance', 'summary', monthYear, scope] as const,
  },
  userHomePreferences: (subjectId?: string) =>
    ['user-preferences', 'home', subjectId ?? 'default'] as const,
  plants: {
    all: (includeArchived: boolean = false) =>
      ['plants', { includeArchived }] as const,
    detail: (id: string) => ['plants', 'detail', id] as const,
  },
};
