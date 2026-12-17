import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { login, loginWithGoogle, register } from '../services/authService';
import { mapAuthError } from '../utils/errors';
import { validateCredentials, type CredentialErrors } from '../utils/validation';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export function AuthPage({ mode }: AuthPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/tareas';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<CredentialErrors>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const isLogin = mode === 'login';

  if (user) {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const found = validateCredentials(email, password);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    setFormError('');
    try {
      if (isLogin) {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password);
      }
      navigate(from, { replace: true });
    } catch (err) {
      setFormError(mapAuthError((err as { code?: unknown }).code));
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setBusy(true);
    setFormError('');
    try {
      await loginWithGoogle();
      navigate(from, { replace: true });
    } catch (err) {
      setFormError(mapAuthError((err as { code?: unknown }).code));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <h1>{isLogin ? 'Iniciar sesión' : 'Crear cuenta'}</h1>

      <form onSubmit={handleSubmit} noValidate className="auth-form">
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
          />
        </label>
        {errors.email && <p role="alert" className="field-error">{errors.email}</p>}

        <label>
          Contraseña
          <input
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password)}
          />
        </label>
        {errors.password && <p role="alert" className="field-error">{errors.password}</p>}

        {formError && <p role="alert" className="field-error">{formError}</p>}

        <button type="submit" disabled={busy}>
          {busy ? 'Un momento…' : isLogin ? 'Entrar' : 'Registrarme'}
        </button>
      </form>

      <button type="button" className="secondary google" onClick={handleGoogle} disabled={busy}>
        Continuar con Google
      </button>

      <p className="switch">
        {isLogin ? (
          <>¿No tenés cuenta? <Link to="/registro">Registrate</Link></>
        ) : (
          <>¿Ya tenés cuenta? <Link to="/login">Iniciá sesión</Link></>
        )}
      </p>
    </main>
  );
}
