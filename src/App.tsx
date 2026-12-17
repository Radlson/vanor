import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BackupBar } from './components/BackupBar';
import { Calendar, readVisibleMonth, scrollCurrentWeekToEnd } from './components/Calendar';
import { DayPanel } from './components/DayPanel';
import { HabitFilterButton, HabitFilterPanel } from './components/HabitFilter';
import { EmptyState } from './components/EmptyState';
import { WorkoutScreen } from './components/WorkoutScreen';
import {
  BACKUP_READ_ERROR,
  backupFilename,
  toBackupFile,
  tryRestore,
} from './model/backup';
import { buildWeeks, formatLongDate, formatMonthYear, parseDateKey, toDateKey } from './model/dates';
import { workoutHabit } from './model/habits';
import { backupReminder } from './model/backupReminder';
import {
  isHabitFilterActive,
  loadHabitFilter,
  saveHabitFilter,
  toggleIsolatedHabit,
  visibleHabitIds,
} from './model/filter';
import { loadStore, saveStore } from './model/storage';
import {
  completedHabitIds,
  emptyStore,
  getDay,
  hasSettings,
  toggleCheck,
  toggleDayWorkout,
  type StoreData,
} from './model/store';

const PAST_WEEKS = 52;

export function App() {
  const [data, setData] = useState<StoreData>(() => emptyStore());
  const [hydrated, setHydrated] = useState(false);
  const [selectedKey, setSelectedKey] = useState(() => toDateKey(new Date()));
  const [workoutOpen, setWorkoutOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pendingRestore, setPendingRestore] = useState<StoreData | null>(null);
  const [todayNonce, setTodayNonce] = useState(0);
  const [storedFilter, setStoredFilter] = useState<string[] | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [visibleMonthKey, setVisibleMonthKey] = useState<string | null>(null);
  const allowSave = useRef(false);
  const hydratedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loaded = loadStore();
    setData(loaded.data);
    setStoredFilter(loadHabitFilter(localStorage));
    hydratedRef.current = true;
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !allowSave.current || !hasSettings(data)) return;
    saveStore(data);
  }, [data, hydrated]);

  const todayKey = toDateKey(new Date());
  const weeks = useMemo(() => buildWeeks(parseDateKey(todayKey), PAST_WEEKS), [todayKey]);

  const settingsReady = hasSettings(data);
  function syncVisibleMonth() {
    const next = readVisibleMonth(scrollRef.current);
    if (!next) return;
    setVisibleMonthKey((current) => (current === next ? current : next));
  }

  useLayoutEffect(() => {
    if (!settingsReady) return;
    scrollCurrentWeekToEnd(scrollRef.current);
    syncVisibleMonth();
  }, [todayNonce, weeks, settingsReady]);

  function commit(recipe: (current: StoreData) => StoreData) {
    if (!hydratedRef.current) return;
    allowSave.current = true;
    setStatus(null);
    setData(recipe);
  }

  async function readJson(file: File): Promise<{ value: unknown } | { error: string }> {
    try {
      return { value: JSON.parse(await file.text()) as unknown };
    } catch {
      return { error: BACKUP_READ_ERROR };
    }
  }

  async function onImportFile(file: File) {
    const parsed = await readJson(file);
    if ('error' in parsed) {
      setError(parsed.error);
      return;
    }
    const result = tryRestore(data, parsed.value);
    if (!result.ok || !hasSettings(result.data)) {
      setError(result.ok ? 'Filen innehåller inga vanor. Ingen data ändrades.' : result.error);
      return;
    }
    allowSave.current = true;
    setWorkoutOpen(false);
    setData(result.data);
    setError(null);
    setStatus('Vanorna är importerade.');
  }

  function downloadBackup() {
    if (!hasSettings(data)) return;
    const now = new Date();
    const file = toBackupFile(data, now);
    const blob = new Blob([`${JSON.stringify(file, null, 2)}\n`], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backupFilename(now);
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    allowSave.current = true;
    setStatus(null);
    setData((current) => ({ ...current, lastExport: toDateKey(now) }));
  }

  async function onRestoreFile(file: File) {
    const parsed = await readJson(file);
    if ('error' in parsed) {
      setPendingRestore(null);
      setStatus(null);
      setError(parsed.error);
      return;
    }
    const result = tryRestore(data, parsed.value);
    if (!result.ok) {
      setPendingRestore(null);
      setStatus(null);
      setError(result.error);
      return;
    }
    setError(null);
    setStatus(null);
    setPendingRestore(result.data);
  }

  function confirmRestore() {
    if (!pendingRestore || !hydratedRef.current) return;
    allowSave.current = true;
    setWorkoutOpen(false);
    setData(pendingRestore);
    setPendingRestore(null);
    setError(null);
    setStatus('Backupen är återställd.');
  }

  if (!hydrated) {
    return (
      <main className="app">
        <h1>vanor</h1>
      </main>
    );
  }

  if (!hasSettings(data)) {
    return (
      <EmptyState
        error={error}
        onFile={(file) => {
          void onImportFile(file);
        }}
      />
    );
  }

  const settings = data.settings;
  const reminder = backupReminder(data.lastExport, todayKey);
  const training = workoutHabit(settings.habits);
  const selectedDay = getDay(data, selectedKey);
  const shownHabitIds = visibleHabitIds(settings.habits, storedFilter);
  const filterActive = isHabitFilterActive(settings.habits, storedFilter);
  const monthLabel = formatMonthYear(parseDateKey(visibleMonthKey ?? selectedKey));

  function persistFilter(ids: string[] | null) {
    setStoredFilter(ids);
    saveHabitFilter(ids, localStorage);
  }

  function toggleFilterHabit(habitId: string) {
    const current = new Set(shownHabitIds);
    if (current.has(habitId)) {
      if (current.size === 1) return;
      current.delete(habitId);
    } else {
      current.add(habitId);
    }
    const next = settings.habits.map((habit) => habit.id).filter((id) => current.has(id));
    persistFilter(next.length === settings.habits.length ? null : next);
  }

  return (
    <>
      <div className="app" inert={workoutOpen || pendingRestore !== null} aria-hidden={workoutOpen}>
        <header className="header">
          <div>
            <h1>vanor</h1>
            <p className="month">{monthLabel}</p>
          </div>
          <div className="header-actions">
            <HabitFilterButton
              active={filterActive}
              open={filterOpen}
              onToggleOpen={() => setFilterOpen((open) => !open)}
            />
            <button
              type="button"
              className="today-button"
              onClick={() => {
                setSelectedKey(todayKey);
                setWorkoutOpen(false);
                setTodayNonce((value) => value + 1);
              }}
            >
              Idag
            </button>
          </div>
        </header>
        {filterOpen ? (
          <HabitFilterPanel
            habits={settings.habits}
            selectedIds={shownHabitIds}
            active={filterActive}
            onToggleHabit={toggleFilterHabit}
            onReset={() => persistFilter(null)}
          />
        ) : null}
        <Calendar
          weeks={weeks}
          habits={settings.habits}
          selectedKey={selectedKey}
          todayKey={todayKey}
          completedFor={(dateKey) =>
            completedHabitIds(settings, getDay(data, dateKey)).filter((id) => shownHabitIds.includes(id))
          }
          onSelect={setSelectedKey}
          onScroll={syncVisibleMonth}
          scrollerRef={scrollRef}
          dayLabel={(date, done) => describeDay(date, done, settings.habits)}
        />
        <DayPanel
          dateKey={selectedKey}
          settings={settings}
          day={selectedDay}
          ready={hydrated}
          shownHabitIds={shownHabitIds}
          onToggleHabit={(habitId) => {
            commit((current) => toggleCheck(current, selectedKey, habitId));
          }}
          onIsolateHabit={(habitId) => {
            persistFilter(toggleIsolatedHabit(settings.habits, storedFilter, habitId));
          }}
          onOpenWorkout={() => setWorkoutOpen(true)}
        />
        <BackupBar
          disabled={false}
          due={reminder.due}
          hint={reminder.hint}
          error={error}
          status={status}
          onExport={downloadBackup}
          onFile={(file) => {
            void onRestoreFile(file);
          }}
        />
      </div>
      {workoutOpen && training ? (
        <WorkoutScreen
          dateKey={selectedKey}
          title={training.name}
          definition={settings.workout}
          checks={selectedDay.workout}
          accent={training.color}
          onClose={() => setWorkoutOpen(false)}
          onToggle={(roundIndex, exerciseIndex) => {
            commit((current) => toggleDayWorkout(current, selectedKey, roundIndex, exerciseIndex));
          }}
        />
      ) : null}
      {pendingRestore ? (
        <div className="dialog-backdrop">
          <div
            className="dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="restore-title"
            aria-describedby="restore-text"
          >
            <h2 id="restore-title">Ersätt sparade uppgifter?</h2>
            <p id="restore-text">
              Detta ersätter det som finns sparat i den här webbläsaren. En fil med version 2 ersätter också vanorna.
            </p>
            <div className="dialog-actions">
              <button type="button" className="text-button" onClick={() => setPendingRestore(null)}>
                Avbryt
              </button>
              <button type="button" className="danger-button" onClick={confirmRestore}>
                Ersätt
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function describeDay(date: Date, done: string[], habits: { id: string; name: string }[]): string {
  const when = formatLongDate(date);
  if (done.length === 0) return `${when}, inga avbockningar`;
  const names = done.map((id) => habits.find((habit) => habit.id === id)?.name ?? id);
  return `${when}, klart: ${names.join(', ')}`;
}
