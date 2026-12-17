import { HabitIcon } from './Icons';
import { formatLongDate, parseDateKey } from '../model/dates';
import { isHabitIsolated } from '../model/filter';
import { type HabitDefinition } from '../model/habits';
import { isHabitDone, type DayRecord, type Settings } from '../model/store';
import { countChecks, totalChecks } from '../model/workout';

type DayPanelProps = {
  dateKey: string;
  settings: Settings;
  day: DayRecord;
  ready: boolean;
  shownHabitIds: readonly string[];
  onToggleHabit: (habitId: string) => void;
  onIsolateHabit: (habitId: string) => void;
  onOpenWorkout: () => void;
};

export function DayPanel({
  dateKey,
  settings,
  day,
  ready,
  shownHabitIds,
  onToggleHabit,
  onIsolateHabit,
  onOpenWorkout,
}: DayPanelProps) {
  const dateLabel = formatLongDate(parseDateKey(dateKey));

  return (
    <section className="day-panel" aria-label={dateLabel}>
      <h2>{dateLabel}</h2>
      {settings.habits.map((habit) => {
        const isolated = isHabitIsolated(settings.habits, shownHabitIds, habit.id);
        const filteredOut = !shownHabitIds.includes(habit.id);
        const rowClass = `habit-row${isolated ? ' is-isolated' : ''}${filteredOut ? ' is-filtered-out' : ''}`;
        return habit.type === 'workout' ? (
          <WorkoutRow
            key={habit.id}
            habit={habit}
            day={day}
            settings={settings}
            ready={ready}
            rowClass={rowClass}
            isolated={isolated}
            onOpen={onOpenWorkout}
            onIsolate={() => onIsolateHabit(habit.id)}
          />
        ) : (
          <div key={habit.id} className={rowClass}>
            <IsolateButton habit={habit} isolated={isolated} onIsolate={() => onIsolateHabit(habit.id)} />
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

function IsolateButton({
  habit,
  isolated,
  onIsolate,
}: {
  habit: HabitDefinition;
  isolated: boolean;
  onIsolate: () => void;
}) {
  return (
    <button
      type="button"
      className="habit-isolate"
      style={{ color: habit.color }}
      aria-pressed={isolated}
      aria-label={isolated ? 'Visa alla vanor i kalendern' : 'Visa bara den här vanan i kalendern'}
      onClick={onIsolate}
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
  isolated,
  onOpen,
  onIsolate,
}: {
  habit: HabitDefinition;
  day: DayRecord;
  settings: Settings;
  ready: boolean;
  rowClass: string;
  isolated: boolean;
  onOpen: () => void;
  onIsolate: () => void;
}) {
  const done = isHabitDone(settings, day, habit.id);
  const count = countChecks(day.workout);
  const total = totalChecks(settings.workout);
  const status = done ? 'Klar' : count === 0 ? 'Inte påbörjad' : `${count} av ${total}`;
  return (
    <div className={rowClass}>
      <IsolateButton habit={habit} isolated={isolated} onIsolate={onIsolate} />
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
