import { isValidDateKey, parseDateKey } from './dates';

export const BACKUP_DUE_AFTER_DAYS = 7;

export type BackupReminder = {
  due: boolean;
  hint: string | null;
};

/** Whole local calendar days from earlierKey to laterKey. DST does not change the count. */
export function calendarDaysBetween(earlierKey: string, laterKey: string): number {
  const earlier = parseDateKey(earlierKey);
  const later = parseDateKey(laterKey);
  const start = Date.UTC(earlier.getFullYear(), earlier.getMonth(), earlier.getDate());
  const end = Date.UTC(later.getFullYear(), later.getMonth(), later.getDate());
  return Math.round((end - start) / 86_400_000);
}

export function backupReminder(lastExport: string | null, todayKey: string): BackupReminder {
  if (!lastExport || !isValidDateKey(lastExport)) {
    return { due: true, hint: 'Ingen backup ännu' };
  }
  const days = calendarDaysBetween(lastExport, todayKey);
  if (days >= BACKUP_DUE_AFTER_DAYS) {
    return { due: true, hint: `Senaste backup: ${days} dagar sedan` };
  }
  return { due: false, hint: null };
}
