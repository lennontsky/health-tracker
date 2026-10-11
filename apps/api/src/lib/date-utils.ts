export function resolveDayBounds(dateStr?: string, tzOffset = 0) {
  let year: number;
  let month: number;
  let day: number;

  if (dateStr) {
    const parts = dateStr.split('-').map(Number);
    year = parts[0];
    month = parts[1] - 1;
    day = parts[2];
  } else {
    // Current date based on tzOffset
    const now = new Date();
    const localNow = new Date(now.getTime() - tzOffset * 60 * 1000);
    year = localNow.getUTCFullYear();
    month = localNow.getUTCMonth();
    day = localNow.getUTCDate();
  }

  const offsetMs = tzOffset * 60 * 1000;
  const startISO = new Date(Date.UTC(year, month, day, 0, 0, 0, 0) + offsetMs).toISOString();
  const endISO = new Date(Date.UTC(year, month, day, 23, 59, 59, 999) + offsetMs).toISOString();

  const formattedDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return { startISO, endISO, date: formattedDate };
}
