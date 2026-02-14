import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

const PLACEHOLDER_IMG = 'https://placehold.co/600x400/2d3436/dfe6e9?text=Product';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { refresh: refreshCart } = useCart();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submitting, setSubmitting] = useState(false);
  const [cartQty, setCartQty] = useState(0);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    load();
  }, [id]);

  useEffect(() => {
    if (user && id) loadCartQty();
  }, [user, id]);

  async function loadCartQty() {
    try {
      const { items } = await api.cart.get();
      const item = items.find((i) => i.product_id === Number(id));
      setCartQty(item ? item.quantity : 0);
    } catch {
      setCartQty(0);
    }
  }

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [prod, revs] = await Promise.all([
        api.products.get(id),
        api.reviews.byProduct(id),
      ]);
      setProduct(prod);
      setReviews(revs);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function submitReview(e) {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    try {
      await api.reviews.create(Number(id), reviewForm.rating, reviewForm.comment);
      setReviewForm({ rating: 5, comment: '' });
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleAddOrLogin(delta) {
    if (!user) {
      navigate('/login');
      return;
    }
    changeQty(delta);
  }

  async function changeQty(delta) {
    if (!user) return;
    const current = cartQty;
    const newQty = Math.max(0, current + delta);
    setUpdating(true);
    try {
      if (newQty === 0) {
        await api.cart.remove(Number(id));
      } else if (current === 0) {
        await api.cart.add(Number(id), newQty);
      } else {
        await api.cart.update(Number(id), newQty);
      }
      await loadCartQty();
      refreshCart();
    } catch (e) {
      setError(e.message);
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <Loading />;
  if (error && !product) return <ErrorMessage message={error} />;
  if (!product) return null;

  return (
    <div className="product-detail">
      <div className="product-detail-main">
        <div className="product-detail-image-wrap">
          <img
            src={product.image_url || PLACEHOLDER_IMG}
            alt={product.product_name}
            className="product-detail-image"
            onError={(e) => (e.target.src = PLACEHOLDER_IMG)}
          />
        </div>
        <div className="product-detail-info">
          {product.category_name && <span className="product-category">{product.category_name}</span>}
          <h1>{product.product_name}</h1>
          <p className="product-detail-desc">{product.description}</p>
          {product.duration_minutes && (
            <p className="product-duration">Длительность: {product.duration_minutes} мин</p>
          )}
          <p className="product-detail-price">{Number(product.price).toLocaleString('ru')} ₽</p>
          <div className="product-detail-actions">
            <button
              onClick={() => handleAddOrLogin(1)}
              className="product-add-btn"
              disabled={updating}
            >
              Добавить в корзину
            </button>
            <div className="product-qty">
              <button
                className="qty-btn"
                onClick={() => handleAddOrLogin(-1)}
                disabled={updating || cartQty === 0}
                title="Уменьшить"
              >
                −
              </button>
              <span className="qty-value">{cartQty}</span>
              <button
                className="qty-btn"
                onClick={() => handleAddOrLogin(1)}
                disabled={updating}
                title="Добавить"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="product-detail-reviews">
        <h2>Отзывы</h2>
        {user ? (
          <form onSubmit={submitReview} className="review-form">
            <label>Оценка:</label>
            <select
              value={reviewForm.rating}
              onChange={(e) => setReviewForm((f) => ({ ...f, rating: +e.target.value }))}
              className="filter-select"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n} ★</option>
              ))}
            </select>
            <textarea
              placeholder="Комментарий"
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
              className="review-textarea"
            />
            <button type="submit" disabled={submitting} className="navbar-btn">Оставить отзыв</button>
          </form>
        ) : (
          <p><Link to="/login">Войдите</Link>, чтобы оставить отзыв</p>
        )}

        {reviews.length === 0 ? (
          <p>Пока нет отзывов</p>
        ) : (
          <div className="review-list">
            {reviews.map((r) => (
              <div key={r.review_id} className="review-card">
                <strong>{r.full_name}</strong> — {'★'.repeat(r.rating)}
                <p>{r.comment}</p>
                <small>{new Date(r.created_at).toLocaleDateString('ru')}</small>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
