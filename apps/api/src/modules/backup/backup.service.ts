import type { BackupData, BackupTablesData, RestoreBackupInput } from '@health-tracker/shared';
import { db } from '../../db/client.js';
import {
  activities,
  appointmentAttachments,
  appointmentPrepItems,
  appointmentPrepSections,
  appointments,
  biometricLogs,
  dependents,
  events,
  families,
  financeBudgets,
  financeCategories,
  financeDebts,
  financeRecurringBills,
  financeTransactions,
  routineBlocks,
  habitLogs,
  habits,
  listItems,
  lists,
  mealPlans,
  meals,
  medicationLogs,
  medications,
  moodLogs,
  plantLogs,
  plants,
  sleepLogs,
  substanceLogs,
  symptomLogs,
  symptoms,
  tags,
  users,
} from '../../db/schema.js';

function chunk<T>(items: T[], size = 50): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

const tablesInDeleteOrder = [
  plantLogs,
  plants,
  habitLogs,
  habits,
  routineBlocks,
  listItems,
  lists,
  biometricLogs,
  substanceLogs,
  activities,
  mealPlans,
  meals,
  appointmentPrepItems,
  appointmentPrepSections,
  appointmentAttachments,
  appointments,
  sleepLogs,
  moodLogs,
  symptomLogs,
  medicationLogs,
  symptoms,
  medications,
  events,
  financeTransactions,
  financeDebts,
  financeRecurringBills,
  financeBudgets,
  financeCategories,
  tags,
  dependents,
  users,
  families,
];

const tablesInInsertOrder: Array<{
  name: keyof BackupTablesData;
  table: any;
}> = [
  { name: 'families', table: families },
  { name: 'users', table: users },
  { name: 'dependents', table: dependents },
  { name: 'tags', table: tags },
  { name: 'financeCategories', table: financeCategories },
  { name: 'financeBudgets', table: financeBudgets },
  { name: 'financeRecurringBills', table: financeRecurringBills },
  { name: 'financeDebts', table: financeDebts },
  { name: 'financeTransactions', table: financeTransactions },
  { name: 'events', table: events },
  { name: 'medications', table: medications },
  { name: 'medicationLogs', table: medicationLogs },
  { name: 'symptoms', table: symptoms },
  { name: 'symptomLogs', table: symptomLogs },
  { name: 'moodLogs', table: moodLogs },
  { name: 'sleepLogs', table: sleepLogs },
  { name: 'appointments', table: appointments },
  { name: 'appointmentAttachments', table: appointmentAttachments },
  { name: 'appointmentPrepSections', table: appointmentPrepSections },
  { name: 'appointmentPrepItems', table: appointmentPrepItems },
  { name: 'meals', table: meals },
  { name: 'activities', table: activities },
  { name: 'substanceLogs', table: substanceLogs },
  { name: 'biometricLogs', table: biometricLogs },
  { name: 'lists', table: lists },
  { name: 'listItems', table: listItems },
  { name: 'routineBlocks', table: routineBlocks },
  { name: 'habits', table: habits },
  { name: 'habitLogs', table: habitLogs },
  { name: 'mealPlans', table: mealPlans },
  { name: 'plants', table: plants },
  { name: 'plantLogs', table: plantLogs },
];

export async function exportBackup(): Promise<BackupData> {
  const [
    familiesData,
    usersData,
    dependentsData,
    tagsData,
    financeCategoriesData,
    financeBudgetsData,
    financeRecurringBillsData,
    financeDebtsData,
    financeTransactionsData,
    eventsData,
    medicationsData,
    medicationLogsData,
    symptomsData,
    symptomLogsData,
    moodLogsData,
    sleepLogsData,
    appointmentsData,
    appointmentAttachmentsData,
    appointmentPrepSectionsData,
    appointmentPrepItemsData,
    mealsData,
    activitiesData,
    substanceLogsData,
    biometricLogsData,
    listsData,
    listItemsData,
    routineBlocksData,
    habitsData,
    habitLogsData,
    mealPlansData,
    plantsData,
    plantLogsData,
  ] = await Promise.all([
    db.select().from(families),
    db.select().from(users),
    db.select().from(dependents),
    db.select().from(tags),
    db.select().from(financeCategories),
    db.select().from(financeBudgets),
    db.select().from(financeRecurringBills),
    db.select().from(financeDebts),
    db.select().from(financeTransactions),
    db.select().from(events),
    db.select().from(medications),
    db.select().from(medicationLogs),
    db.select().from(symptoms),
    db.select().from(symptomLogs),
    db.select().from(moodLogs),
    db.select().from(sleepLogs),
    db.select().from(appointments),
    db.select().from(appointmentAttachments),
    db.select().from(appointmentPrepSections),
    db.select().from(appointmentPrepItems),
    db.select().from(meals),
    db.select().from(activities),
    db.select().from(substanceLogs),
    db.select().from(biometricLogs),
    db.select().from(lists),
    db.select().from(listItems),
    db.select().from(routineBlocks),
    db.select().from(habits),
    db.select().from(habitLogs),
    db.select().from(mealPlans),
    db.select().from(plants),
    db.select().from(plantLogs),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      families: familiesData as any,
      users: usersData as any,
      dependents: dependentsData as any,
      tags: tagsData as any,
      financeCategories: financeCategoriesData as any,
      financeBudgets: financeBudgetsData as any,
      financeRecurringBills: financeRecurringBillsData as any,
      financeDebts: financeDebtsData as any,
      financeTransactions: financeTransactionsData as any,
      events: eventsData as any,
      medications: medicationsData as any,
      medicationLogs: medicationLogsData as any,
      symptoms: symptomsData as any,
      symptomLogs: symptomLogsData as any,
      moodLogs: moodLogsData as any,
      sleepLogs: sleepLogsData as any,
      appointments: appointmentsData as any,
      appointmentAttachments: appointmentAttachmentsData as any,
      appointmentPrepSections: appointmentPrepSectionsData as any,
      appointmentPrepItems: appointmentPrepItemsData as any,
      meals: mealsData as any,
      activities: activitiesData as any,
      substanceLogs: substanceLogsData as any,
      biometricLogs: biometricLogsData as any,
      lists: listsData as any,
      listItems: listItemsData as any,
      routineBlocks: routineBlocksData as any,
      habits: habitsData as any,
      habitLogs: habitLogsData as any,
      mealPlans: mealPlansData as any,
      plants: plantsData as any,
      plantLogs: plantLogsData as any,
    },
  };
}

export async function restoreBackup(input: RestoreBackupInput) {
  return await db.transaction(async (tx) => {
    if (input.mode === 'replace') {
      for (const table of tablesInDeleteOrder) {
        await tx.delete(table);
      }
    }

    const restoredCounts: Record<string, number> = {};

    for (const { name, table } of tablesInInsertOrder) {
      const records = (input.backup.data[name] as any[]) || [];
      restoredCounts[name] = 0;

      if (records.length > 0) {
        const chunks = chunk(records, 50);
        for (const batch of chunks) {
          if (input.mode === 'merge') {
            await tx.insert(table).values(batch).onConflictDoNothing();
          } else {
            await tx.insert(table).values(batch);
          }
          restoredCounts[name] += batch.length;
        }
      }
    }

    return {
      success: true,
      mode: input.mode,
      restoredCounts,
      restoredAt: new Date().toISOString(),
    };
  });
}
