import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import PhoneInput from '../components/PhoneInput';
import { buildAddress, parseAddress, isValidPhone } from '../utils/validation';

export default function Admin() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!isAdmin) {
      navigate('/');
      return;
    }
    load();
  }, [user, isAdmin]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [prods, cats, ords, revs, usrs] = await Promise.all([
        api.admin.products.list().catch(() => []),
        api.admin.categories.list().catch(() => []),
        api.admin.orders.list().catch(() => []),
        api.admin.reviews.list().catch(() => []),
        api.admin.users.list().catch(() => []),
      ]);
      setProducts(prods);
      setCategories(cats);
      setOrders(ords);
      setReviews(revs);
      setUsers(usrs);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function createProduct(data) {
    try {
      await api.admin.products.create(data);
      setModal(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function updateProduct(id, data) {
    try {
      await api.admin.products.update(id, data);
      setModal(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function deleteProduct(id) {
    if (!confirm('Удалить?')) return;
    try {
      await api.admin.products.delete(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function createCategory(name) {
    try {
      await api.admin.categories.create({ category_name: name });
      setModal(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function updateOrderStatus(id, status) {
    try {
      await api.admin.orders.update(id, status);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function deleteOrder(id) {
    if (!confirm('Удалить заказ?')) return;
    try {
      await api.admin.orders.delete(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function deleteReview(id) {
    if (!confirm('Удалить отзыв?')) return;
    try {
      await api.admin.reviews.delete(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function updateCategory(id, name) {
    try {
      await api.admin.categories.update(id, { category_name: name });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function deleteCategory(id) {
    if (!confirm('Удалить категорию?')) return;
    try {
      await api.admin.categories.delete(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function createUser(data) {
    if (data.phone && !isValidPhone(data.phone)) {
      setError('Телефон должен начинаться с +7 и содержать 10 цифр');
      return;
    }
    try {
      await api.admin.users.create(data);
      setModal(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function updateUser(id, data) {
    if (data.phone && !isValidPhone(data.phone)) {
      setError('Телефон должен начинаться с +7 и содержать 10 цифр');
      return;
    }
    try {
      await api.admin.users.update(id, data);
      setModal(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function deleteUser(id) {
    if (!confirm('Удалить пользователя?')) return;
    try {
      await api.admin.users.delete(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!user || !isAdmin) return null;
  if (loading) return <Loading />;

  return (
    <div className="admin-page">
      <h1>Панель администратора</h1>
      {error && <ErrorMessage message={error} />}
      <div className="admin-tabs">
        {[
          ['products', 'Товары'],
          ['categories', 'Категории'],
          ['orders', 'Заказы'],
          ['reviews', 'Отзывы'],
          ['users', 'Пользователи'],
        ].map(([t, label]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`admin-tab ${tab === t ? 'active' : ''}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'products' && (
        <div>
          <button onClick={() => setModal({ type: 'create' })} className="admin-add-btn">+ Добавить товар</button>
          <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Название</th>
                <th>Цена</th>
                <th>Категория</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.product_id}>
                  <td>{p.product_name}</td>
                  <td>{Number(p.price).toLocaleString('ru')} ₽</td>
                  <td>{p.category_name}</td>
                  <td>
                    <button onClick={() => setModal({ type: 'edit', id: p.product_id, data: p })} className="admin-btn">Изменить</button>
                    <button onClick={() => deleteProduct(p.product_id)} className="admin-btn admin-btn-danger">Удалить</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {tab === 'categories' && (
        <div>
          <button onClick={() => {
            const name = prompt('Название категории');
            if (name) createCategory(name);
          }} className="admin-add-btn">+ Добавить категорию</button>
          <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Название</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.category_id}>
                  <td>{c.category_name}</td>
                  <td>
                    <button onClick={() => {
                      const name = prompt('Новое название', c.category_name);
                      if (name) updateCategory(c.category_id, name);
                    }} className="admin-btn">Изменить</button>
                    <button onClick={() => deleteCategory(c.category_id)} className="admin-btn admin-btn-danger">Удалить</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="admin-orders">
          {orders.map((o) => (
            <div key={o.order_id} className="admin-order-card">
              <p>Заказ #{o.order_id} • {o.full_name} • {o.delivery_address}</p>
              <p>Дата: {new Date(o.delivery_date).toLocaleDateString('ru')}</p>
              <select
                className="filter-select"
                value={o.status}
                onChange={(e) => updateOrderStatus(o.order_id, e.target.value)}
              >
                <option value="pending">Ожидает</option>
                <option value="processing">В обработке</option>
                <option value="delivered">Доставлен</option>
              </select>
              <button onClick={() => deleteOrder(o.order_id)} className="admin-btn admin-btn-danger">Удалить</button>
            </div>
          ))}
        </div>
      )}

      {tab === 'reviews' && (
        <div>
          <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Товар</th>
                <th>Пользователь</th>
                <th>Оценка</th>
                <th>Комментарий</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.review_id}>
                  <td>{r.product_name}</td>
                  <td>{r.full_name}</td>
                  <td>{r.rating} ★</td>
                  <td>{r.comment || '—'}</td>
                  <td>
                    <button onClick={() => deleteReview(r.review_id)} className="admin-btn admin-btn-danger">Удалить</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div>
          <button onClick={() => setModal({ type: 'createUser' })} className="admin-add-btn">+ Добавить пользователя</button>
          <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Имя</th>
                <th>Email</th>
                <th>Роль</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id}>
                  <td>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>{u.role_name}</td>
                  <td>
                    <button onClick={() => setModal({ type: 'editUser', id: u.user_id, data: u })} className="admin-btn">Изменить</button>
                    <button onClick={() => deleteUser(u.user_id)} className="admin-btn admin-btn-danger" disabled={u.user_id === user.user_id}>Удалить</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {modal?.type === 'create' && (
        <ProductModal
          categories={categories}
          onSave={(data) => createProduct(data)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'edit' && (
        <ProductModal
          categories={categories}
          initial={modal.data}
          onSave={(data) => updateProduct(modal.id, data)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'createUser' && (
        <UserModal onSave={createUser} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'editUser' && (
        <UserModal initial={modal.data} onSave={(data) => updateUser(modal.id, data)} onClose={() => setModal(null)} />
      )}
    </div>
  );
}

function UserModal({ initial, onSave, onClose }) {
  const addr = initial?.default_address ? parseAddress(initial.default_address) : { street: '', house: '', building: '', apartment: '' };
  const [form, setForm] = useState(
    initial
      ? { full_name: initial.full_name, email: initial.email, phone: initial.phone || '', ...addr }
      : { full_name: '', email: '', password: '', phone: '', street: '', house: '', building: '', apartment: '' }
  );

  function handleSave() {
    if (form.phone && !isValidPhone(form.phone)) {
      return; // validation shown via error from parent
    }
    const default_address = buildAddress(form.street, form.house, form.building, form.apartment);
    onSave({ ...form, default_address });
  }

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal">
        <h1>{initial ? 'Изменить пользователя' : 'Новый пользователь'}</h1>
        <input
          placeholder="ФИО"
          value={form.full_name}
          onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
          className="filter-input"
        />
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className="filter-input"
        />
        {!initial && (
          <input
            type="password"
            placeholder="Пароль"
            value={form.password || ''}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            className="filter-input"
          />
        )}
        <PhoneInput
          placeholder="Телефон (+7 ...)"
          value={form.phone}
          onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
          className="filter-input"
        />
        <input
          placeholder="Улица"
          value={form.street || ''}
          onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))}
          className="filter-input"
        />
        <input
          placeholder="Дом"
          value={form.house || ''}
          onChange={(e) => setForm((f) => ({ ...f, house: e.target.value }))}
          className="filter-input"
        />
        <input
          placeholder="Корпус"
          value={form.building || ''}
          onChange={(e) => setForm((f) => ({ ...f, building: e.target.value }))}
          className="filter-input"
        />
        <input
          placeholder="Квартира"
          value={form.apartment || ''}
          onChange={(e) => setForm((f) => ({ ...f, apartment: e.target.value }))}
          className="filter-input"
        />
        <div className="admin-modal-actions">
          <button onClick={handleSave} className="admin-btn admin-btn-primary">Сохранить</button>
          <button onClick={onClose} className="admin-btn">Отмена</button>
        </div>
      </div>
    </div>
  );
}

function ProductModal({ categories, initial, onSave, onClose }) {
  const [form, setForm] = useState(
    initial
      ? { product_name: initial.product_name, description: initial.description || '', price: initial.price, duration_minutes: initial.duration_minutes || '', image_url: initial.image_url || '', category_id: initial.category_id || '' }
      : { product_name: '', description: '', price: '', duration_minutes: '', image_url: '', category_id: '' }
  );

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal">
        <h1>{initial ? 'Изменить' : 'Новый товар'}</h1>
        <input
          placeholder="Название"
          value={form.product_name}
          onChange={(e) => setForm((f) => ({ ...f, product_name: e.target.value }))}
          className="filter-input"
        />
        <input
          placeholder="Описание"
          value={form.description || ''}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          className="filter-input"
        />
        <input
          placeholder="URL картинки"
          value={form.image_url || ''}
          onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
          className="filter-input"
        />
        <input
          type="number"
          placeholder="Цена"
          value={form.price || ''}
          onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
          className="filter-input"
        />
        <input
          type="number"
          placeholder="Длительность (мин)"
          value={form.duration_minutes || ''}
          onChange={(e) => setForm((f) => ({ ...f, duration_minutes: e.target.value ? +e.target.value : null }))}
          className="filter-input"
        />
        <select
          value={form.category_id || ''}
          onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value ? +e.target.value : null }))}
          className="filter-select"
        >
          <option value="">—</option>
          {categories.map((c) => (
            <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
          ))}
        </select>
        <div className="admin-modal-actions">
          <button onClick={() => onSave(form)} className="admin-btn admin-btn-primary">Сохранить</button>
          <button onClick={onClose} className="admin-btn">Отмена</button>
        </div>
      </div>
    </div>
  );
}
