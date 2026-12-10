import { HabitIcon } from './Icons';
import { formatLongDate, parseDateKey } from '../model/dates';
import { type HabitDefinition } from '../model/habits';
import { isHabitDone, type DayRecord, type Settings } from '../model/store';
import { countChecks, totalChecks } from '../model/workout';

type DayPanelProps = {
  dateKey: string;
  settings: Settings;
  day: DayRecord;
  ready: boolean;
  onToggleHabit: (habitId: string) => void;
  onOpenWorkout: () => void;
};

export function DayPanel({ dateKey, settings, day, ready, onToggleHabit, onOpenWorkout }: DayPanelProps) {
  const dateLabel = formatLongDate(parseDateKey(dateKey));

  return (
    <section className="day-panel" aria-label={dateLabel}>
      <h2>{dateLabel}</h2>
      {settings.habits.map((habit) =>
        habit.type === 'workout' ? (
          <WorkoutRow
            key={habit.id}
            habit={habit}
            day={day}
            settings={settings}
            ready={ready}
            onOpen={onOpenWorkout}
          />
        ) : (
          <label key={habit.id} className="habit-row">
            <span className="habit-icon" style={{ color: habit.color }}>
              <HabitIcon id={habit.icon} />
            </span>
            <span className="habit-name">{habit.name}</span>
            <input
              type="checkbox"
              checked={day.checks[habit.id] === true}
              disabled={!ready}
              style={{ accentColor: habit.color }}
              onChange={() => onToggleHabit(habit.id)}
            />
          </label>
        ),
      )}
    </section>
  );
}

function WorkoutRow({
  habit,
  day,
  settings,
  ready,
  onOpen,
}: {
  habit: HabitDefinition;
  day: DayRecord;
  settings: Settings;
  ready: boolean;
  onOpen: () => void;
}) {
  const done = isHabitDone(settings, day, habit.id);
  const count = countChecks(day.workout);
  const total = totalChecks(settings.workout);
  const status = done ? 'Klar' : count === 0 ? 'Inte påbörjad' : `${count} av ${total}`;
  return (
    <button type="button" className="habit-row" onClick={onOpen} disabled={!ready}>
      <span className="habit-icon" style={{ color: habit.color }}>
        <HabitIcon id={habit.icon} />
      </span>
      <span className="habit-name">{habit.name}</span>
      <span className={`habit-status${done ? ' is-done' : ''}`}>{status}</span>
      <span className="chevron" aria-hidden="true">
        ›
      </span>
    </button>
  );
}
