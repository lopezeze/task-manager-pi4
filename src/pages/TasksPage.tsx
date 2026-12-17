import { useState } from 'react';
import { TaskForm } from '../components/TaskForm';
import { TaskList } from '../components/TaskList';
import { useAuth } from '../hooks/useAuth';
import { useTasks } from '../hooks/useTasks';
import { sendSummaryEmail } from '../services/emailService';
import { logout } from '../services/authService';

export function TasksPage() {
  const { user } = useAuth();
  const { tasks, loading, error, create, update, toggle, remove } = useTasks();
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSendSummary() {
    setSending(true);
    setStatus('');
    try {
      await sendSummaryEmail(
        tasks.map((task) => ({ title: task.title, description: task.description, completed: task.completed })),
      );
      setStatus('Te enviamos el resumen por email.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'No se pudo enviar el resumen.');
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="tasks-page">
      <header className="tasks-header">
        <div>
          <h1>Mis tareas</h1>
          <p className="user-email">{user?.email}</p>
        </div>
        <div className="actions">
          <button type="button" onClick={handleSendSummary} disabled={sending || tasks.length === 0}>
            {sending ? 'Enviando…' : 'Enviar resumen por email'}
          </button>
          <button type="button" className="secondary" onClick={() => logout()}>
            Cerrar sesión
          </button>
        </div>
      </header>

      {status && <p role="status" className="status">{status}</p>}

      <section>
        <h2>Nueva tarea</h2>
        <TaskForm onSubmit={create} />
      </section>

      <section>
        <h2>Lista</h2>
        {error && <p role="alert" className="field-error">{error}</p>}
        {loading ? (
          <p role="status" className="loading">Cargando tareas…</p>
        ) : (
          <TaskList
            tasks={tasks}
            onToggle={toggle}
            onDelete={remove}
            onSave={update}
          />
        )}
      </section>
    </main>
  );
}
