import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError('Заполните email и пароль');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.auth.login(form.email, form.password);
      login(res.user, res.token);
      navigate('/catalog');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <h1 className="page-title">Вход</h1>
      <form onSubmit={handleSubmit} className="auth-form" autoComplete="on">
        {error && <ErrorMessage message={error} />}
        <input
          type="email"
          name="email"
          placeholder="Email"
          required
          autoComplete="email"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className="auth-input"
        />
        <input
          type="password"
          name="password"
          placeholder="Пароль"
          required
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          className="auth-input"
        />
        <button type="submit" disabled={loading} className="navbar-btn" style={{ width: '100%' }}>
          {loading ? '...' : 'Войти'}
        </button>
      </form>
      <p>
        Нет аккаунта? <Link to="/register">Регистрация</Link>
      </p>
    </div>
  );
}
