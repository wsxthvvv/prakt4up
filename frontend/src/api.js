const API_URL = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new CustomEvent('auth:session-expired'));
      throw new Error('Сессия истекла. Войдите снова.');
    }
    throw new Error(data.error || `Ошибка ${res.status}`);
  }
  return data;
}

export const api = {
  auth: {
    login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  },
  products: {
    list: (params) => {
      const qs = Object.entries(params || {})
        .filter(([, v]) => v != null && v !== '')
        .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(String(v)))
        .join('&');
      return request(`/products${qs ? '?' + qs : ''}`);
    },
    categories: () => request('/products/categories'),
    get: (id) => request(`/products/${id}`),
  },
  cart: {
    get: () => request('/cart'),
    add: (product_id, quantity = 1) =>
      request('/cart', { method: 'POST', body: JSON.stringify({ product_id, quantity }) }),
    remove: (productId) => request(`/cart/${productId}`, { method: 'DELETE' }),
    clear: () => request('/clear-cart', { method: 'POST' }),
    update: (productId, quantity) =>
      request(`/cart/${productId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
  },
  orders: {
    create: (delivery_address, delivery_date) =>
      request('/orders', { method: 'POST', body: JSON.stringify({ delivery_address, delivery_date }) }),
    list: () => request('/orders'),
  },
  reviews: {
    byProduct: (productId) => request(`/reviews/product/${productId}`),
    create: (product_id, rating, comment) =>
      request('/reviews', { method: 'POST', body: JSON.stringify({ product_id, rating, comment }) }),
  },
  user: {
    profile: () => request('/user/profile'),
    updateProfile: (data) => request('/user/profile', { method: 'PATCH', body: JSON.stringify(data) }),
    changePassword: (current_password, new_password) =>
      request('/user/password', {
        method: 'PATCH',
        body: JSON.stringify({ current_password, new_password }),
      }),
  },
  admin: {
    categories: {
      list: () => request('/admin/categories'),
      create: (category_name) =>
        request('/admin/categories', { method: 'POST', body: JSON.stringify({ category_name }) }),
      update: (id, data) => request(`/admin/categories/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
      delete: (id) => request(`/admin/categories/${id}`, { method: 'DELETE' }),
    },
    products: {
      list: () => request('/admin/products'),
      create: (data) => request('/admin/products', { method: 'POST', body: JSON.stringify(data) }),
      update: (id, data) => request(`/admin/products/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
      delete: (id) => request(`/admin/products/${id}`, { method: 'DELETE' }),
    },
    orders: {
      list: () => request('/admin/orders'),
      update: (id, status) => request(`/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
      delete: (id) => request(`/admin/orders/${id}`, { method: 'DELETE' }),
    },
    reviews: {
      list: () => request('/admin/reviews'),
      delete: (id) => request(`/admin/reviews/${id}`, { method: 'DELETE' }),
    },
    users: {
      list: () => request('/admin/users'),
      create: (data) => request('/admin/users', { method: 'POST', body: JSON.stringify(data) }),
      update: (id, data) => request(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
      delete: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
    },
  },
};
