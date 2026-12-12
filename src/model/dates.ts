const WEEKDAY_LABELS = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön'] as const;

const monthYearFormat = new Intl.DateTimeFormat('sv-SE', {
  month: 'long',
  year: 'numeric',
});

const monthFormat = new Intl.DateTimeFormat('sv-SE', { month: 'long' });

const longDateFormat = new Intl.DateTimeFormat('sv-SE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/**
 * Calendar day key in the local timezone, YYYY-MM-DD.
 * Do not use toISOString() here: that converts to UTC and can shift the day.
 */
export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidDateKey(key: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function parseDateKey(key: string): Date {
  if (!isValidDateKey(key)) {
    throw new Error(`Ogiltigt datum: ${key}`);
  }
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function startOfWeek(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const weekday = start.getDay();
  const daysFromMonday = weekday === 0 ? 6 : weekday - 1;
  return addDays(start, -daysFromMonday);
}

/** Weeks from `pastWeeks` before the anchor week through the anchor week. Monday first. */
export function buildWeeks(anchor: Date, pastWeeks: number): Date[][] {
  const currentWeek = startOfWeek(anchor);
  const firstWeek = addDays(currentWeek, -7 * pastWeeks);
  const weeks: Date[][] = [];
  for (let weekIndex = 0; weekIndex <= pastWeeks; weekIndex += 1) {
    const weekStart = addDays(firstWeek, weekIndex * 7);
    weeks.push(Array.from({ length: 7 }, (_, dayIndex) => addDays(weekStart, dayIndex)));
  }
  return weeks;
}

export function weekdayLabels(): readonly string[] {
  return WEEKDAY_LABELS;
}

export function formatMonthYear(date: Date): string {
  return monthYearFormat.format(date);
}

export function formatMonth(date: Date): string {
  return monthFormat.format(date);
}

export type CalendarRow =
  | { type: 'month'; monthKey: string; label: string }
  | { type: 'week'; days: Date[] };

/** A month label sits before the Monday-first week that contains the 1st. */
export function calendarRows(weeks: readonly Date[][]): CalendarRow[] {
  const rows: CalendarRow[] = [];
  for (const week of weeks) {
    const firstOfMonth = week.find((date) => date.getDate() === 1);
    if (firstOfMonth) {
      rows.push({
        type: 'month',
        monthKey: toDateKey(firstOfMonth),
        label: formatMonth(firstOfMonth),
      });
    }
    rows.push({ type: 'week', days: week });
  }
  return rows;
}

export function formatLongDate(date: Date): string {
  return longDateFormat.format(date);
}
