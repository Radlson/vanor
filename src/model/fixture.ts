import type { Settings } from './store';

/** Neutral habits for tests. Personal definitions stay out of the repository. */
export function neutralSettings(): Settings {
  return {
    habits: [
      { id: 'pass', name: 'Pass', icon: 'weights', color: '#0f6e6a', type: 'workout' },
      { id: 'vatten', name: 'Vatten', icon: 'drop', color: '#1f4e8c', type: 'check' },
      { id: 'lasa', name: 'Läsa', icon: 'book', color: '#5a4d86', type: 'check' },
      { id: 'glas', name: 'Glas', icon: 'glass', color: '#8a6000', type: 'check' },
      { id: 'runda', name: 'Runda', icon: 'foot', color: '#3d6b4f', type: 'check' },
    ],
    workout: {
      instruction: 'Gör övningarna i ordning.',
      rounds: 2,
      exercises: [
        { id: 'a', name: 'Övning A', reps: 10 },
        { id: 'b', name: 'Övning B', reps: 8 },
      ],
    },
  };
}
