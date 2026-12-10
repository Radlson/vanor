import { describe, expect, it } from 'vitest';
import { backupReminder, calendarDaysBetween } from './backupReminder';
import { neutralSettings } from './fixture';
import { STORAGE_KEY, loadStore, saveStore, type StorageLike } from './storage';

function memory(): StorageLike & { snapshot(): string | null } {
  const values = new Map<string, string>();
  return {
    getItem(key: string) {
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      values.set(key, value);
    },
    snapshot() {
      return values.get(STORAGE_KEY) ?? null;
    },
  };
}

describe('backuppåminnelse', () => {
  it('är röd när ingen backup gjorts', () => {
    expect(backupReminder(null, '2026-12-10')).toEqual({ due: true, hint: 'Ingen backup ännu' });
  });

  it('är normal efter 6 dagar och röd efter 7', () => {
    expect(backupReminder('2026-12-04', '2026-12-10')).toEqual({ due: false, hint: null });
    expect(backupReminder('2026-12-03', '2026-12-10')).toEqual({
      due: true,
      hint: 'Senaste backup: 7 dagar sedan',
    });
    expect(backupReminder('2026-12-01', '2026-12-10').hint).toBe('Senaste backup: 9 dagar sedan');
  });

  it('räknar lokala kalenderdagar över sommartid', () => {
    expect(calendarDaysBetween('2026-03-07', '2026-03-13')).toBe(6);
    expect(calendarDaysBetween('2026-03-07', '2026-03-14')).toBe(7);
    expect(backupReminder('2026-03-08', '2026-03-14').due).toBe(false);
    expect(backupReminder('2026-03-07', '2026-03-14').due).toBe(true);
  });

  it('sparar senaste exportdatum i localStorage', () => {
    const storage = memory();
    saveStore(
      { settings: neutralSettings(), days: {}, lastExport: '2026-12-10' },
      storage,
    );
    const loaded = loadStore(storage);
    expect(loaded.ok).toBe(true);
    expect(loaded.data.lastExport).toBe('2026-12-10');
    expect(storage.snapshot()).toContain('"lastExport":"2026-12-10"');
  });
});