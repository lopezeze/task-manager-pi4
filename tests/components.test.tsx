import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { TaskForm } from '../src/components/TaskForm';
import { TaskList } from '../src/components/TaskList';
import { ProtectedRoute } from '../src/routes/ProtectedRoute';
import { useAuth } from '../src/hooks/useAuth';
import type { Task } from '../src/types/task';

// Se mockea el hook de autenticación: así no se inicializa Firebase en los tests
vi.mock('../src/hooks/useAuth', () => ({ useAuth: vi.fn() }));

const tasks: Task[] = [
  { id: '1', userId: 'u1', title: 'Estudiar React', description: 'Hooks', completed: false, createdAt: 1, updatedAt: 1 },
  { id: '2', userId: 'u1', title: 'Pagar luz', description: '', completed: true, createdAt: 2, updatedAt: 2 },
];

describe('TaskForm', () => {
  it('muestra error y no envía si el título está vacío', async () => {
    const onSubmit = vi.fn();
    render(<TaskForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Agregar tarea' }));

    expect(screen.getByRole('alert')).toHaveTextContent('El título es obligatorio.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('envía título y descripción sin espacios sobrantes', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<TaskForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Título'), '  Comprar pan  ');
    await userEvent.type(screen.getByLabelText('Descripción'), 'En la esquina');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar tarea' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ title: 'Comprar pan', description: 'En la esquina' }),
    );
    expect(screen.getByLabelText('Título')).toHaveValue('');
  });

  it('muestra el error del servidor si falla el guardado', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('No se pudo crear la tarea. Intentá de nuevo.'));
    render(<TaskForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Título'), 'Algo');
    await userEvent.click(screen.getByRole('button', { name: 'Agregar tarea' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo crear la tarea.');
  });
});

describe('TaskList', () => {
  it('muestra un mensaje cuando no hay tareas', () => {
    render(<TaskList tasks={[]} onToggle={vi.fn()} onDelete={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByText(/Todavía no tenés tareas/)).toBeInTheDocument();
  });

  it('renderiza las tareas y llama a onToggle con el nuevo estado', async () => {
    const onToggle = vi.fn();
    render(<TaskList tasks={tasks} onToggle={onToggle} onDelete={vi.fn()} onSave={vi.fn()} />);

    expect(screen.getByText('Estudiar React')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Estudiar React' }));

    expect(onToggle).toHaveBeenCalledWith('1', true);
  });

  it('llama a onDelete con el id de la tarea', async () => {
    const onDelete = vi.fn();
    render(<TaskList tasks={tasks} onToggle={vi.fn()} onDelete={onDelete} onSave={vi.fn()} />);

    await userEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[1]);

    expect(onDelete).toHaveBeenCalledWith('2');
  });
});

describe('ProtectedRoute', () => {
  const mockedUseAuth = vi.mocked(useAuth);

  function renderAt(path: string) {
    return render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<p>Pantalla de login</p>} />
          <Route
            path="/tareas"
            element={
              <ProtectedRoute>
                <p>Contenido privado</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );
  }

  beforeEach(() => {
    mockedUseAuth.mockReset();
  });

  it('redirige al login si no hay usuario', () => {
    mockedUseAuth.mockReturnValue({ user: null, loading: false });
    renderAt('/tareas');

    expect(screen.getByText('Pantalla de login')).toBeInTheDocument();
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument();
  });

  it('no redirige mientras Firebase todavía está verificando la sesión', () => {
    mockedUseAuth.mockReturnValue({ user: null, loading: true });
    renderAt('/tareas');

    expect(screen.getByRole('status')).toHaveTextContent('Cargando');
    expect(screen.queryByText('Pantalla de login')).not.toBeInTheDocument();
  });

  it('muestra el contenido si hay usuario autenticado', () => {
    mockedUseAuth.mockReturnValue({ user: { uid: 'u1' } as never, loading: false });
    renderAt('/tareas');

    expect(screen.getByText('Contenido privado')).toBeInTheDocument();
  });
});
