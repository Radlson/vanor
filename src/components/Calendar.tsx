import type { RefObject } from 'react';
import { calendarRows, toDateKey, weekdayLabels } from '../model/dates';
import { shapeForIcon, type HabitDefinition } from '../model/habits';

type CalendarProps = {
  weeks: Date[][];
  habits: HabitDefinition[];
  selectedKey: string;
  todayKey: string;
  completedFor: (dateKey: string) => string[];
  onSelect: (dateKey: string) => void;
  onScroll: () => void;
  scrollerRef: RefObject<HTMLDivElement | null>;
  dayLabel: (date: Date, done: string[]) => string;
};

export function Calendar({
  weeks,
  habits,
  selectedKey,
  todayKey,
  completedFor,
  onSelect,
  onScroll,
  scrollerRef,
  dayLabel,
}: CalendarProps) {
  return (
    <div className="calendar">
      <div className="weekdays" aria-hidden="true">
        {weekdayLabels().map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className="calendar-scroll" ref={scrollerRef} data-testid="calendar-scroll" onScroll={onScroll}>
        {calendarRows(weeks).map((row) => {
          if (row.type === 'month') {
            return (
              <p
                key={row.monthKey}
                className="month-gap"
                data-month={row.monthKey}
                data-testid="month-gap"
              >
                {row.label}
              </p>
            );
          }
          const week = row.days;
          const weekKey = toDateKey(week[0]);
          const containsToday = week.some((date) => toDateKey(date) === todayKey);
          return (
            <div
              className="week"
              key={weekKey}
              data-month={weekKey}
              data-current-week={containsToday ? 'true' : undefined}
            >
              {week.map((date) => {
                const dateKey = toDateKey(date);
                const done = completedFor(dateKey);
                const isToday = dateKey === todayKey;
                const isSelected = dateKey === selectedKey;
                return (
                  <button
                    key={dateKey}
                    type="button"
                    className={`day${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
                    aria-pressed={isSelected}
                    aria-label={dayLabel(date, done)}
                    data-today={isToday ? 'true' : undefined}
                    onClick={() => onSelect(dateKey)}
                  >
                    <span className="day-number">{date.getDate()}</span>
                    <span className="dots">
                      {done.map((habitId) => {
                        const habit = habits.find((item) => item.id === habitId);
                        if (!habit) return null;
                        return (
                          <span
                            key={habitId}
                            className={`dot dot-${shapeForIcon(habit.icon)}`}
                            style={{ color: habit.color }}
                          />
                        );
                      })}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function scrollCurrentWeekToEnd(scroller: HTMLElement | null) {
  if (!scroller) return;
  const current = scroller.querySelector<HTMLElement>('[data-current-week="true"]');
  if (!current) return;
  const top = current.offsetTop - (scroller.clientHeight - current.offsetHeight);
  scroller.scrollTop = Math.max(0, top);
}

export function readVisibleMonth(scroller: HTMLElement | null): string | null {
  if (!scroller) return null;
  const top = scroller.getBoundingClientRect().top;
  for (const node of scroller.querySelectorAll<HTMLElement>('[data-month]')) {
    if (node.getBoundingClientRect().bottom > top + 1) return node.dataset.month ?? null;
  }
  return null;
}
