import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import { buildAddress, parseAddress, isValidAddress } from '../utils/validation';

const PLACEHOLDER_IMG = 'https://placehold.co/400x300/2d3436/dfe6e9?text=Product';

const emptyAddress = { street: '', house: '', building: '', apartment: '' };

export default function Cart() {
  const { user } = useAuth();
  const { refresh: refreshCart } = useCart();
  const navigate = useNavigate();
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkout, setCheckout] = useState(false);
  const [form, setForm] = useState({ ...emptyAddress, delivery_date: '' });
  const [submitting, setSubmitting] = useState(false);
  const [updating, setUpdating] = useState({});

  useEffect(() => {
    if (checkout && user) {
      api.user.profile().then((p) => {
        if (p.default_address) {
          const parsed = parseAddress(p.default_address);
          setForm((f) => ({ ...f, ...parsed }));
        }
      }).catch(() => {});
    }
  }, [checkout, user]);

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
      const res = await api.cart.get();
      setData(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function remove(product_id) {
    try {
      await api.cart.remove(product_id);
      load();
      refreshCart();
    } catch (e) {
      setError(e.message);
    }
  }

  async function clearCart() {
    if (!confirm('Очистить корзину?')) return;
    try {
      await api.cart.clear();
      load();
      refreshCart();
    } catch (e) {
      setError(e.message);
    }
  }

  async function updateQty(product_id, quantity) {
    if (quantity < 1) {
      await remove(product_id);
      return;
    }
    setUpdating((u) => ({ ...u, [product_id]: true }));
    try {
      await api.cart.update(product_id, quantity);
      load();
      refreshCart();
    } catch (e) {
      setError(e.message);
    } finally {
      setUpdating((u) => ({ ...u, [product_id]: false }));
    }
  }

  async function submitOrder(e) {
    e.preventDefault();
    if (!isValidAddress(form.street, form.house, form.building, form.apartment)) {
      setError('Заполните все поля адреса: улица, дом, корпус, квартира');
      return;
    }
    if (!form.delivery_date) {
      setError('Укажите дату доставки');
      return;
    }
    const d = new Date(form.delivery_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    d.setHours(0, 0, 0, 0);
    if (d < today) {
      setError('Дата доставки не может быть в прошлом');
      return;
    }
    const delivery_address = buildAddress(form.street, form.house, form.building, form.apartment);
    setSubmitting(true);
    setError('');
    try {
      await api.orders.create(delivery_address, form.delivery_date);
      setCheckout(false);
      setForm({ ...emptyAddress, delivery_date: '' });
      load();
      refreshCart();
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) return null;
  if (loading) return <Loading />;

  const minDate = new Date().toISOString().slice(0, 10);

  return (
    <div className="cart-page">
      <h1 className="page-title">Корзина</h1>
      {error && <ErrorMessage message={error} />}
      {data.items.length === 0 ? (
        <div className="cart-empty">
          <p style={{ fontSize: '1.2rem', marginBottom: 8 }}>Корзина пуста</p>
          <p>Добавьте товары из каталога, нажимая кнопки +</p>
        </div>
      ) : (
        <>
          <button onClick={clearCart} className="cart-clear">
            Очистить корзину
          </button>
          <div className="cart-list">
            {data.items.map((i) => (
              <div key={i.cart_item_id} className="cart-item">
                <img
                  src={i.image_url || PLACEHOLDER_IMG}
                  alt={i.product_name}
                  className="cart-item-image"
                  onError={(e) => (e.target.src = PLACEHOLDER_IMG)}
                />
                <div className="cart-item-info">
                  <strong>{i.product_name}</strong>
                  <p>{i.category_name} • {Number(i.price).toLocaleString('ru')} ₽</p>
                </div>
                <div className="cart-item-actions">
                  <button
                    className="qty-btn"
                    onClick={() => updateQty(i.product_id, i.quantity - 1)}
                    disabled={updating[i.product_id]}
                  >
                    −
                  </button>
                  <span className="qty-value">{i.quantity}</span>
                  <button
                    className="qty-btn"
                    onClick={() => updateQty(i.product_id, i.quantity + 1)}
                    disabled={updating[i.product_id]}
                  >
                    +
                  </button>
                </div>
                <button onClick={() => remove(i.product_id)} className="cart-item-delete">
                  Удалить
                </button>
              </div>
            ))}
          </div>
          <div className="cart-total-wrap">
            <p className="cart-total">Итого: {Number(data.total).toLocaleString('ru')} ₽</p>
          </div>

          {!checkout ? (
            <button onClick={() => setCheckout(true)} className="navbar-btn cart-order-btn">
              Оформить заказ
            </button>
          ) : (
            <form onSubmit={submitOrder} className="cart-form">
              <input
                required
                placeholder="Улица"
                value={form.street}
                onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))}
                className="filter-input cart-form-input"
              />
              <input
                required
                placeholder="Дом"
                value={form.house}
                onChange={(e) => setForm((f) => ({ ...f, house: e.target.value }))}
                className="filter-input cart-form-input"
              />
              <input
                required
                placeholder="Корпус"
                value={form.building}
                onChange={(e) => setForm((f) => ({ ...f, building: e.target.value }))}
                className="filter-input cart-form-input"
              />
              <input
                required
                placeholder="Квартира"
                value={form.apartment}
                onChange={(e) => setForm((f) => ({ ...f, apartment: e.target.value }))}
                className="filter-input cart-form-input"
              />
              <input
                required
                type="date"
                min={minDate}
                value={form.delivery_date}
                onChange={(e) => setForm((f) => ({ ...f, delivery_date: e.target.value }))}
                className="filter-input cart-form-input"
              />
              <div>
                <button type="submit" disabled={submitting} className="navbar-btn">Подтвердить</button>
                <button type="button" onClick={() => setCheckout(false)} className="cart-clear" style={{ marginLeft: 8 }}>
                  Отмена
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
