import { describe, expect, it } from 'vitest';
import { toBackupFile } from './backup';
import { neutralSettings } from './fixture';
import {
  FILTER_KEY,
  loadHabitFilter,
  migrateHabitFilter,
  saveHabitFilter,
  selectedHabitIds,
  toggleSelectedHabit,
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
  it('visar alla vanor när urvalet är tomt', () => {
    expect(selectedHabitIds(habits, null)).toEqual([]);
    expect(selectedHabitIds(habits, [])).toEqual([]);
    expect(visibleHabitIds(habits, null)).toEqual(['pass', 'vatten', 'lasa', 'glas', 'runda']);
    expect(visibleHabitIds(habits, [])).toEqual(['pass', 'vatten', 'lasa', 'glas', 'runda']);
  });

  it('visar bara valda vanor och behåller deras ordning', () => {
    expect(selectedHabitIds(habits, ['runda', 'vatten', 'borta'])).toEqual(['vatten', 'runda']);
    expect(visibleHabitIds(habits, ['runda', 'vatten'])).toEqual(['vatten', 'runda']);
  });

  it('behandlar ett sparat urval av alla vanor som tomt', () => {
    const all = habits.map((habit) => habit.id);
    expect(selectedHabitIds(habits, all)).toEqual([]);
    expect(visibleHabitIds(habits, all)).toEqual(all);
    expect(selectedHabitIds(habits, ['borta'])).toEqual([]);
  });

  it('växlar vanor i urvalet och återgår till alla när den sista avmarkeras', () => {
    const one = toggleSelectedHabit(habits, null, 'vatten');
    expect(one).toEqual(['vatten']);
    const two = toggleSelectedHabit(habits, one, 'glas');
    expect(two).toEqual(['vatten', 'glas']);
    expect(visibleHabitIds(habits, two)).toEqual(['vatten', 'glas']);
    const backToOne = toggleSelectedHabit(habits, two, 'vatten');
    expect(backToOne).toEqual(['glas']);
    expect(toggleSelectedHabit(habits, backToOne, 'glas')).toBeNull();
    expect(visibleHabitIds(habits, null)).toEqual(['pass', 'vatten', 'lasa', 'glas', 'runda']);
  });

  it('ändrar dagens status utan att röra urvalet, och urvalet utan att röra dagen', () => {
    let store: StoreData = { settings: neutralSettings(), days: {}, lastExport: null };
    store = toggleCheck(store, '2026-12-12', 'vatten');
    const selected = toggleSelectedHabit(store.settings?.habits ?? [], null, 'glas');
    expect(store.days['2026-12-12']?.checks.vatten).toBe(true);
    expect(store.days['2026-12-12']?.checks.glas).not.toBe(true);
    expect(selected).toEqual(['glas']);
    expect(toggleSelectedHabit(store.settings?.habits ?? [], selected, 'glas')).toBeNull();
    expect(store.days['2026-12-12']?.checks.vatten).toBe(true);
  });

  it('migrerar ett gammalt urval och lämnar backupen orörd', () => {
    const storage = memory();
    let store: StoreData = { settings: neutralSettings(), days: {}, lastExport: null };
    store = toggleCheck(store, '2026-12-10', 'vatten');
    saveStore(store, storage);
    saveHabitFilter(['glas', 'runda', 'borta'], storage);
    expect(migrateHabitFilter(store.settings?.habits ?? [], storage)).toEqual(['glas', 'runda']);

    saveHabitFilter(['pass', 'vatten', 'lasa', 'glas', 'runda'], storage);
    expect(migrateHabitFilter(store.settings?.habits ?? [], storage)).toBeNull();
    expect(storage.dump().has(FILTER_KEY)).toBe(false);

    const loaded = loadStore(storage);
    expect(loaded.ok).toBe(true);
    expect(loaded.data.days['2026-12-10']?.checks.vatten).toBe(true);
    const backup = toBackupFile(
      store as StoreData & { settings: NonNullable<StoreData['settings']> },
      new Date(2026, 11, 10),
    );
    expect(backup).not.toHaveProperty('habitIds');
    expect(Object.keys(backup).sort()).toEqual(['days', 'exportedAt', 'formatVersion', 'habits', 'workout']);
    const raw = storage.dump().get(STORAGE_KEY) ?? '';
    expect(raw).not.toContain(FILTER_KEY);
    expect(JSON.parse(raw)).not.toHaveProperty('habitIds');
    expect(loadHabitFilter(storage)).toBeNull();
  });
});
