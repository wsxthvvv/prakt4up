import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import PhoneInput from '../components/PhoneInput';
import { buildAddress, parseAddress, isValidPhone } from '../utils/validation';

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editForm, setEditForm] = useState({});
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '' });
  const [tab, setTab] = useState('orders');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    load();
  }, [user]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [prof, ords] = await Promise.all([
        api.user.profile(),
        api.orders.list(),
      ]);
      setProfile(prof);
      setOrders(ords);
      const addr = parseAddress(prof.default_address || '');
      setEditForm({
        full_name: prof.full_name,
        email: prof.email,
        phone: prof.phone || '',
        ...addr,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    if (editForm.phone && !isValidPhone(editForm.phone)) {
      setError('Телефон должен начинаться с +7 и содержать 10 цифр');
      return;
    }
    setError('');
    const { street, house, building, apartment, ...rest } = editForm;
    const default_address = buildAddress(street, house, building, apartment);
    try {
      await api.user.updateProfile({ ...rest, default_address });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (!passwordForm.current_password || !passwordForm.new_password) {
      setError('Заполните оба поля');
      return;
    }
    setError('');
    try {
      await api.user.changePassword(passwordForm.current_password, passwordForm.new_password);
      setPasswordForm({ current_password: '', new_password: '' });
    } catch (e) {
      setError(e.message);
    }
  }

  if (!user) return null;
  if (loading) return <Loading />;

  const statusLabel = { pending: 'Ожидает', processing: 'В обработке', delivered: 'Доставлен' };

  return (
    <div className="profile-page">
      <h1>Личный кабинет</h1>
      {error && <ErrorMessage message={error} />}
      <div className="profile-tabs">
        <button
          onClick={() => setTab('orders')}
          className={`profile-tab ${tab === 'orders' ? 'active' : ''}`}
        >
          Заказы
        </button>
        <button
          onClick={() => setTab('profile')}
          className={`profile-tab ${tab === 'profile' ? 'active' : ''}`}
        >
          Профиль
        </button>
        <button
          onClick={() => setTab('password')}
          className={`profile-tab ${tab === 'password' ? 'active' : ''}`}
        >
          Пароль
        </button>
      </div>

      {tab === 'orders' && (
        <div>
          {orders.length === 0 ? (
            <p className="profile-empty">Заказов пока нет</p>
          ) : (
            <div className="profile-orders">
              {orders.map((o) => (
                <div key={o.order_id} className="profile-order-card">
                  <div className="profile-order-header">
                    <strong>Заказ #{o.order_id}</strong>
                    <p>Дата: {new Date(o.created_at).toLocaleDateString('ru')}</p>
                    <p>Адрес: {o.delivery_address}</p>
                    <p>Доставка: {new Date(o.delivery_date).toLocaleDateString('ru')}</p>
                    <p>Статус: <span className={`profile-status ${o.status}`}>{statusLabel[o.status] || o.status}</span></p>
                  </div>
                  <ul className="profile-order-items">
                    {o.items?.map((i, idx) => (
                      <li key={idx}>{i.product_name} × {i.quantity} — {Number(i.price_at_order).toLocaleString('ru')} ₽</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="profile-form">
          <input
            placeholder="ФИО"
            value={editForm.full_name}
            onChange={(e) => setEditForm((f) => ({ ...f, full_name: e.target.value }))}
            className="filter-input"
          />
          <input
            type="email"
            placeholder="Email"
            value={editForm.email}
            onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
            className="filter-input"
          />
          <PhoneInput
            placeholder="Телефон (+7 ...)"
            value={editForm.phone}
            onChange={(v) => setEditForm((f) => ({ ...f, phone: v }))}
            className="filter-input"
          />
          <input
            placeholder="Улица"
            value={editForm.street}
            onChange={(e) => setEditForm((f) => ({ ...f, street: e.target.value }))}
            className="filter-input"
          />
          <input
            placeholder="Дом"
            value={editForm.house}
            onChange={(e) => setEditForm((f) => ({ ...f, house: e.target.value }))}
            className="filter-input"
          />
          <input
            placeholder="Корпус"
            value={editForm.building}
            onChange={(e) => setEditForm((f) => ({ ...f, building: e.target.value }))}
            className="filter-input"
          />
          <input
            placeholder="Квартира"
            value={editForm.apartment}
            onChange={(e) => setEditForm((f) => ({ ...f, apartment: e.target.value }))}
            className="filter-input"
          />
          <button type="submit" className="profile-form-btn">Сохранить</button>
        </form>
      )}

      {tab === 'password' && (
        <form onSubmit={changePassword} className="profile-form">
          <input
            type="password"
            placeholder="Текущий пароль"
            value={passwordForm.current_password}
            onChange={(e) => setPasswordForm((f) => ({ ...f, current_password: e.target.value }))}
            className="filter-input"
          />
          <input
            type="password"
            placeholder="Новый пароль"
            value={passwordForm.new_password}
            onChange={(e) => setPasswordForm((f) => ({ ...f, new_password: e.target.value }))}
            className="filter-input"
          />
          <button type="submit" className="profile-form-btn">Изменить пароль</button>
        </form>
      )}
    </div>
  );
}
