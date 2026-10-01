export const queryKeys = {
  mood: ['mood'] as const,
  medications: ['medications'] as const,
  medicationLogs: ['medications', 'log'] as const,
  symptoms: ['symptoms'] as const,
  symptomLogs: ['symptoms', 'log'] as const,
  sleep: ['sleep'] as const,
  meals: ['meals'] as const,
  appointments: (status?: string) => ['appointments', status ?? 'all'] as const,
  dashboard: (range: { startDate?: string; endDate?: string }) =>
    ['dashboard', range] as const,
};
