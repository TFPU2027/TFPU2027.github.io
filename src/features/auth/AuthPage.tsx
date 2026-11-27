import { lazy, Suspense, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { Box, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { auth, configured, appName } from '../../config/firebase';
import { useAuth } from '../../app/AuthProvider';
import { call } from '../../services/api';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
import { Button } from '../../components/ui/button';
import { Loading, ErrorBoundary } from '../../components/Feedback';
const Scene = lazy(() => import('../studio3d/Scene'));
const schema = z.object({
  email: z.email('Unesite valjanu e-poštu.'),
  password: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  studentId: z.string(),
  program: z.string(),
});
type Values = z.infer<typeof schema>;
export default function AuthPage() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const registerMode = location.pathname === '/register',
    reset = location.pathname === '/reset';
  const [show, setShow] = useState(false);
  const action = useAction();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      studentId: '',
      program: '',
    },
  });
  if (loading) return <Loading />;
  if (user) return <Navigate to="/" replace />;
  const submit = form.handleSubmit(async (values) => {
    await action.run(
      async () => {
        if (reset) {
          await sendPasswordResetEmail(auth, values.email);
          return;
        }
        if (registerMode) {
          if (values.password.length < 12) {
            form.setError('password', { message: 'Koristite najmanje 12 znakova.' });
            throw new Error('validation');
          }
          const result = await createUserWithEmailAndPassword(auth, values.email, values.password);
          await call('createProfile', {
            firstName: values.firstName,
            lastName: values.lastName,
            studentId: values.studentId,
            program: values.program,
          });
          await sendEmailVerification(result.user);
        } else await signInWithEmailAndPassword(auth, values.email, values.password);
      },
      reset ? 'Ako račun postoji, poslana je poveznica za obnovu lozinke.' : '',
    );
  });
  return (
    <main className="auth-layout">
      <section className="auth-art">
        <div className="brand">
          <Box />
          <span>
            TFPU <span className="muted">/ UNIPU</span>
          </span>
        </div>
        <div className="auth-heading">
          <span className="eyebrow">Prostor za ideje koje dobivaju oblik.</span>
          <h1>
            Od prve skice
            <br />
            do stvarnog modela.
          </h1>
          <p>Učite. Istražujte. Prototipirajte.</p>
        </div>
        <div className="login-scene">
          <ErrorBoundary>
            <Suspense fallback={<div className="geometry-fallback">◇</div>}>
              <Scene decorative />
            </Suspense>
          </ErrorBoundary>
        </div>
        <footer>
          <span>Prototipno 3D modeliranje</span>
          <span className="mono">DS033 / DAKD309</span>
        </footer>
      </section>
      <section className="auth-form">
        <div className="auth-form-inner">
          <span className="eyebrow">{appName}</span>
          <h2>
            {reset
              ? 'Obnova lozinke'
              : registerMode
                ? 'Pridružite se kolegiju'
                : 'Dobro došli u svoj prostor.'}
          </h2>
          <p className="muted">
            {registerMode
              ? 'Za pristup je potrebna potvrda e-pošte i odobrenje administratora.'
              : reset
                ? 'Poslat ćemo vam poveznicu za novu lozinku.'
                : 'Prijavite se za nastavak učenja.'}
          </p>
          {!configured && (
            <p className="notice error">
              Firebase nije konfiguriran. Postavite varijable iz .env.example.
            </p>
          )}
          <form onSubmit={submit} className="stack">
            {registerMode && (
              <>
                <div className="form-grid">
                  <label>
                    Ime
                    <input required autoComplete="given-name" {...form.register('firstName')} />
                  </label>
                  <label>
                    Prezime
                    <input required autoComplete="family-name" {...form.register('lastName')} />
                  </label>
                </div>
                <label>
                  JMBAG (neobavezno)
                  <input {...form.register('studentId')} />
                </label>
                <label>
                  Studijski program
                  <input {...form.register('program')} />
                </label>
              </>
            )}
            <label>
              E-pošta
              <input
                type="email"
                autoComplete="email"
                placeholder="ime@primjer.hr"
                {...form.register('email')}
              />
            </label>
            {form.formState.errors.email && (
              <span role="alert" className="error-text">
                {form.formState.errors.email.message}
              </span>
            )}
            {!reset && (
              <label>
                Lozinka
                <div className="password-field">
                  <input
                    type={show ? 'text' : 'password'}
                    required
                    minLength={registerMode ? 12 : 1}
                    autoComplete={registerMode ? 'new-password' : 'current-password'}
                    {...form.register('password')}
                  />
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => setShow(!show)}
                    aria-label={show ? 'Sakrij lozinku' : 'Prikaži lozinku'}
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {form.formState.errors.password && (
                  <span className="error-text">{form.formState.errors.password.message}</span>
                )}
              </label>
            )}
            <ActionStatus {...action} />
            <Button disabled={action.busy || !configured} type="submit">
              {action.busy
                ? 'Molimo pričekajte…'
                : reset
                  ? 'Pošalji poveznicu'
                  : registerMode
                    ? 'Kreiraj račun'
                    : 'Prijavi se'}
              <ArrowRight size={18} />
            </Button>
          </form>
          <div className="auth-links">
            {!reset && <Link to="/reset">Zaboravljena lozinka?</Link>}
            <Link to={registerMode || reset ? '/login' : '/register'}>
              {registerMode || reset ? 'Povratak na prijavu' : 'Nemate račun? Registrirajte se'}
            </Link>
          </div>
          <p className="auth-note">
            Tehnički fakultet u Puli
            <br />
            Sveučilište Jurja Dobrile u Puli
          </p>
        </div>
      </section>
    </main>
  );
}
