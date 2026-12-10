import { checkHabits, type HabitDefinition } from './habits';
import {
  emptyWorkout,
  isWorkoutDone,
  toggleWorkoutCheck,
  type WorkoutChecks,
  type WorkoutDefinition,
} from './workout';

export type Settings = {
  habits: HabitDefinition[];
  workout: WorkoutDefinition;
};

export type DayRecord = {
  checks: Record<string, boolean>;
  workout: WorkoutChecks;
};

export type StoreData = {
  settings: Settings | null;
  days: Record<string, DayRecord>;
  lastExport: string | null;
};

export function emptyStore(): StoreData {
  return { settings: null, days: {}, lastExport: null };
}

export function hasSettings(data: StoreData): data is StoreData & { settings: Settings } {
  return data.settings !== null;
}

export function emptyDay(settings: Settings): DayRecord {
  const checks: Record<string, boolean> = {};
  for (const habit of checkHabits(settings.habits)) {
    checks[habit.id] = false;
  }
  return { checks, workout: emptyWorkout(settings.workout) };
}

export function getDay(store: StoreData, dateKey: string): DayRecord {
  if (!store.settings) return { checks: {}, workout: [] };
  return store.days[dateKey] ?? emptyDay(store.settings);
}

function cloneDay(day: DayRecord): DayRecord {
  return {
    checks: { ...day.checks },
    workout: day.workout.map((round) => [...round]),
  };
}

function isDayEmpty(day: DayRecord): boolean {
  return (
    Object.values(day.checks).every((checked) => !checked) &&
    day.workout.every((round) => round.every((checked) => !checked))
  );
}

function writeDay(store: StoreData, dateKey: string, day: DayRecord): StoreData {
  const days = { ...store.days };
  if (isDayEmpty(day)) delete days[dateKey];
  else days[dateKey] = day;
  return { settings: store.settings, days, lastExport: store.lastExport };
}

export function isHabitDone(settings: Settings, day: DayRecord, habitId: string): boolean {
  const habit = settings.habits.find((item) => item.id === habitId);
  if (!habit) return false;
  if (habit.type === 'workout') return isWorkoutDone(day.workout, settings.workout);
  return day.checks[habitId] === true;
}

export function completedHabitIds(settings: Settings, day: DayRecord): string[] {
  return settings.habits.filter((habit) => isHabitDone(settings, day, habit.id)).map((habit) => habit.id);
}

export function toggleCheck(store: StoreData, dateKey: string, habitId: string): StoreData {
  if (!store.settings) return store;
  const habit = store.settings.habits.find((item) => item.id === habitId && item.type === 'check');
  if (!habit) return store;
  const current = cloneDay(getDay(store, dateKey));
  current.checks[habitId] = !current.checks[habitId];
  return writeDay(store, dateKey, current);
}

export function toggleDayWorkout(
  store: StoreData,
  dateKey: string,
  roundIndex: number,
  exerciseIndex: number,
): StoreData {
  if (!store.settings) return store;
  const current = getDay(store, dateKey);
  const workout = toggleWorkoutCheck(current.workout, store.settings.workout, roundIndex, exerciseIndex);
  if (workout === current.workout) return store;
  const next = cloneDay(current);
  next.workout = workout;
  return writeDay(store, dateKey, next);
}
