import { describe, it, expect } from 'vitest';
import { validateTaskInput, validateCredentials, TITLE_MAX } from '../src/utils/validation';
import { mapAuthError } from '../src/utils/errors';
import { buildSummary } from '../src/utils/summary';
import { sortTasks } from '../src/utils/tasks';
import type { Task } from '../src/types/task';

describe('validateTaskInput', () => {
  it('exige un título no vacío', () => {
    expect(validateTaskInput({ title: '   ', description: '' })).toEqual({
      title: 'El título es obligatorio.',
    });
  });

  it('rechaza títulos demasiado largos (caso borde)', () => {
    const errors = validateTaskInput({ title: 'a'.repeat(TITLE_MAX + 1), description: '' });
    expect(errors.title).toMatch(/no puede superar/);
  });

  it('acepta una tarea válida sin errores', () => {
    expect(validateTaskInput({ title: 'Comprar pan', description: '' })).toEqual({});
  });
});

describe('validateCredentials', () => {
  it('detecta email inválido y contraseña corta', () => {
    expect(validateCredentials('no-es-mail', '123')).toEqual({
      email: 'Ingresá un email válido.',
      password: 'La contraseña debe tener al menos 6 caracteres.',
    });
  });
});

describe('mapAuthError', () => {
  it('traduce códigos de Firebase a mensajes comprensibles', () => {
    expect(mapAuthError('auth/wrong-password')).toBe('La contraseña es incorrecta.');
  });

  it('no expone códigos internos desconocidos', () => {
    const message = mapAuthError('auth/codigo-inventado');
    expect(message).not.toMatch(/auth\//);
  });
});

describe('buildSummary', () => {
  it('cuenta completadas y pendientes y arma el detalle', () => {
    const summary = buildSummary([
      { title: 'Estudiar', completed: true },
      { title: 'Entregar PI', completed: false },
    ]);

    expect(summary.total).toBe(2);
    expect(summary.completed).toBe(1);
    expect(summary.pending).toBe(1);
    expect(summary.text).toContain('- [x] Estudiar');
    expect(summary.text).toContain('- [ ] Entregar PI');
  });

  it('indica cuando no hay tareas', () => {
    expect(buildSummary([]).text).toContain('(no tenés tareas cargadas)');
  });
});

describe('sortTasks', () => {
  it('pone las pendientes primero y las más recientes arriba', () => {
    const base = { userId: 'u1', description: '', updatedAt: 0 };
    const tasks: Task[] = [
      { ...base, id: 'old-done', title: 'a', completed: true, createdAt: 1 },
      { ...base, id: 'new-pending', title: 'b', completed: false, createdAt: 3 },
      { ...base, id: 'old-pending', title: 'c', completed: false, createdAt: 2 },
    ];

    expect(sortTasks(tasks).map((t) => t.id)).toEqual(['new-pending', 'old-pending', 'old-done']);
  });
});
