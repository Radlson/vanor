import { describe, expect, it } from 'vitest';
import { addDays, buildWeeks, isValidDateKey, toDateKey } from './dates';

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

  it('godkänner riktiga datum och avvisar omöjliga', () => {
    expect(isValidDateKey('2026-12-10')).toBe(true);
    expect(isValidDateKey('2026-02-31')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);
    expect(isValidDateKey('10/12/2026')).toBe(false);
  });
});
