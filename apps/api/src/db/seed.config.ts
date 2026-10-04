export const seedConfig = {
  family: {
    id: '00000000-0000-4000-e000-000000000001',
    name: 'Família Zinho',
  },
  users: [
    {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Eu Zinho',
      role: 'admin' as const,
    },
    {
      id: '00000000-0000-0000-0000-000000000002',
      name: 'Amor Zinho',
      role: 'member' as const,
    },
  ],
  dependents: [
    {
      id: 'd0000000-0000-0000-0000-000000000001',
      name: 'Pão Zinho',
      type: 'child' as const,
    },
    {
      id: 'd0000000-0000-0000-0000-000000000002',
      name: 'Bibi Zinho',
      type: 'child' as const,
    },
    {
      id: '00000000-0000-4000-c000-000000000001',
      name: 'Pingado Zinho (Cachorro)', 
      type: 'pet' as const,
    },
    {
      id: '00000000-0000-4000-c000-000000000002',
      name: 'Pudim Zinho (Gato)',
      type: 'pet' as const,
    },
  ],
  generateHistoricalLogsDays: 7,
  medications: [
    {
      id: '00000000-0000-4000-b000-000000000001',
      subjectId: '00000000-0000-0000-0000-000000000001', // Eu Zinho
      name: 'Vitamina C',
      dosage: '1000mg',
      scheduledTime: '08:00',
      dosesPerDay: 1,
    },
    {
      id: '00000000-0000-4000-b000-000000000002',
      subjectId: '00000000-0000-4000-c000-000000000001', // Pingado Zinho
      name: 'Antipulgas',
      dosage: '1 comprimido',
      scheduledTime: '12:00',
      dosesPerDay: 1,
    }
  ]
};
