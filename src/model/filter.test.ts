import { describe, expect, it } from 'vitest';
import { toBackupFile } from './backup';
import { neutralSettings } from './fixture';
import {
  FILTER_KEY,
  isHabitFilterActive,
  loadHabitFilter,
  saveHabitFilter,
  visibleHabitIds,
  type FilterStorage,
} from './filter';
import { STORAGE_KEY, loadStore, saveStore } from './storage';
import { toggleCheck, type StoreData } from './store';

function memory(): FilterStorage & { dump(): Map<string, string> } {
  const values = new Map<string, string>();
  return {
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    },
    dump() {
      return values;
    },
  };
}

const habits = [
  { id: 'pass' },
  { id: 'vatten' },
  { id: 'lasa' },
  { id: 'glas' },
  { id: 'runda' },
];

describe('vanefilter', () => {
  it('visar alla vanor när inget urval finns', () => {
    expect(visibleHabitIds(habits, null)).toEqual(['pass', 'vatten', 'lasa', 'glas', 'runda']);
    expect(visibleHabitIds(habits, [])).toEqual(['pass', 'vatten', 'lasa', 'glas', 'runda']);
    expect(isHabitFilterActive(habits, null)).toBe(false);
  });

  it('visar bara valda vanor och behåller deras ordning', () => {
    expect(visibleHabitIds(habits, ['runda', 'vatten', 'borta'])).toEqual(['vatten', 'runda']);
    expect(isHabitFilterActive(habits, ['vatten'])).toBe(true);
  });

  it('återgår till alla när urvalet inte matchar någon vana', () => {
    expect(visibleHabitIds(habits, ['borta'])).toEqual(['pass', 'vatten', 'lasa', 'glas', 'runda']);
    expect(isHabitFilterActive(habits, ['pass', 'vatten', 'lasa', 'glas', 'runda'])).toBe(false);
  });

  it('minns urvalet utan att skriva det i vanor.v2 eller backupen', () => {
    const storage = memory();
    let store: StoreData = { settings: neutralSettings(), days: {}, lastExport: null };
    store = toggleCheck(store, '2026-12-10', 'vatten');
    saveStore(store, storage);
    saveHabitFilter(['glas', 'runda'], storage);

    const loaded = loadStore(storage);
    expect(loaded.ok).toBe(true);
    expect(loaded.data.settings?.habits.map((habit) => habit.id)).toEqual([
      'pass',
      'vatten',
      'lasa',
      'glas',
      'runda',
    ]);
    expect(loaded.data.days['2026-12-10']?.checks.vatten).toBe(true);
    expect(loadHabitFilter(storage)).toEqual(['glas', 'runda']);

    const backup = toBackupFile(store as StoreData & { settings: NonNullable<StoreData['settings']> }, new Date(2026, 11, 10));
    expect(backup).not.toHaveProperty('habitIds');
    expect(Object.keys(backup).sort()).toEqual(['days', 'exportedAt', 'formatVersion', 'habits', 'workout']);
    const raw = storage.dump().get(STORAGE_KEY) ?? '';
    expect(raw).not.toContain(FILTER_KEY);
    expect(JSON.parse(raw)).not.toHaveProperty('habitIds');

    saveHabitFilter(null, storage);
    expect(storage.dump().has(FILTER_KEY)).toBe(false);
    expect(loadStore(storage).data.days['2026-12-10']?.checks.vatten).toBe(true);
  });
});
