import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: import.meta.dirname,
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.spec.ts'],
  },
});
