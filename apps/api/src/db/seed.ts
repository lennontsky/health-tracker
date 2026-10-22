import { closeDatabase, db } from './client.js';
import { families, users, dependents, medications, medicationLogs } from './schema.js';
import { seedConfig } from './seed.config.js';
import crypto from 'node:crypto';

async function seed() {
  try {
    const now = new Date().toISOString();

    console.info('ðŸŒ± Starting seed...');

    // 1. Create Default Family
    await db
      .insert(families)
      .values({
        id: seedConfig.family.id,
        name: seedConfig.family.name,
        createdAt: now,
      })
      .onConflictDoNothing({ target: families.id });

    console.info(`Default family ${seedConfig.family.name} is ready.`);

    // 2. Create Users
    for (const user of seedConfig.users) {
      await db
        .insert(users)
        .values({
          id: user.id,
          familyId: seedConfig.family.id,
          name: user.name,
          role: user.role,
          createdAt: now,
        })
        .onConflictDoUpdate({
          target: users.id,
          set: {
            familyId: seedConfig.family.id,
            role: user.role,
          },
        });
    }

    console.info(`Created ${seedConfig.users.length} users.`);

    // 3. Create Dependents
    for (const dep of seedConfig.dependents) {
      await db
        .insert(dependents)
        .values({
          id: dep.id,
          familyId: seedConfig.family.id,
          name: dep.name,
          type: dep.type,
          createdAt: now,
        })
        .onConflictDoNothing({ target: dependents.id });
    }

    console.info(`Created ${seedConfig.dependents.length} dependents.`);

    // 4. Create Medications
    for (const med of seedConfig.medications) {
      await db
        .insert(medications)
        .values({
          id: med.id,
          userId: seedConfig.users[0].id,
          subjectId: med.subjectId,
          name: med.name,
          dosage: med.dosage,
          scheduledTime: med.scheduledTime,
          dosesPerDay: med.dosesPerDay,
          createdAt: now,
        })
        .onConflictDoUpdate({
          target: medications.id,
          set: {
            name: med.name,
            dosage: med.dosage,
            scheduledTime: med.scheduledTime,
            dosesPerDay: med.dosesPerDay,
          },
        });
    }
    console.info(`Created ${seedConfig.medications.length} medications.`);

    // 5. Generate Historical Logs
    if (seedConfig.generateHistoricalLogsDays > 0) {
      await db.delete(medicationLogs);

      const logsToInsert = [];
      const msPerDay = 24 * 60 * 60 * 1000;

      for (const med of seedConfig.medications) {
        for (let i = 0; i < seedConfig.generateHistoricalLogsDays; i++) {
          const date = new Date(Date.now() - i * msPerDay);
          const [hours, minutes] = med.scheduledTime.split(':');
          date.setHours(Number(hours), Number(minutes), 0, 0);

          logsToInsert.push({
            id: crypto.randomUUID(),
            userId: seedConfig.users[0].id,
            familyId: seedConfig.family.id,
            createdByUserId: seedConfig.users[0].id,
            subjectId: med.subjectId,
            medicationId: med.id,
            takenAt: date.toISOString(),
            notes: 'Gerado pelo Seed',
          });
        }
      }

      if (logsToInsert.length > 0) {
        await db.insert(medicationLogs).values(logsToInsert);
        console.info(`Generated ${logsToInsert.length} historical medication logs.`);
      }
    }

    console.info('âœ… Seed complete.');
  } catch (err) {
    console.error('âŒ Seed failed:', err);
  } finally {
    await closeDatabase();
  }
}

seed();
