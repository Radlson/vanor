export const FILTER_KEY = 'vanor.filter';

export type FilterStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export function visibleHabitIds(habits: readonly { id: string }[], stored: readonly string[] | null): string[] {
  const ids = habits.map((habit) => habit.id);
  if (!stored) return ids;
  const allowed = new Set(stored);
  const picked = ids.filter((id) => allowed.has(id));
  if (picked.length === 0) return ids;
  return picked;
}

export function isHabitFilterActive(habits: readonly { id: string }[], stored: readonly string[] | null): boolean {
  return visibleHabitIds(habits, stored).length !== habits.length;
}

export function loadHabitFilter(storage: FilterStorage): string[] | null {
  const raw = storage.getItem(FILTER_KEY);
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const ids = (parsed as { habitIds?: unknown }).habitIds;
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string')) return null;
    return ids;
  } catch {
    return null;
  }
}

export function saveHabitFilter(ids: readonly string[] | null, storage: FilterStorage): void {
  if (ids === null) {
    storage.removeItem(FILTER_KEY);
    return;
  }
  storage.setItem(FILTER_KEY, JSON.stringify({ habitIds: [...ids] }));
}
