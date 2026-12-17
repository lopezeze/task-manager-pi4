import { useState, type FormEvent } from 'react';
import { validateTaskInput, type TaskFormErrors } from '../utils/validation';
import type { TaskInput } from '../types/task';

interface TaskFormProps {
  initial?: TaskInput;
  submitLabel?: string;
  onSubmit: (input: TaskInput) => Promise<void> | void;
  onCancel?: () => void;
}

export function TaskForm({ initial, submitLabel = 'Agregar tarea', onSubmit, onCancel }: TaskFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [errors, setErrors] = useState<TaskFormErrors>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input = { title: title.trim(), description: description.trim() };
    const found = validateTaskInput(input);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setServerError('');
    try {
      await onSubmit(input);
      if (!initial) {
        setTitle('');
        setDescription('');
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'No se pudo guardar la tarea.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="task-form">
      <label>
        Título
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'title-error' : undefined}
        />
      </label>
      {errors.title && <p id="title-error" role="alert" className="field-error">{errors.title}</p>}

      <label>
        Descripción
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-invalid={Boolean(errors.description)}
        />
      </label>
      {errors.description && <p role="alert" className="field-error">{errors.description}</p>}

      {serverError && <p role="alert" className="field-error">{serverError}</p>}

      <div className="actions">
        <button type="submit" disabled={submitting}>
          {submitting ? 'Guardando…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
