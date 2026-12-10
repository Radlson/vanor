import { useEffect, useRef } from 'react';
import { formatLongDate, parseDateKey } from '../model/dates';
import { isRoundUnlocked, isWorkoutDone, repsLabel, type WorkoutChecks, type WorkoutDefinition } from '../model/workout';

type WorkoutScreenProps = {
  dateKey: string;
  title: string;
  definition: WorkoutDefinition;
  checks: WorkoutChecks;
  accent: string;
  onToggle: (roundIndex: number, exerciseIndex: number) => void;
  onClose: () => void;
};

export function WorkoutScreen({ dateKey, title, definition, checks, accent, onToggle, onClose }: WorkoutScreenProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const done = isWorkoutDone(checks, definition);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  return (
    <section className="workout" aria-labelledby="workout-title">
      <div className="workout-top">
        <button ref={closeRef} type="button" className="text-button" onClick={onClose}>
          Tillbaka
        </button>
        <h2 id="workout-title">{title}</h2>
        <p className="workout-date">{formatLongDate(parseDateKey(dateKey))}</p>
      </div>
      <p className="instruction">{definition.instruction}</p>
      {Array.from({ length: definition.rounds }, (_, roundIndex) => {
        const unlocked = isRoundUnlocked(checks, roundIndex, definition.exercises.length);
        return (
          <fieldset key={roundIndex} className={unlocked ? 'round' : 'round is-locked'} disabled={!unlocked}>
            <legend>Varv {roundIndex + 1}</legend>
            {!unlocked ? (
              <p className="lock-note">Varv {roundIndex + 1} låses upp när varv {roundIndex} är klart.</p>
            ) : null}
            {definition.exercises.map((exercise, exerciseIndex) => (
              <label key={exercise.id} className="exercise">
                <input
                  type="checkbox"
                  checked={checks[roundIndex]?.[exerciseIndex] === true}
                  style={{ accentColor: accent }}
                  aria-label={`${exercise.name}, varv ${roundIndex + 1}`}
                  onChange={() => onToggle(roundIndex, exerciseIndex)}
                />
                <span className="exercise-copy">
                  <span className="exercise-name">{exercise.name}</span>
                  <span className="exercise-reps">{repsLabel(exercise.reps)}</span>
                </span>
              </label>
            ))}
          </fieldset>
        );
      })}
      {done ? <p className="done-note">Alla avbockningar är klara.</p> : null}
    </section>
  );
}
