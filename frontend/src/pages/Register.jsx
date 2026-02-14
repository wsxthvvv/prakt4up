import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';
import PhoneInput from '../components/PhoneInput';
import { isValidPhone } from '../utils/validation';

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.full_name || !form.email || !form.password) {
      setError('Заполните обязательные поля: имя, email, пароль');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      setError('Некорректный email');
      return;
    }
    if (form.phone && !isValidPhone(form.phone)) {
      setError('Телефон должен начинаться с +7 и содержать 10 цифр');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.auth.register(form);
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
      <h1 className="page-title">Регистрация</h1>
      <form onSubmit={handleSubmit} className="auth-form">
        {error && <ErrorMessage message={error} />}
        <input
          placeholder="Полное имя"
          required
          value={form.full_name}
          onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
          className="auth-input"
        />
        <input
          type="email"
          placeholder="Email"
          required
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className="auth-input"
        />
        <input
          type="password"
          placeholder="Пароль"
          required
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          className="auth-input"
        />
        <PhoneInput
          placeholder="Телефон (+7 ...)"
          value={form.phone}
          onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
          className="auth-input"
        />
        <button type="submit" disabled={loading} className="navbar-btn" style={{ width: '100%' }}>
          {loading ? '...' : 'Зарегистрироваться'}
        </button>
      </form>
      <p>
        Уже есть аккаунт? <Link to="/login">Вход</Link>
      </p>
    </div>
  );
}
