import { HabitIcon } from './Icons';
import { formatLongDate, parseDateKey } from '../model/dates';
import { selectedHabitIds } from '../model/filter';
import { type HabitDefinition } from '../model/habits';
import { isHabitDone, type DayRecord, type Settings } from '../model/store';
import { countChecks, totalChecks } from '../model/workout';

type DayPanelProps = {
  dateKey: string;
  settings: Settings;
  day: DayRecord;
  ready: boolean;
  storedFilter: readonly string[] | null;
  onToggleHabit: (habitId: string) => void;
  onToggleSelected: (habitId: string) => void;
  onOpenWorkout: () => void;
};

export function DayPanel({
  dateKey,
  settings,
  day,
  ready,
  storedFilter,
  onToggleHabit,
  onToggleSelected,
  onOpenWorkout,
}: DayPanelProps) {
  const dateLabel = formatLongDate(parseDateKey(dateKey));
  const selectedIds = selectedHabitIds(settings.habits, storedFilter);
  const selecting = selectedIds.length > 0;

  return (
    <section className="day-panel" aria-label={dateLabel}>
      <h2>{dateLabel}</h2>
      {settings.habits.map((habit) => {
        const selected = selectedIds.includes(habit.id);
        const filteredOut = selecting && !selected;
        const rowClass = `habit-row${selected ? ' is-selected' : ''}${filteredOut ? ' is-filtered-out' : ''}`;
        return habit.type === 'workout' ? (
          <WorkoutRow
            key={habit.id}
            habit={habit}
            day={day}
            settings={settings}
            ready={ready}
            rowClass={rowClass}
            selected={selected}
            onOpen={onOpenWorkout}
            onToggleSelected={() => onToggleSelected(habit.id)}
          />
        ) : (
          <div key={habit.id} className={rowClass}>
            <SelectButton habit={habit} selected={selected} onToggle={() => onToggleSelected(habit.id)} />
            <label className="habit-check">
              <span className="visually-hidden">{habit.name}</span>
              <input
                type="checkbox"
                checked={day.checks[habit.id] === true}
                disabled={!ready}
                style={{ accentColor: habit.color }}
                onChange={() => onToggleHabit(habit.id)}
              />
            </label>
          </div>
        );
      })}
    </section>
  );
}

function SelectButton({
  habit,
  selected,
  onToggle,
}: {
  habit: HabitDefinition;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="habit-isolate"
      style={{ color: habit.color }}
      aria-pressed={selected}
      aria-label={selected ? 'Ta bort vanan från kalendern' : 'Visa vanan i kalendern'}
      onClick={onToggle}
    >
      <span className="habit-icon">
        <HabitIcon id={habit.icon} />
      </span>
      <span className="habit-name">{habit.name}</span>
    </button>
  );
}

function WorkoutRow({
  habit,
  day,
  settings,
  ready,
  rowClass,
  selected,
  onOpen,
  onToggleSelected,
}: {
  habit: HabitDefinition;
  day: DayRecord;
  settings: Settings;
  ready: boolean;
  rowClass: string;
  selected: boolean;
  onOpen: () => void;
  onToggleSelected: () => void;
}) {
  const done = isHabitDone(settings, day, habit.id);
  const count = countChecks(day.workout);
  const total = totalChecks(settings.workout);
  const status = done ? 'Klar' : count === 0 ? 'Inte påbörjad' : `${count} av ${total}`;
  return (
    <div className={rowClass}>
      <SelectButton habit={habit} selected={selected} onToggle={onToggleSelected} />
      <button type="button" className="habit-open" data-testid="open-workout" onClick={onOpen} disabled={!ready}>
        <span className={`habit-status${done ? ' is-done' : ''}`}>{status}</span>
        <span className="chevron" aria-hidden="true">
          ›
        </span>
        <span className="visually-hidden">{habit.name}</span>
      </button>
    </div>
  );
}
