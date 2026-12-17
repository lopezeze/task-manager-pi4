export interface TaskFormErrors {
  title?: string;
  description?: string;
}

export interface CredentialErrors {
  email?: string;
  password?: string;
}

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 1000;
export const PASSWORD_MIN = 6;

/** Valida los datos de una tarea antes de enviarlos a Firestore. */
export function validateTaskInput(input: { title: string; description: string }): TaskFormErrors {
  const errors: TaskFormErrors = {};
  const title = input.title.trim();

  if (title.length === 0) {
    errors.title = 'El título es obligatorio.';
  } else if (title.length > TITLE_MAX) {
    errors.title = `El título no puede superar los ${TITLE_MAX} caracteres.`;
  }

  if (input.description.length > DESCRIPTION_MAX) {
    errors.description = `La descripción no puede superar los ${DESCRIPTION_MAX} caracteres.`;
  }

  return errors;
}

/** Valida email y contraseña antes de llamar a Firebase Auth. */
export function validateCredentials(email: string, password: string): CredentialErrors {
  const errors: CredentialErrors = {};

  if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
    errors.email = 'Ingresá un email válido.';
  }

  if (password.length < PASSWORD_MIN) {
    errors.password = `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`;
  }

  return errors;
}
