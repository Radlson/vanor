export type ExerciseDefinition = {
  id: string;
  name: string;
  reps: number;
};

export type WorkoutDefinition = {
  instruction: string;
  rounds: number;
  exercises: ExerciseDefinition[];
};

/** Checks indexed as [round][exercise]. */
export type WorkoutChecks = boolean[][];

export function emptyWorkout(definition: WorkoutDefinition): WorkoutChecks {
  return Array.from({ length: definition.rounds }, () => definition.exercises.map(() => false));
}

export function isRoundComplete(checks: readonly boolean[] | undefined, exerciseCount: number): boolean {
  return !!checks && checks.length === exerciseCount && checks.every(Boolean);
}

export function isRoundUnlocked(workout: WorkoutChecks, roundIndex: number, exerciseCount: number): boolean {
  if (roundIndex <= 0) return true;
  return isRoundComplete(workout[roundIndex - 1], exerciseCount);
}

export function totalChecks(definition: WorkoutDefinition): number {
  return definition.rounds * definition.exercises.length;
}

export function countChecks(workout: WorkoutChecks): number {
  return workout.reduce((sum, round) => sum + round.filter(Boolean).length, 0);
}

export function isWorkoutDone(workout: WorkoutChecks, definition: WorkoutDefinition): boolean {
  if (workout.length !== definition.rounds) return false;
  return workout.every((round) => isRoundComplete(round, definition.exercises.length));
}

export function toggleWorkoutCheck(
  workout: WorkoutChecks,
  definition: WorkoutDefinition,
  roundIndex: number,
  exerciseIndex: number,
): WorkoutChecks {
  const exerciseCount = definition.exercises.length;
  if (roundIndex < 0 || roundIndex >= definition.rounds) return workout;
  if (exerciseIndex < 0 || exerciseIndex >= exerciseCount) return workout;
  if (!isRoundUnlocked(workout, roundIndex, exerciseCount)) return workout;
  const next = workout.map((round) => [...round]);
  next[roundIndex][exerciseIndex] = !next[roundIndex][exerciseIndex];
  return next;
}

export function repsLabel(reps: number): string {
  return reps === 1 ? '1 repetition' : `${reps} repetitioner`;
}
