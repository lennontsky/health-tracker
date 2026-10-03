export const queryKeys = {
  mood: ['mood'] as const,
  medications: ['medications'] as const,
  medicationLogs: ['medications', 'log'] as const,
  symptoms: ['symptoms'] as const,
  symptomLogs: ['symptoms', 'log'] as const,
  sleep: ['sleep'] as const,
  meals: ['meals'] as const,
  activities: ['activities'] as const,
  dailySummary: (date?: string) => ['daily-summary', date ?? 'today'] as const,
  appointments: (status?: string) => ['appointments', status ?? 'all'] as const,
  appointmentSpecialties: ['appointments', 'specialties'] as const,
  dashboard: (range: { startDate?: string; endDate?: string }) =>
    ['dashboard', range] as const,
  tags: ['tags'] as const,
  events: (filters?: { startDate?: string; endDate?: string; subjectId?: string }) =>
    ['events', filters ?? {}] as const,
  calendar: (filters?: { startDate?: string; endDate?: string; subjectId?: string }) =>
    ['calendar', filters ?? {}] as const,
};
