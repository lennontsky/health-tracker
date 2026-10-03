import { closeDatabase, db } from './client.js';
import { families, users, dependents, medications, medicationLogs } from './schema.js';
import { seedConfig } from './seed.config.js';
import crypto from 'node:crypto';

try {
  const now = new Date().toISOString();

  console.info('🌱 Starting seed...');

  // 1. Create Default Family
  db.insert(families)
    .values({
      id: seedConfig.family.id,
      name: seedConfig.family.name,
      createdAt: now,
    })
    .onConflictDoNothing({ target: families.id })
    .run();

  console.info(`Default family ${seedConfig.family.name} is ready.`);

  // 2. Create Users
  for (const user of seedConfig.users) {
    db.insert(users)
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
        }
      })
      .run();
  }
  
  console.info(`Created ${seedConfig.users.length} users.`);

  // 3. Create Dependents
  for (const dep of seedConfig.dependents) {
    db.insert(dependents)
      .values({
        id: dep.id,
        familyId: seedConfig.family.id,
        name: dep.name,
        type: dep.type,
        createdAt: now,
      })
      .onConflictDoNothing({ target: dependents.id })
      .run();
  }

  console.info(`Created ${seedConfig.dependents.length} dependents.`);

  // 4. Create Medications
  for (const med of seedConfig.medications) {
    db.insert(medications)
      .values({
        id: med.id,
        userId: seedConfig.users[0].id, // Admin é o criador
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
        }
      })
      .run();
  }
  console.info(`Created ${seedConfig.medications.length} medications.`);

  // 5. Generate Historical Logs
  if (seedConfig.generateHistoricalLogsDays > 0) {
    db.delete(medicationLogs).run(); 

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
      db.insert(medicationLogs).values(logsToInsert).run();
      console.info(`Generated ${logsToInsert.length} historical medication logs.`);
    }
  }

  console.info('✅ Seed complete.');
} catch (err) {
  console.error('❌ Seed failed:', err);
} finally {
  closeDatabase();
}
