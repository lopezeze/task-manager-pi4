const DEFAULT_MESSAGE = 'Ocurrió un error inesperado. Intentá de nuevo.';

/** Traduce los códigos internos de Firebase Auth a mensajes comprensibles para el usuario. */
const AUTH_MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'El email no es válido.',
  'auth/missing-password': 'Ingresá tu contraseña.',
  'auth/invalid-credential': 'Email o contraseña incorrectos.',
  'auth/user-not-found': 'No existe una cuenta con ese email.',
  'auth/wrong-password': 'La contraseña es incorrecta.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
  'auth/weak-password': 'La contraseña es muy débil. Usá al menos 6 caracteres.',
  'auth/too-many-requests': 'Hiciste demasiados intentos. Esperá un momento y probá de nuevo.',
  'auth/network-request-failed': 'Sin conexión. Revisá tu internet e intentá de nuevo.',
  'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de terminar.',
  'auth/account-exists-with-different-credential': 'Ese email ya está registrado con otro método de acceso.',
};

export function mapAuthError(code: unknown): string {
  if (typeof code !== 'string') return DEFAULT_MESSAGE;
  return AUTH_MESSAGES[code] ?? DEFAULT_MESSAGE;
}
