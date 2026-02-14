import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleCartClick = (e) => {
    if (!user) {
      e.preventDefault();
      navigate('/login');
    }
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">
        SoundWave
      </Link>
      <div className="navbar-links">
        <Link to="/catalog" className="navbar-link">Каталог</Link>
        <Link
          to="/cart"
          className="navbar-link navbar-cart-link"
          onClick={handleCartClick}
        >
          Корзина
          {user && (count ?? 0) > 0 && <span className="cart-badge">{count}</span>}
        </Link>
        {user ? (
          <>
            <Link to="/profile" className="navbar-link">Личный кабинет</Link>
            {user.role_name === 'admin' && (
              <Link to="/admin" className="navbar-link">Админ</Link>
            )}
            <button onClick={handleLogout} className="navbar-btn">Выход</button>
          </>
        ) : (
          <>
            <Link to="/login" className="navbar-link">Вход</Link>
            <Link to="/register" className="navbar-link navbar-btn-outline">Регистрация</Link>
          </>
        )}
        <button
          onClick={toggle}
          className="theme-toggle"
          title={dark ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'}
        >
          {dark ? 'Светлая' : 'Тёмная'}
        </button>
      </div>
    </nav>
  );
}
