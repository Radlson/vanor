import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

function normalizeBase(input: string | undefined): string {
  const value = input && input.trim() !== '' ? input.trim() : '/vanor/';
  if (value === './' || value === '.') return './';
  if (value === '/') return '/';
  const withLeading = value.startsWith('/') ? value : `/${value}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export default defineConfig({
  base: normalizeBase(process.env.BASE_PATH),
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
