export const ICON_IDS = ['weights', 'sit', 'tooth', 'foot', 'glass', 'drop', 'book'] as const;

export type IconId = (typeof ICON_IDS)[number];

export type HabitType = 'check' | 'workout';

export type HabitShape = 'circle' | 'diamond' | 'square' | 'triangle' | 'pill';

export type HabitDefinition = {
  id: string;
  name: string;
  icon: IconId;
  color: string;
  type: HabitType;
};

export function isIconId(value: string): value is IconId {
  return (ICON_IDS as readonly string[]).includes(value);
}

export function shapeForIcon(icon: IconId): HabitShape {
  switch (icon) {
    case 'weights':
      return 'circle';
    case 'sit':
      return 'diamond';
    case 'tooth':
      return 'square';
    case 'foot':
      return 'triangle';
    case 'glass':
      return 'pill';
    case 'drop':
      return 'circle';
    case 'book':
      return 'diamond';
  }
}

export function checkHabits(habits: readonly HabitDefinition[]): HabitDefinition[] {
  return habits.filter((habit) => habit.type === 'check');
}

export function workoutHabit(habits: readonly HabitDefinition[]): HabitDefinition | null {
  return habits.find((habit) => habit.type === 'workout') ?? null;
}
