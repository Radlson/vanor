import type { HabitDefinition } from '../model/habits';

type FilterButtonProps = {
  active: boolean;
  open: boolean;
  onToggleOpen: () => void;
};

type FilterPanelProps = {
  habits: readonly HabitDefinition[];
  selectedIds: readonly string[];
  active: boolean;
  onToggleHabit: (habitId: string) => void;
  onReset: () => void;
};

export function HabitFilterButton({ active, open, onToggleOpen }: FilterButtonProps) {
  return (
    <button
      type="button"
      className={`filter-button${active ? ' is-active' : ''}`}
      aria-pressed={active}
      aria-expanded={open}
      aria-controls="habit-filter-panel"
      data-testid="habit-filter"
      onClick={onToggleOpen}
    >
      <FilterIcon />
      <span className="visually-hidden">{active ? 'Filter aktiv, ändra vanor' : 'Filtrera vanor'}</span>
    </button>
  );
}

export function HabitFilterPanel({ habits, selectedIds, active, onToggleHabit, onReset }: FilterPanelProps) {
  const selected = new Set(selectedIds);
  return (
    <div className="filter-panel" id="habit-filter-panel" role="group" aria-label="Visa vanor i kalendern">
      <div className="filter-panel-top">
        <p>Visa i kalendern</p>
        <button type="button" className="filter-reset" onClick={onReset} disabled={!active}>
          Alla
        </button>
      </div>
      {habits.map((habit) => (
        <label key={habit.id} className="filter-row">
          <input
            type="checkbox"
            checked={selected.has(habit.id)}
            style={{ accentColor: habit.color }}
            onChange={() => onToggleHabit(habit.id)}
          />
          <span>{habit.name}</span>
        </label>
      ))}
    </div>
  );
}

function FilterIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="filter-icon">
      <path fill="currentColor" d="M3.5 5.2h17l-6.4 7.4v5.1l-4.2 2v-7.1L3.5 5.2Z" />
    </svg>
  );
}
