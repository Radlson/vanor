import { describe, expect, it } from 'vitest';
import { addDays, buildWeeks, calendarRows, isValidDateKey, toDateKey } from './dates';

describe('lokala datumnycklar', () => {
  it('körs i en tidszon väster om UTC', () => {
    const date = new Date(2026, 11, 10, 22, 30, 0);
    expect(date.getTimezoneOffset()).toBeGreaterThan(0);
  });

  it('behåller lokalt kalenderdatum sent på kvällen', () => {
    const date = new Date(2026, 11, 10, 22, 30, 0);
    expect(toDateKey(date)).toBe('2026-12-10');
    expect(date.toISOString().slice(0, 10)).toBe('2026-12-11');
    expect(toDateKey(date)).not.toBe(date.toISOString().slice(0, 10));
  });

  it('behåller lokalt kalenderdatum när UTC redan är nästa dag', () => {
    const date = new Date('2026-01-01T07:30:00.000Z');
    expect(date.toISOString().slice(0, 10)).toBe('2026-01-01');
    expect(toDateKey(date)).toBe('2025-12-31');
  });

  it('byter inte dag vid sommartid', () => {
    const start = new Date(2026, 2, 7);
    const keys = Array.from({ length: 4 }, (_, index) => toDateKey(addDays(start, index)));
    expect(keys).toEqual(['2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10']);
  });

  it('börjar veckor på måndag och håller söndag sist', () => {
    const thursday = new Date(2026, 11, 10);
    const weeks = buildWeeks(thursday, 2);
    expect(weeks).toHaveLength(3);
    for (const week of weeks) {
      expect(week.map((date) => date.getDay())).toEqual([1, 2, 3, 4, 5, 6, 0]);
    }
    expect(weeks[2].map(toDateKey)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
  });

  it('sätter in månadsnamn där en ny månad börjar och behåller måndagsveckor', () => {
    const weeks = buildWeeks(new Date(2026, 11, 10), 8);
    const rows = calendarRows(weeks);
    const decemberIndex = rows.findIndex((row) => row.type === 'month' && row.label === 'december');
    expect(decemberIndex).toBeGreaterThan(0);
    const december = rows[decemberIndex];
    const following = rows[decemberIndex + 1];
    expect(december).toEqual({ type: 'month', monthKey: '2026-12-01', label: 'december' });
    expect(following?.type).toBe('week');
    if (following?.type !== 'week') return;
    expect(following.days.map((date) => date.getDay())).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(following.days.map(toDateKey)).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    for (const row of rows) {
      if (row.type === 'week') expect(row.days).toHaveLength(7);
    }
    const januaryRows = calendarRows(buildWeeks(new Date(2026, 0, 15), 4));
    expect(januaryRows.find((row) => row.type === 'month' && row.monthKey === '2026-01-01')).toEqual({
      type: 'month',
      monthKey: '2026-01-01',
      label: 'januari',
    });
  });

  it('godkänner riktiga datum och avvisar omöjliga', () => {
    expect(isValidDateKey('2026-12-10')).toBe(true);
    expect(isValidDateKey('2026-02-31')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);
    expect(isValidDateKey('10/12/2026')).toBe(false);
  });
});
