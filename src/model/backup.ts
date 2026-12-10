import { isValidDateKey, toDateKey } from './dates';
import { ICON_IDS, isIconId, type HabitDefinition, type HabitType } from './habits';
import { emptyDay, type DayRecord, type Settings, type StoreData } from './store';
import { type ExerciseDefinition, type WorkoutChecks, type WorkoutDefinition } from './workout';

export const BACKUP_FORMAT_ERROR = 'Backupfilen har fel format. Ingen data ändrades.';

export const BACKUP_READ_ERROR = 'Filen kunde inte läsas. Ingen data ändrades.';

export const SETTINGS_REQUIRED_ERROR = 'Filen innehåller inga vanor. Ingen data ändrades.';

const MAX_HABITS = 8;
const LEGACY_AMBER = '#c05621';
const DISTINCT_AMBER = '#8a6000';
const MAX_EXERCISES = 12;
const MAX_ROUNDS = 6;
const MAX_DAYS = 5000;
const LEGACY_ROUND_LENGTH = 4;

export type LegacyDay = {
  checks: Record<string, boolean>;
  varv1: boolean[];
  varv2: boolean[];
};

export type BackupV1 = {
  formatVersion: 1;
  exportedAt?: string;
  days: Record<string, LegacyDay>;
};

export type BackupV2 = {
  formatVersion: 2;
  exportedAt?: string;
  habits: HabitDefinition[];
  workout: WorkoutDefinition;
  days: Record<string, DayRecord>;
};

export type BackupFile = BackupV1 | BackupV2;

export type BackupValidation = { ok: true; backup: BackupFile } | { ok: false; error: string };

export type RestoreResult = { ok: true; data: StoreData } | { ok: false; data: StoreData; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isBooleanArray(value: unknown, length: number): value is boolean[] {
  return Array.isArray(value) && value.length === length && value.every((item) => typeof item === 'boolean');
}

function parseHabit(value: unknown): HabitDefinition | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || !/^[a-z0-9-]{1,32}$/.test(value.id)) return null;
  if (typeof value.name !== 'string' || value.name.trim() === '' || value.name.length > 80) return null;
  if (typeof value.icon !== 'string' || !isIconId(value.icon)) return null;
  if (typeof value.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value.color)) return null;
  if (value.type !== 'check' && value.type !== 'workout') return null;
  return {
    id: value.id,
    name: value.name,
    icon: value.icon,
    color: habitColor(value.color),
    type: value.type as HabitType,
  };
}

function habitColor(color: string): string {
  const hex = color.toLowerCase();
  return hex === LEGACY_AMBER ? DISTINCT_AMBER : hex;
}

function parseExercise(value: unknown): ExerciseDefinition | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || !/^[a-z0-9-]{1,32}$/.test(value.id)) return null;
  if (typeof value.name !== 'string' || value.name.trim() === '' || value.name.length > 120) return null;
  if (typeof value.reps !== 'number' || !Number.isInteger(value.reps) || value.reps < 1 || value.reps > 500) {
    return null;
  }
  return { id: value.id, name: value.name, reps: value.reps };
}

export function parseSettings(value: unknown): Settings | null {
  if (!isRecord(value)) return null;
  if (!Array.isArray(value.habits) || value.habits.length < 1 || value.habits.length > MAX_HABITS) return null;
  const habits: HabitDefinition[] = [];
  for (const item of value.habits) {
    const habit = parseHabit(item);
    if (!habit) return null;
    habits.push(habit);
  }
  if (new Set(habits.map((habit) => habit.id)).size !== habits.length) return null;
  if (habits.filter((habit) => habit.type === 'workout').length !== 1) return null;

  if (!isRecord(value.workout)) return null;
  if (typeof value.workout.instruction !== 'string' || value.workout.instruction.trim() === '') return null;
  if (value.workout.instruction.length > 200) return null;
  if (
    typeof value.workout.rounds !== 'number' ||
    !Number.isInteger(value.workout.rounds) ||
    value.workout.rounds < 1 ||
    value.workout.rounds > MAX_ROUNDS
  ) {
    return null;
  }
  if (!Array.isArray(value.workout.exercises) || value.workout.exercises.length < 1) return null;
  if (value.workout.exercises.length > MAX_EXERCISES) return null;
  const exercises: ExerciseDefinition[] = [];
  for (const item of value.workout.exercises) {
    const exercise = parseExercise(item);
    if (!exercise) return null;
    exercises.push(exercise);
  }
  if (new Set(exercises.map((exercise) => exercise.id)).size !== exercises.length) return null;

  return {
    habits,
    workout: {
      instruction: value.workout.instruction,
      rounds: value.workout.rounds,
      exercises,
    },
  };
}

function parseV2Day(value: unknown, settings: Settings): DayRecord | null {
  if (!isRecord(value)) return null;
  if (!isRecord(value.checks)) return null;
  const checkIds = settings.habits.filter((habit) => habit.type === 'check').map((habit) => habit.id);
  const checks: Record<string, boolean> = {};
  const seen = new Set<string>();
  for (const [key, item] of Object.entries(value.checks)) {
    if (!checkIds.includes(key) || typeof item !== 'boolean') return null;
    checks[key] = item;
    seen.add(key);
  }
  if (seen.size !== checkIds.length) return null;

  if (!Array.isArray(value.workout) || value.workout.length !== settings.workout.rounds) return null;
  const workout: WorkoutChecks = [];
  for (const round of value.workout) {
    if (!isBooleanArray(round, settings.workout.exercises.length)) return null;
    workout.push([...round]);
  }
  return { checks, workout };
}

function parseLegacyDay(value: unknown): LegacyDay | null {
  if (!isRecord(value)) return null;
  if (!isRecord(value.workout)) return null;
  if (!isBooleanArray(value.workout.varv1, LEGACY_ROUND_LENGTH)) return null;
  if (!isBooleanArray(value.workout.varv2, LEGACY_ROUND_LENGTH)) return null;
  const checks: Record<string, boolean> = {};
  for (const [key, item] of Object.entries(value)) {
    if (key === 'workout') continue;
    if (typeof item !== 'boolean') return null;
    checks[key] = item;
  }
  return {
    checks,
    varv1: [...value.workout.varv1],
    varv2: [...value.workout.varv2],
  };
}

function parseDays<T>(value: unknown, parseDay: (day: unknown) => T | null): Record<string, T> | null {
  if (!isRecord(value)) return null;
  const entries = Object.entries(value);
  if (entries.length > MAX_DAYS) return null;
  const days: Record<string, T> = {};
  for (const [key, day] of entries) {
    if (!isValidDateKey(key)) return null;
    const parsed = parseDay(day);
    if (!parsed) return null;
    days[key] = parsed;
  }
  return days;
}

export function validateBackup(raw: unknown): BackupValidation {
  if (!isRecord(raw)) return { ok: false, error: BACKUP_FORMAT_ERROR };
  if (raw.exportedAt !== undefined && typeof raw.exportedAt !== 'string') {
    return { ok: false, error: BACKUP_FORMAT_ERROR };
  }

  if (raw.formatVersion === 1) {
    const days = parseDays(raw.days, parseLegacyDay);
    if (!days) return { ok: false, error: BACKUP_FORMAT_ERROR };
    const backup: BackupV1 = { formatVersion: 1, days };
    if (typeof raw.exportedAt === 'string') backup.exportedAt = raw.exportedAt;
    return { ok: true, backup };
  }

  if (raw.formatVersion === 2) {
    const settings = parseSettings(raw);
    if (!settings) return { ok: false, error: BACKUP_FORMAT_ERROR };
    const days = parseDays(raw.days === undefined ? {} : raw.days, (day) => parseV2Day(day, settings));
    if (!days) return { ok: false, error: BACKUP_FORMAT_ERROR };
    const backup: BackupV2 = {
      formatVersion: 2,
      habits: settings.habits,
      workout: settings.workout,
      days,
    };
    if (typeof raw.exportedAt === 'string') backup.exportedAt = raw.exportedAt;
    return { ok: true, backup };
  }

  return { ok: false, error: BACKUP_FORMAT_ERROR };
}

function applyLegacyHistory(current: StoreData & { settings: Settings }, backup: BackupV1): StoreData {
  const days: Record<string, DayRecord> = {};
  for (const [key, legacy] of Object.entries(backup.days)) {
    const day = emptyDay(current.settings);
    for (const habit of current.settings.habits) {
      if (habit.type === 'check' && legacy.checks[habit.id] === true) day.checks[habit.id] = true;
    }
    const source = [legacy.varv1, legacy.varv2];
    for (let round = 0; round < day.workout.length && round < source.length; round += 1) {
      for (let index = 0; index < day.workout[round].length && index < source[round].length; index += 1) {
        day.workout[round][index] = source[round][index];
      }
    }
    const filled =
      Object.values(day.checks).some(Boolean) || day.workout.some((round) => round.some(Boolean));
    if (filled) days[key] = day;
  }
  return { settings: current.settings, days, lastExport: current.lastExport };
}

function storeFromV2(backup: BackupV2): StoreData {
  const settings: Settings = {
    habits: backup.habits.map((habit) => ({ ...habit })),
    workout: {
      instruction: backup.workout.instruction,
      rounds: backup.workout.rounds,
      exercises: backup.workout.exercises.map((exercise) => ({ ...exercise })),
    },
  };
  const days: Record<string, DayRecord> = {};
  for (const [key, day] of Object.entries(backup.days)) {
    days[key] = {
      checks: { ...day.checks },
      workout: day.workout.map((round) => [...round]),
    };
  }
  return { settings, days, lastExport: null };
}

export function tryRestore(current: StoreData, raw: unknown): RestoreResult {
  const validated = validateBackup(raw);
  if (!validated.ok) return { ok: false, data: current, error: validated.error };
  if (validated.backup.formatVersion === 1) {
    if (!current.settings) return { ok: false, data: current, error: SETTINGS_REQUIRED_ERROR };
    return {
      ok: true,
      data: applyLegacyHistory({ settings: current.settings, days: current.days, lastExport: current.lastExport }, validated.backup),
    };
  }
  return { ok: true, data: { ...storeFromV2(validated.backup), lastExport: current.lastExport } };
}

export function toBackupFile(data: StoreData & { settings: Settings }, exportedAt: Date): BackupV2 {
  const stored = storeFromV2({
    formatVersion: 2,
    habits: data.settings.habits,
    workout: data.settings.workout,
    days: data.days,
  });
  return {
    formatVersion: 2,
    exportedAt: exportedAt.toISOString(),
    habits: stored.settings!.habits,
    workout: stored.settings!.workout,
    days: stored.days,
  };
}

export function backupFilename(now: Date): string {
  return `vanor-backup-${toDateKey(now)}.json`;
}

export const KNOWN_ICON_IDS = ICON_IDS;
