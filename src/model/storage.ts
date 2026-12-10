import { tryRestore, validateBackup, type BackupV2 } from './backup';
import { isValidDateKey } from './dates';
import { emptyStore, hasSettings, type StoreData } from './store';

export const STORAGE_KEY = 'vanor.v2';

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export type LoadResult = {
  data: StoreData;
  ok: boolean;
};

export function loadStore(storage: StorageLike = localStorage): LoadResult {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return { data: emptyStore(), ok: true };
  try {
    const parsed = JSON.parse(raw) as unknown;
    const validated = validateBackup(parsed);
    if (!validated.ok || validated.backup.formatVersion !== 2) return { data: emptyStore(), ok: false };
    const restored = tryRestore(emptyStore(), parsed);
    if (!restored.ok) return { data: emptyStore(), ok: false };
    return { data: { ...restored.data, lastExport: readLastExport(parsed) }, ok: true };
  } catch {
    return { data: emptyStore(), ok: false };
  }
}

export function saveStore(data: StoreData, storage: StorageLike = localStorage): void {
  if (!hasSettings(data)) return;
  const payload: BackupV2 & { lastExport?: string } = {
    formatVersion: 2,
    habits: data.settings.habits,
    workout: data.settings.workout,
    days: data.days,
  };
  if (data.lastExport) payload.lastExport = data.lastExport;
  storage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function readLastExport(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const value = (raw as Record<string, unknown>).lastExport;
  if (typeof value !== 'string' || !isValidDateKey(value)) return null;
  return value;
}
