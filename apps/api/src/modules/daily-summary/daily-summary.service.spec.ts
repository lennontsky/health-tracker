import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getDailySummary } from './daily-summary.service.js';
import { db } from '../../db/client.js';
import * as familyService from '../family/family.service.js';

vi.mock('../../db/client.js', () => {
  const chainable = () => {
    const obj: any = {};
    obj.select = vi.fn(() => obj);
    obj.from = vi.fn(() => obj);
    obj.innerJoin = vi.fn(() => obj);
    obj.where = vi.fn(() => obj);
    obj.orderBy = vi.fn(() => obj);
    obj.limit = vi.fn(() => Promise.resolve([]));
    obj.then = (resolve: any) => Promise.resolve([]).then(resolve);
    return obj;
  };

  return {
    db: chainable(),
  };
});

vi.mock('../family/family.service.js', () => {
  return {
    getFamilyDirectory: vi.fn(),
  };
});

describe('Daily Summary Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should enrich pendingMedications with subject info in mine scope', async () => {
    vi.mocked(familyService.getFamilyDirectory).mockResolvedValueOnce({
      currentUser: { id: 'user-1', name: 'Alice' } as any,
      familyId: 'fam-1',
      familyUsers: [{ id: 'user-1', name: 'Alice' } as any],
      familyDeps: [],
      subjectMap: new Map([
        ['user-1', { id: 'user-1', name: 'Alice', type: 'member' }],
      ]),
    });

    const mockMeds = [
      {
        id: 'med-1',
        userId: 'user-1',
        subjectId: 'user-1',
        name: 'Sertralina',
        dosage: '50mg',
        scheduledTime: '08:00',
        dosesPerDay: 1,
      },
      {
        id: 'med-2',
        userId: 'user-1',
        subjectId: 'user-1',
        name: 'Vitamina D',
        dosage: '2000UI',
        scheduledTime: '12:00',
        dosesPerDay: 2,
      },
    ];

    const mockLogs = [
      {
        id: 'log-1',
        medicationId: 'med-2',
        medicationName: 'Vitamina D',
        dosage: '2000UI',
        takenAt: '2026-10-04T12:05:00.000Z',
        notes: null,
      },
    ];

    const makePromise = (data: any) => {
      const p: any = Promise.resolve(data);
      p.limit = vi.fn().mockResolvedValue(data);
      return p;
    };

    let selectCallCount = 0;
    (db.select as any).mockImplementation(() => {
      selectCallCount++;
      const queryObj: any = {
        from: vi.fn().mockReturnThis(),
        innerJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockImplementation(() => {
          if (selectCallCount === 1) return makePromise(mockMeds);
          if (selectCallCount === 2) return makePromise(mockLogs);
          return makePromise([]);
        }),
        limit: vi.fn().mockResolvedValue([]),
      };
      return queryObj;
    });

    const result = await getDailySummary('user-1', '2026-10-04', 0, undefined, 'mine');

    expect(result.date).toBe('2026-10-04');
    expect(result.pendingMedications).toHaveLength(2);
    expect(result.completedMedications).toEqual([]);

    expect(result.pendingMedications[0]).toEqual({
      id: 'med-1',
      name: 'Sertralina',
      dosage: '50mg',
      scheduledTime: '08:00',
      dosesPerDay: 1,
      dosesTaken: 0,
      subjectId: 'user-1',
      subjectName: 'Alice',
      subjectType: 'member',
      isAsNeeded: false,
    });

    expect(result.pendingMedications[1]).toEqual({
      id: 'med-2',
      name: 'Vitamina D',
      dosage: '2000UI',
      scheduledTime: '12:00',
      dosesPerDay: 2,
      dosesTaken: 1,
      subjectId: 'user-1',
      subjectName: 'Alice',
      subjectType: 'member',
      isAsNeeded: false,
    });
  });

  it('should return pending medications for all family members and pets when scope is family', async () => {
    vi.mocked(familyService.getFamilyDirectory).mockResolvedValueOnce({
      currentUser: { id: 'user-1', name: 'Alice' } as any,
      familyId: 'fam-1',
      familyUsers: [
        { id: 'user-1', name: 'Alice' } as any,
        { id: 'user-2', name: 'Bob' } as any,
      ],
      familyDeps: [
        { id: 'pet-1', name: 'Rex', type: 'pet' } as any,
      ],
      subjectMap: new Map([
        ['user-1', { id: 'user-1', name: 'Alice', type: 'member' }],
        ['user-2', { id: 'user-2', name: 'Bob', type: 'member' }],
        ['pet-1', { id: 'pet-1', name: 'Rex', type: 'pet' }],
      ]),
    });

    const mockFamilyMeds = [
      {
        id: 'med-1',
        userId: 'user-1',
        subjectId: 'user-1',
        name: 'Sertralina',
        dosage: '50mg',
        scheduledTime: '08:00',
        dosesPerDay: 1,
      },
      {
        id: 'med-2',
        userId: 'user-2',
        subjectId: 'user-2',
        name: 'Losartana',
        dosage: '50mg',
        scheduledTime: '09:00',
        dosesPerDay: 1,
      },
      {
        id: 'med-3',
        userId: 'user-1',
        subjectId: 'pet-1',
        name: 'Vermífugo Rex',
        dosage: '1 comp',
        scheduledTime: '10:00',
        dosesPerDay: 1,
      },
    ];

    // Suppose user-2 already took Losartana today
    const mockLogs = [
      {
        id: 'log-2',
        medicationId: 'med-2',
        medicationName: 'Losartana',
        dosage: '50mg',
        takenAt: '2026-10-04T09:15:00.000Z',
        notes: null,
      },
    ];

    const makePromise = (data: any) => {
      const p: any = Promise.resolve(data);
      p.limit = vi.fn().mockResolvedValue(data);
      return p;
    };

    let selectCallCount = 0;
    (db.select as any).mockImplementation(() => {
      selectCallCount++;
      const queryObj: any = {
        from: vi.fn().mockReturnThis(),
        innerJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockImplementation(() => {
          if (selectCallCount === 1) return makePromise(mockFamilyMeds);
          if (selectCallCount === 2) return makePromise(mockLogs);
          return makePromise([]);
        }),
        limit: vi.fn().mockResolvedValue([]),
      };
      return queryObj;
    });

    const result = await getDailySummary('user-1', '2026-10-04', 0, undefined, 'family');

    // med-2 (Losartana) is completed (1 dose taken of 1 per day), so it should not be pending
    expect(result.pendingMedications).toHaveLength(2);

    const aliceMed = result.pendingMedications.find((m) => m.id === 'med-1');
    expect(aliceMed).toEqual({
      id: 'med-1',
      name: 'Sertralina',
      dosage: '50mg',
      scheduledTime: '08:00',
      dosesPerDay: 1,
      dosesTaken: 0,
      subjectId: 'user-1',
      subjectName: 'Alice',
      subjectType: 'member',
      isAsNeeded: false,
    });

    const rexMed = result.pendingMedications.find((m) => m.id === 'med-3');
    expect(rexMed).toEqual({
      id: 'med-3',
      name: 'Vermífugo Rex',
      dosage: '1 comp',
      scheduledTime: '10:00',
      dosesPerDay: 1,
      dosesTaken: 0,
      subjectId: 'pet-1',
      subjectName: 'Rex',
      subjectType: 'pet',
      isAsNeeded: false,
    });

    expect(result.completedMedications).toEqual([
      {
        id: 'med-2',
        name: 'Losartana',
        dosage: '50mg',
        scheduledTime: '09:00',
        dosesPerDay: 1,
        dosesTaken: 1,
        subjectId: 'user-2',
        subjectName: 'Bob',
        subjectType: 'member',
        isAsNeeded: false,
      },
    ]);
  });

  it('should partition completedMedications and pendingMedications in mine scope when daily target is reached', async () => {
    vi.mocked(familyService.getFamilyDirectory).mockResolvedValueOnce({
      currentUser: { id: 'user-1', name: 'Alice' } as any,
      familyId: 'fam-1',
      familyUsers: [{ id: 'user-1', name: 'Alice' } as any],
      familyDeps: [],
      subjectMap: new Map([
        ['user-1', { id: 'user-1', name: 'Alice', type: 'member' }],
      ]),
    });

    const mockMeds = [
      {
        id: 'med-1',
        userId: 'user-1',
        subjectId: 'user-1',
        name: 'Sertralina',
        dosage: '50mg',
        scheduledTime: '08:00',
        dosesPerDay: 1,
      },
      {
        id: 'med-2',
        userId: 'user-1',
        subjectId: 'user-1',
        name: 'Dipirona',
        dosage: '500mg',
        scheduledTime: '14:00',
        dosesPerDay: 2,
      },
    ];

    const mockLogs = [
      {
        id: 'log-1',
        medicationId: 'med-1',
        medicationName: 'Sertralina',
        dosage: '50mg',
        takenAt: '2026-10-04T08:05:00.000Z',
        notes: null,
      },
      {
        id: 'log-2',
        medicationId: 'med-2',
        medicationName: 'Dipirona',
        dosage: '500mg',
        takenAt: '2026-10-04T14:00:00.000Z',
        notes: null,
      },
    ];

    const makePromise = (data: any) => {
      const p: any = Promise.resolve(data);
      p.limit = vi.fn().mockResolvedValue(data);
      return p;
    };

    let selectCallCount = 0;
    (db.select as any).mockImplementation(() => {
      selectCallCount++;
      const queryObj: any = {
        from: vi.fn().mockReturnThis(),
        innerJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockImplementation(() => {
          if (selectCallCount === 1) return makePromise(mockMeds);
          if (selectCallCount === 2) return makePromise(mockLogs);
          return makePromise([]);
        }),
        limit: vi.fn().mockResolvedValue([]),
      };
      return queryObj;
    });

    const result = await getDailySummary('user-1', '2026-10-04', 0, undefined, 'mine');

    expect(result.pendingMedications).toEqual([
      {
        id: 'med-2',
        name: 'Dipirona',
        dosage: '500mg',
        scheduledTime: '14:00',
        dosesPerDay: 2,
        dosesTaken: 1,
        subjectId: 'user-1',
        subjectName: 'Alice',
        subjectType: 'member',
        isAsNeeded: false,
      },
    ]);

    expect(result.completedMedications).toEqual([
      {
        id: 'med-1',
        name: 'Sertralina',
        dosage: '50mg',
        scheduledTime: '08:00',
        dosesPerDay: 1,
        dosesTaken: 1,
        subjectId: 'user-1',
        subjectName: 'Alice',
        subjectType: 'member',
        isAsNeeded: false,
      },
    ]);
  });

  it('should mark timeline items in the future with isPlanned = true and past items with isPlanned = false', async () => {
    vi.mocked(familyService.getFamilyDirectory).mockResolvedValueOnce({
      currentUser: { id: 'user-1', name: 'Alice' } as any,
      familyId: 'fam-1',
      familyUsers: [{ id: 'user-1', name: 'Alice' } as any],
      familyDeps: [],
      subjectMap: new Map([
        ['user-1', { id: 'user-1', name: 'Alice', type: 'member' }],
      ]),
    });

    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const futureIso = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    const mockMeals = [
      {
        id: 'meal-past',
        userId: 'user-1',
        category: 'lunch',
        description: 'Almoço passado',
        eatenAt: pastIso,
      },
      {
        id: 'meal-future',
        userId: 'user-1',
        category: 'dinner',
        description: 'Jantar planejado',
        eatenAt: futureIso,
      },
    ];

    const makePromise = (data: any) => {
      const p: any = Promise.resolve(data);
      p.limit = vi.fn().mockResolvedValue(data);
      return p;
    };

    let selectCallCount = 0;
    (db.select as any).mockImplementation(() => {
      selectCallCount++;
      const queryObj: any = {
        from: vi.fn().mockReturnThis(),
        innerJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockImplementation(() => {
          // 6th select call is meals
          if (selectCallCount === 6) return makePromise(mockMeals);
          return makePromise([]);
        }),
        limit: vi.fn().mockResolvedValue([]),
      };
      return queryObj;
    });

    const result = await getDailySummary('user-1', '2026-10-17', 0, undefined, 'mine');

    expect(result.timeline).toHaveLength(2);
    const futureItem = result.timeline.find((i) => i.id === 'meal-future');
    const pastItem = result.timeline.find((i) => i.id === 'meal-past');

    expect(futureItem?.isPlanned).toBe(true);
    expect(pastItem?.isPlanned).toBe(false);
  });

  it('should exclude asNeeded medications from pendingMedications and include in asNeededMedications', async () => {
    vi.mocked(familyService.getFamilyDirectory).mockResolvedValueOnce({
      currentUser: { id: 'user-1', name: 'Alice' } as any,
      familyId: 'fam-1',
      familyUsers: [{ id: 'user-1', name: 'Alice' } as any],
      familyDeps: [],
      subjectMap: new Map([
        ['user-1', { id: 'user-1', name: 'Alice', type: 'member' }],
      ]),
    });

    const mockMeds = [
      {
        id: 'med-routine',
        userId: 'user-1',
        subjectId: 'user-1',
        name: 'Sertralina',
        dosage: '50mg',
        scheduledTime: '08:00',
        dosesPerDay: 1,
        isAsNeeded: false,
      },
      {
        id: 'med-sos',
        userId: 'user-1',
        subjectId: 'user-1',
        name: 'Dipirona',
        dosage: '500mg',
        scheduledTime: '',
        dosesPerDay: 1,
        isAsNeeded: true,
      },
    ];

    const makePromise = (data: any) => {
      const p: any = Promise.resolve(data);
      p.limit = vi.fn().mockResolvedValue(data);
      return p;
    };

    let selectCallCount = 0;
    (db.select as any).mockImplementation(() => {
      selectCallCount++;
      const queryObj: any = {
        from: vi.fn().mockReturnThis(),
        innerJoin: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockImplementation(() => {
          // 1st select is medications
          if (selectCallCount === 1) return makePromise(mockMeds);
          return makePromise([]);
        }),
        limit: vi.fn().mockResolvedValue([]),
      };
      return queryObj;
    });

    const result = await getDailySummary('user-1', '2026-10-17', 0, undefined, 'mine');

    // Somente a rotina (Sertralina) deve constar em pendingMedications
    expect(result.pendingMedications).toHaveLength(1);
    expect(result.pendingMedications[0].id).toBe('med-routine');

    // Dipirona deve constar em asNeededMedications
    expect(result.asNeededMedications).toHaveLength(1);
    expect(result.asNeededMedications?.[0].id).toBe('med-sos');
    expect(result.asNeededMedications?.[0].isAsNeeded).toBe(true);
  });
});

