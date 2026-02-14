import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

const PLACEHOLDER_IMG = 'https://placehold.co/400x300/2d3436/dfe6e9?text=Product';

export default function Catalog() {
  const { user } = useAuth();
  const { refresh: refreshCart } = useCart();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const initialFilter = {
    category: '',
    minPrice: '',
    maxPrice: '',
    sort: '',
  };
  const [filter, setFilter] = useState(initialFilter);
  const [debouncedFilter, setDebouncedFilter] = useState(initialFilter);

  function resetFilters() {
    setFilter(initialFilter);
    setDebouncedFilter(initialFilter);
  }
  const [adding, setAdding] = useState({});
  const [cartQty, setCartQty] = useState({});

  const lastPriceRef = useRef({ minPrice: '', maxPrice: '' });
  useEffect(() => {
    const priceChanged = filter.minPrice !== lastPriceRef.current.minPrice || filter.maxPrice !== lastPriceRef.current.maxPrice;
    if (priceChanged) {
      const timer = setTimeout(() => {
        lastPriceRef.current = { minPrice: filter.minPrice, maxPrice: filter.maxPrice };
        setDebouncedFilter(filter);
      }, 400);
      return () => clearTimeout(timer);
    }
    lastPriceRef.current = { minPrice: filter.minPrice, maxPrice: filter.maxPrice };
    setDebouncedFilter(filter);
  }, [filter]);

  useEffect(() => {
    load(debouncedFilter);
  }, [debouncedFilter]);

  useEffect(() => {
    if (user) loadCartQty();
  }, [user]);

  async function load(currentFilter) {
    setLoading(true);
    setError('');
    try {
      const params = { ...currentFilter };
      Object.keys(params).forEach((k) => !params[k] && delete params[k]);
      const [prods, cats] = await Promise.all([
        api.products.list(params),
        api.products.categories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadCartQty() {
    try {
      const { items } = await api.cart.get();
      const qty = {};
      items.forEach((i) => (qty[i.product_id] = i.quantity));
      setCartQty(qty);
    } catch {}
  }

  function handleAddOrLogin(product_id, delta) {
    if (!user) {
      navigate('/login');
      return;
    }
    changeQty(product_id, delta);
  }

  async function changeQty(product_id, delta) {
    if (!user) return;
    const current = cartQty[product_id] || 0;
    const newQty = Math.max(0, current + delta);
    if (newQty === 0) {
      try {
        await api.cart.remove(product_id);
        loadCartQty();
        refreshCart();
      } catch (e) {
        setError(e.message);
      }
      return;
    }
    setAdding((a) => ({ ...a, [product_id]: true }));
    try {
      if (current === 0) {
        await api.cart.add(product_id, newQty);
      } else {
        await api.cart.update(product_id, newQty);
      }
      loadCartQty();
      refreshCart();
    } catch (e) {
      setError(e.message);
    } finally {
      setAdding((a) => ({ ...a, [product_id]: false }));
    }
  }

  return (
    <div className="catalog">
      <h1 className="page-title">Каталог услуг</h1>

      <div className="filters">
        <select
          value={filter.category}
          onChange={(e) => setFilter((f) => ({ ...f, category: e.target.value }))}
          className="filter-select"
        >
          <option value="">Все категории</option>
          {categories.map((c) => (
            <option key={c.category_id} value={c.category_name}>{c.category_name}</option>
          ))}
        </select>
        <input
          type="number"
          inputMode="numeric"
          placeholder="Мин. цена"
          min={0}
          max={99999999}
          value={filter.minPrice}
          onChange={(e) => setFilter((f) => ({ ...f, minPrice: e.target.value }))}
          className="filter-input filter-price"
        />
        <input
          type="number"
          inputMode="numeric"
          placeholder="Макс. цена"
          min={0}
          max={99999999}
          value={filter.maxPrice}
          onChange={(e) => setFilter((f) => ({ ...f, maxPrice: e.target.value }))}
          className="filter-input filter-price"
        />
        <select
          value={filter.sort}
          onChange={(e) => setFilter((f) => ({ ...f, sort: e.target.value }))}
          className="filter-select"
        >
          <option value="">По названию</option>
          <option value="price_asc">Цена ↑</option>
          <option value="price_desc">Цена ↓</option>
        </select>
        <button type="button" onClick={resetFilters} className="filter-reset-btn">
          Сбросить фильтры
        </button>
      </div>

      {error && <ErrorMessage message={error} />}
      {loading ? (
        <div className="product-grid-loading">
          <Loading />
        </div>
      ) : (
      <div className="product-grid">
        {products.map((p) => (
          <article key={p.product_id} className="product-card">
            <Link to={`/product/${p.product_id}`} className="product-card-link">
              <div className="product-image-wrap">
                <img
                  src={p.image_url || PLACEHOLDER_IMG}
                  alt={p.product_name}
                  className="product-image"
                  onError={(e) => (e.target.src = PLACEHOLDER_IMG)}
                />
                {p.category_name && <span className="product-category">{p.category_name}</span>}
              </div>
              <div className="product-info">
                <h3 className="product-name">{p.product_name}</h3>
                <p className="product-desc">{p.description}</p>
                <div className="product-duration-wrap">
                  {p.duration_minutes ? (
                    <span className="product-duration">{p.duration_minutes} мин</span>
                  ) : (
                    <span className="product-duration-placeholder" aria-hidden="true">&nbsp;</span>
                  )}
                </div>
                <p className="product-price">{Number(p.price).toLocaleString('ru')} ₽</p>
              </div>
            </Link>
            <div className="product-actions">
              <button
                className="product-add-btn"
                onClick={() => handleAddOrLogin(p.product_id, 1)}
                disabled={adding[p.product_id]}
              >
                Добавить в корзину
              </button>
              <div className="product-qty">
                <button
                  className="qty-btn"
                  onClick={() => handleAddOrLogin(p.product_id, -1)}
                  disabled={adding[p.product_id] || (cartQty[p.product_id] || 0) === 0}
                  title="Уменьшить"
                >
                  −
                </button>
                <span className="qty-value">{cartQty[p.product_id] || 0}</span>
                <button
                  className="qty-btn"
                  onClick={() => handleAddOrLogin(p.product_id, 1)}
                  disabled={adding[p.product_id]}
                  title="Добавить"
                >
                  +
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      )}
    </div>
  );
}
