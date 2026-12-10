import { describe, expect, it } from 'vitest';
import {
  emptyWorkout,
  isRoundUnlocked,
  isWorkoutDone,
  toggleWorkoutCheck,
  totalChecks,
  type WorkoutDefinition,
} from './workout';

const definition: WorkoutDefinition = {
  instruction: 'Gör övningarna i ordning.',
  rounds: 2,
  exercises: [
    { id: 'a', name: 'Övning A', reps: 10 },
    { id: 'b', name: 'Övning B', reps: 10 },
    { id: 'c', name: 'Övning C', reps: 10 },
  ],
};

function allDone() {
  return definition.exercises.map(() => true);
}

describe('träningspass', () => {
  it('kräver alla rutor i alla varv', () => {
    const almost = [allDone(), [true, true, false]];
    expect(isWorkoutDone(emptyWorkout(definition), definition)).toBe(false);
    expect(isWorkoutDone(almost, definition)).toBe(false);
    expect(isWorkoutDone([allDone(), allDone()], definition)).toBe(true);
    expect(totalChecks(definition)).toBe(6);
  });

  it('låser upp nästa varv först när det föregående är klart', () => {
    let workout = emptyWorkout(definition);
    expect(isRoundUnlocked(workout, 1, definition.exercises.length)).toBe(false);
    const blocked = toggleWorkoutCheck(workout, definition, 1, 0);
    expect(blocked).toBe(workout);

    for (let index = 0; index < definition.exercises.length; index += 1) {
      workout = toggleWorkoutCheck(workout, definition, 0, index);
    }
    expect(isRoundUnlocked(workout, 1, definition.exercises.length)).toBe(true);
    workout = toggleWorkoutCheck(workout, definition, 1, 2);
    expect(workout[1]).toEqual([false, false, true]);
  });

  it('tar bort klar-status vid avbockning men behåller övriga rutor', () => {
    const done = [allDone(), allDone()];
    const unchecked = toggleWorkoutCheck(done, definition, 0, 0);
    expect(isWorkoutDone(unchecked, definition)).toBe(false);
    expect(unchecked[0]).toEqual([false, true, true]);
    expect(unchecked[1]).toEqual([true, true, true]);
    expect(isRoundUnlocked(unchecked, 1, definition.exercises.length)).toBe(false);
    expect(toggleWorkoutCheck(unchecked, definition, 1, 1)).toBe(unchecked);

    const later = toggleWorkoutCheck(done, definition, 1, 1);
    expect(isWorkoutDone(later, definition)).toBe(false);
    expect(later[0]).toEqual([true, true, true]);
    expect(later[1]).toEqual([true, false, true]);
  });
});
