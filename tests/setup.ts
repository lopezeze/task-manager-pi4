import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Limpia el DOM entre tests para que no se mezclen renders
afterEach(() => {
  cleanup();
});
