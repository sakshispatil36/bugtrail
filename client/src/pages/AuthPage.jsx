import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setFields({});
    setBusy(true);
    try {
      if (isLogin) await login({ email: form.email, password: form.password });
      else await register(form);
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  const demo = () => setForm({ ...form, email: 'demo@bugtrail.dev', password: 'Demo@1234' });

  return (
    <main className="auth">
      <section className="auth-intro">
        <h1>Know what is broken, who is fixing it, and what ships next.</h1>
        <p>
          BugTrail gives small engineering teams a board for bugs, features and tasks, with priorities,
          due dates and a live overdue count.
        </p>
        <div className="mini-board" aria-hidden="true">
          <div><b>To do</b><i className="p-high" /><i className="p-low" /></div>
          <div><b>In progress</b><i className="p-critical" /></div>
          <div><b>Done</b><i className="p-medium" /><i className="p-low" /></div>
        </div>
      </section>

      <form className="auth-card" onSubmit={submit} noValidate>
        <h2>{isLogin ? 'Log in' : 'Create your account'}</h2>
        {error && <div className="alert">{error}</div>}

        {!isLogin && (
          <label>Name
            <input value={form.name} onChange={set('name')} autoComplete="name" />
            {fields.name && <span className="field-error">{fields.name}</span>}
          </label>
        )}
        <label>Email
          <input type="email" value={form.email} onChange={set('email')} autoComplete="email" />
          {fields.email && <span className="field-error">{fields.email}</span>}
        </label>
        <label>Password
          <input type="password" value={form.password} onChange={set('password')}
            autoComplete={isLogin ? 'current-password' : 'new-password'} />
          {fields.password && <span className="field-error">{fields.password}</span>}
          {!isLogin && <span className="hint">At least 8 characters with a letter and a number</span>}
        </label>

        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Please wait...' : isLogin ? 'Log in' : 'Create account'}
        </button>
        {isLogin && <button type="button" className="btn btn-ghost" onClick={demo}>Fill in demo account</button>}

        <p className="switch">
          {isLogin ? <>New here? <Link to="/register">Create an account</Link></> :
            <>Already registered? <Link to="/login">Log in</Link></>}
        </p>
      </form>
    </main>
  );
}
