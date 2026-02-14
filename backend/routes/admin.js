const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { isValidPhone } = require('../utils/validation');

const router = express.Router();
router.use(authenticate);
router.use(requireAdmin);

router.get('/categories', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY category_name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const { category_name } = req.body;
    if (!category_name) return res.status(400).json({ error: 'Название обязательно' });
    const result = await pool.query(
      'INSERT INTO categories (category_name) VALUES ($1) RETURNING *',
      [category_name]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/categories/:id', async (req, res) => {
  try {
    const { category_name } = req.body;
    const result = await pool.query(
      'UPDATE categories SET category_name = COALESCE($1, category_name) WHERE category_id = $2 RETURNING *',
      [category_name, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Не найдено' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/categories/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM categories WHERE category_id = $1 RETURNING category_id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Не найдено' });
    res.json({ message: 'Удалено' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/products', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*, c.category_name FROM products p
       LEFT JOIN categories c ON p.category_id = c.category_id
       ORDER BY p.product_name`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/products', async (req, res) => {
  try {
    const { product_name, description, duration_minutes, price, image_url, category_id } = req.body;
    if (!product_name || price === undefined) return res.status(400).json({ error: 'Название и цена обязательны' });
    const result = await pool.query(
      `INSERT INTO products (product_name, description, duration_minutes, price, image_url, category_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [product_name, description || null, duration_minutes || null, price, image_url || null, category_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/products/:id', async (req, res) => {
  try {
    const { product_name, description, duration_minutes, price, image_url, category_id } = req.body;
    const result = await pool.query(
      `UPDATE products SET
        product_name = COALESCE($1, product_name),
        description = COALESCE($2, description),
        duration_minutes = COALESCE($3, duration_minutes),
        price = COALESCE($4, price),
        image_url = COALESCE($5, image_url),
        category_id = COALESCE($6, category_id)
       WHERE product_id = $7 RETURNING *`,
      [product_name, description, duration_minutes, price, image_url, category_id, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Не найдено' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM products WHERE product_id = $1 RETURNING product_id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Не найдено' });
    res.json({ message: 'Удалено' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/orders', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT o.*, u.full_name, u.email
       FROM orders o
       JOIN users u ON o.user_id = u.user_id
       ORDER BY o.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/orders/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['pending', 'processing', 'delivered'];
    if (status && !allowed.includes(status)) {
      return res.status(400).json({ error: 'Недопустимый статус. Допустимые: pending, processing, delivered' });
    }
    const result = await pool.query(
      'UPDATE orders SET status = COALESCE($1, status) WHERE order_id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Не найдено' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/orders/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM orders WHERE order_id = $1 RETURNING order_id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Не найдено' });
    res.json({ message: 'Удалено' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/reviews', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.review_id, r.rating, r.comment, r.created_at,
              u.full_name, u.email, p.product_name
       FROM reviews r
       JOIN users u ON r.user_id = u.user_id
       JOIN products p ON r.product_id = p.product_id
       ORDER BY r.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/reviews/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM reviews WHERE review_id = $1 RETURNING review_id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Не найдено' });
    res.json({ message: 'Удалено' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/users', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT user_id, full_name, email, phone, default_address, role_name, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/users', async (req, res) => {
  try {
    const { full_name, email, password, phone, default_address } = req.body;
    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'Укажите имя, email и пароль' });
    }
    if (phone && !isValidPhone(phone)) {
      return res.status(400).json({ error: 'Телефон должен начинаться с +7 и содержать 10 цифр' });
    }
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, phone, default_address, role_name)
       VALUES ($1, $2, $3, $4, $5, 'user')
       RETURNING user_id, full_name, email, phone, default_address, role_name, created_at`,
      [full_name, email, hash, phone || null, default_address || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
    res.status(500).json({ error: err.message });
  }
});

router.patch('/users/:id', async (req, res) => {
  try {
    const { full_name, email, phone, default_address } = req.body;
    if (phone !== undefined && phone && !isValidPhone(phone)) {
      return res.status(400).json({ error: 'Телефон должен начинаться с +7 и содержать 10 цифр' });
    }
    const result = await pool.query(
      `UPDATE users SET
        full_name = COALESCE($1, full_name),
        email = COALESCE($2, email),
        phone = COALESCE($3, phone),
        default_address = COALESCE($4, default_address)
       WHERE user_id = $5
       RETURNING user_id, full_name, email, phone, default_address, role_name, created_at`,
      [full_name, email, phone, default_address, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Не найдено' });
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
    res.status(500).json({ error: err.message });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    if (Number(req.params.id) === req.user.user_id) {
      return res.status(400).json({ error: 'Нельзя удалить самого себя' });
    }
    const result = await pool.query('DELETE FROM users WHERE user_id = $1 RETURNING user_id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Не найдено' });
    res.json({ message: 'Удалено' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
