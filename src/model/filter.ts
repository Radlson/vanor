export const FILTER_KEY = 'vanor.filter';

export type FilterStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

/** Selected habit ids in list order. Empty means every habit is visible. */
export function selectedHabitIds(habits: readonly { id: string }[], stored: readonly string[] | null): string[] {
  if (!stored) return [];
  const allowed = new Set(stored);
  const picked = habits.map((habit) => habit.id).filter((id) => allowed.has(id));
  if (picked.length === 0 || picked.length === habits.length) return [];
  return picked;
}

export function visibleHabitIds(habits: readonly { id: string }[], stored: readonly string[] | null): string[] {
  const selected = selectedHabitIds(habits, stored);
  return selected.length === 0 ? habits.map((habit) => habit.id) : selected;
}

export function toggleSelectedHabit(
  habits: readonly { id: string }[],
  stored: readonly string[] | null,
  habitId: string,
): string[] | null {
  if (!habits.some((habit) => habit.id === habitId)) {
    const selected = selectedHabitIds(habits, stored);
    return selected.length === 0 ? null : selected;
  }
  const current = new Set(selectedHabitIds(habits, stored));
  if (current.has(habitId)) current.delete(habitId);
  else current.add(habitId);
  if (current.size === 0) return null;
  return habits.map((habit) => habit.id).filter((id) => current.has(id));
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
  if (ids === null || ids.length === 0) {
    storage.removeItem(FILTER_KEY);
    return;
  }
  storage.setItem(FILTER_KEY, JSON.stringify({ habitIds: [...ids] }));
}

/** Drop unknown ids, and turn a stored set of every habit into the empty "show all" selection. */
export function migrateHabitFilter(habits: readonly { id: string }[], storage: FilterStorage): string[] | null {
  const selected = selectedHabitIds(habits, loadHabitFilter(storage));
  const next = selected.length === 0 ? null : selected;
  saveHabitFilter(next, storage);
  return next;
}
