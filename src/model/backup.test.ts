import { describe, expect, it } from 'vitest';
import {
  BACKUP_FORMAT_ERROR,
  SETTINGS_REQUIRED_ERROR,
  backupFilename,
  toBackupFile,
  tryRestore,
  validateBackup,
} from './backup';
import { neutralSettings } from './fixture';
import { emptyStore, hasSettings, toggleCheck, toggleDayWorkout, type StoreData } from './store';
import { STORAGE_KEY, loadStore, saveStore, type StorageLike } from './storage';

function memoryStorage(initial?: string): StorageLike & { snapshot(): string | null } {
  const values = new Map<string, string>();
  if (initial !== undefined) values.set(STORAGE_KEY, initial);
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

function sampleStore(): StoreData {
  let store: StoreData = { settings: neutralSettings(), days: {}, lastExport: null };
  store = toggleCheck(store, '2026-12-10', 'vatten');
  store = toggleCheck(store, '2026-12-10', 'glas');
  store = toggleDayWorkout(store, '2026-12-10', 0, 0);
  store = toggleDayWorkout(store, '2026-12-10', 0, 1);
  store = toggleDayWorkout(store, '2026-12-10', 1, 0);
  store = toggleCheck(store, '2026-12-11', 'runda');
  return store;
}

function validV2() {
  const store = sampleStore();
  return {
    formatVersion: 2,
    habits: store.settings?.habits,
    workout: store.settings?.workout,
    days: {
      '2026-12-10': {
        checks: { vatten: true, lasa: false, glas: false, runda: false },
        workout: [
          [true, false],
          [false, false],
        ],
      },
    },
  };
}

describe('backup', () => {
  it('godkänner en giltig version 2 och byter ut vanor och historik', () => {
    const current = sampleStore();
    current.lastExport = '2026-12-01';
    const incoming = validV2();
    incoming.habits = incoming.habits?.map((habit) =>
      habit.id === 'vatten' ? { ...habit, name: 'Dryck' } : habit,
    );
    const result = tryRestore(current, incoming);
    expect(result.ok).toBe(true);
    if (!result.ok || !result.data.settings) return;
    expect(result.data).not.toBe(current);
    expect(result.data.settings.habits.find((habit) => habit.id === 'vatten')?.name).toBe('Dryck');
    expect(result.data.days['2026-12-10']?.checks.vatten).toBe(true);
    expect(result.data.days['2026-12-10']?.workout[0]).toEqual([true, false]);
    expect(result.data.days['2026-12-11']).toBeUndefined();
    expect(current.days['2026-12-11']?.checks.runda).toBe(true);
    expect(current.settings?.habits.find((habit) => habit.id === 'vatten')?.name).toBe('Vatten');
    expect(result.data.lastExport).toBe('2026-12-01');
  });

  it('godkänner en inställningsfil utan dagar', () => {
    const file = validV2();
    delete (file as { days?: unknown }).days;
    const result = validateBackup(file);
    expect(result.ok).toBe(true);
    if (!result.ok || result.backup.formatVersion !== 2) return;
    expect(result.backup.days).toEqual({});
  });

  it('återställer version 1 som historik och behåller vanorna', () => {
    const current = sampleStore();
    const legacy = {
      formatVersion: 1,
      days: {
        '2026-01-02': {
          vatten: true,
          annan: true,
          workout: {
            varv1: [true, false, true, false],
            varv2: [false, true, false, false],
          },
        },
      },
    };
    const result = tryRestore(current, legacy);
    expect(result.ok).toBe(true);
    if (!result.ok || !result.data.settings) return;
    expect(result.data.settings).toBe(current.settings);
    expect(result.data.days['2026-12-10']).toBeUndefined();
    expect(result.data.days['2026-01-02']?.checks).toEqual({
      vatten: true,
      lasa: false,
      glas: false,
      runda: false,
    });
    expect(result.data.days['2026-01-02']?.workout).toEqual([
      [true, false],
      [false, true],
    ]);
  });

  it('avvisar version 1 när inga vanor finns och rör inte datan', () => {
    const current = emptyStore();
    const result = tryRestore(current, {
      formatVersion: 1,
      days: {
        '2026-01-02': {
          vatten: true,
          workout: {
            varv1: [true, true, true, true],
            varv2: [true, true, true, true],
          },
        },
      },
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.data).toBe(current);
    expect(result.error).toBe(SETTINGS_REQUIRED_ERROR);
    expect(current.days).toEqual({});
  });

  it.each([
    ['inte ett objekt', null],
    ['en lista', []],
    ['saknar version', { days: {} }],
    ['fel version', { formatVersion: 3, days: {} }],
    ['version som sträng', { formatVersion: '2', habits: [], workout: {}, days: {} }],
    ['ogiltigt datum', { ...validV2(), days: { '2026-02-31': validV2().days['2026-12-10'] } }],
    [
      'två träningsvanor',
      {
        ...validV2(),
        habits: [
          ...(validV2().habits ?? []),
          { id: 'extra', name: 'Extra', icon: 'book', color: '#112233', type: 'workout' },
        ],
      },
    ],
    [
      'fel antal rutor',
      {
        ...validV2(),
        days: {
          '2026-12-10': {
            checks: { vatten: true, lasa: false, glas: false, runda: false },
            workout: [[true]],
          },
        },
      },
    ],
  ])('avvisar %s utan att röra befintlig data', (_label, raw) => {
    const current = sampleStore();
    const snapshot = JSON.stringify(current);
    const result = tryRestore(current, raw);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.data).toBe(current);
    expect(result.error).toBe(BACKUP_FORMAT_ERROR);
    expect(JSON.stringify(current)).toBe(snapshot);
  });

  it('skriver inte över lagrad data när filen är trasig', () => {
    const broken = '{ inte json';
    const storage = memoryStorage(broken);
    const loaded = loadStore(storage);
    expect(loaded.ok).toBe(false);
    expect(loaded.data.settings).toBeNull();
    expect(storage.snapshot()).toBe(broken);
  });

  it('rundtur sparar vanor och olika dagar var för sig', () => {
    const storage = memoryStorage();
    const store = sampleStore();
    if (!store.settings) throw new Error('saknar vanor');
    saveStore(store, storage);
    const loaded = loadStore(storage);
    expect(loaded.ok).toBe(true);
    expect(loaded.data.settings?.habits.map((habit) => habit.name)).toEqual([
      'Pass',
      'Vatten',
      'Läsa',
      'Glas',
      'Runda',
    ]);
    expect(loaded.data.days['2026-12-10']?.checks.glas).toBe(true);
    expect(loaded.data.days['2026-12-10']?.workout[1][0]).toBe(true);
    expect(loaded.data.days['2026-12-11']?.checks.runda).toBe(true);
    expect(loaded.data.days['2026-12-11']?.workout[0]).toEqual([false, false]);
  });

  it('skiljer den tidigare amberfärgen från varningsrött', () => {
    const incoming = validV2();
    incoming.habits = incoming.habits?.map((habit) =>
      habit.id === 'glas' ? { ...habit, color: '#C05621' } : habit,
    );
    const result = tryRestore(emptyStore(), incoming);
    expect(result.ok).toBe(true);
    if (!result.ok || !result.data.settings) return;
    expect(result.data.settings.habits.find((habit) => habit.id === 'glas')?.color).toBe('#8a6000');
    expect(result.data.settings.habits.find((habit) => habit.id === 'vatten')?.color).toBe('#1f4e8c');
  });

  it('namnger filen med lokalt datum', () => {
    expect(backupFilename(new Date(2026, 11, 10, 23, 30, 0))).toBe('vanor-backup-2026-12-10.json');
  });

  it('tar med vanor och formatversion 2 i exporten', () => {
    const store = sampleStore();
    if (!hasSettings(store)) throw new Error('saknar vanor');
    const file = toBackupFile(store, new Date(2026, 11, 10, 8, 0, 0));
    expect(file.formatVersion).toBe(2);
    expect(file.habits).toHaveLength(5);
    expect(file.workout.rounds).toBe(2);
    expect(validateBackup(file).ok).toBe(true);
  });
});
