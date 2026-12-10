import { describe, expect, it } from 'vitest';
import { neutralSettings } from './fixture';
import {
  completedHabitIds,
  emptyStore,
  getDay,
  hasSettings,
  isHabitDone,
  toggleCheck,
  toggleDayWorkout,
  type Settings,
  type StoreData,
} from './store';

function withSettings(): StoreData {
  return { settings: neutralSettings(), days: {}, lastExport: null };
}

function settingsOf(store: StoreData): Settings {
  if (!hasSettings(store)) throw new Error('saknar vanor');
  return store.settings;
}

describe('dagar hålls isär', () => {
  it('sparar vanor och träningspass per datum', () => {
    let store: StoreData = withSettings();
    store = toggleCheck(store, '2026-12-10', 'vatten');
    store = toggleCheck(store, '2026-12-10', 'glas');
    store = toggleDayWorkout(store, '2026-12-11', 0, 0);
    store = toggleDayWorkout(store, '2026-12-11', 0, 1);

    const thursday = getDay(store, '2026-12-10');
    const friday = getDay(store, '2026-12-11');

    expect(thursday.checks.vatten).toBe(true);
    expect(thursday.checks.glas).toBe(true);
    expect(thursday.checks.lasa).toBe(false);
    expect(thursday.workout).toEqual([
      [false, false],
      [false, false],
    ]);
    expect(isHabitDone(settingsOf(store), thursday, 'pass')).toBe(false);

    expect(friday.checks.vatten).toBe(false);
    expect(friday.workout[0]).toEqual([true, true]);
    expect(completedHabitIds(settingsOf(store), thursday)).toEqual(['vatten', 'glas']);
  });

  it('ändrar inte en annan dags objekt när en dag uppdateras', () => {
    let store: StoreData = withSettings();
    store = toggleCheck(store, '2026-12-01', 'lasa');
    store = toggleCheck(store, '2026-12-02', 'vatten');
    const before = store.days['2026-12-01'];
    const next = toggleCheck(store, '2026-12-02', 'vatten');
    expect(next.days['2026-12-01']).toBe(before);
    expect(next.days['2026-12-02']).toBeUndefined();
  });

  it('markerar passet klart först när varje övning i varje varv är ifylld', () => {
    let store: StoreData = withSettings();
    for (const round of [0, 1]) {
      for (const index of [0, 1]) {
        expect(isHabitDone(settingsOf(store), getDay(store, '2026-12-10'), 'pass')).toBe(false);
        store = toggleDayWorkout(store, '2026-12-10', round, index);
      }
    }
    expect(isHabitDone(settingsOf(store), getDay(store, '2026-12-10'), 'pass')).toBe(true);

    store = toggleDayWorkout(store, '2026-12-10', 1, 0);
    const day = getDay(store, '2026-12-10');
    expect(isHabitDone(settingsOf(store), day, 'pass')).toBe(false);
    expect(day.workout).toEqual([
      [true, true],
      [false, true],
    ]);
  });

  it('låter inte nästa varv fyllas i förrän det föregående är klart', () => {
    const store = withSettings();
    const blocked = toggleDayWorkout(store, '2026-05-01', 1, 0);
    expect(blocked).toBe(store);
    expect(blocked.days['2026-05-01']).toBeUndefined();
  });

  it('kan bocka av fem vanor på samma dag', () => {
    let store: StoreData = withSettings();
    for (const id of ['vatten', 'lasa', 'glas', 'runda']) {
      store = toggleCheck(store, '2026-12-10', id);
    }
    for (const round of [0, 1]) {
      for (const index of [0, 1]) store = toggleDayWorkout(store, '2026-12-10', round, index);
    }
    expect(completedHabitIds(settingsOf(store), getDay(store, '2026-12-10'))).toEqual([
      'pass',
      'vatten',
      'lasa',
      'glas',
      'runda',
    ]);
    expect(emptyStore().settings).toBeNull();
  });
});
