const express = require('express');
const { pool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/product/:productId', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.review_id, r.rating, r.comment, r.created_at,
              u.full_name
       FROM reviews r
       JOIN users u ON r.user_id = u.user_id
       WHERE r.product_id = $1
       ORDER BY r.created_at DESC`,
      [req.params.productId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки отзывов' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { product_id, rating, comment } = req.body;
    if (!product_id || !rating) {
      return res.status(400).json({ error: 'Укажите товар и оценку' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Оценка от 1 до 5' });
    }
    await pool.query(
      `INSERT INTO reviews (user_id, product_id, rating, comment)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, product_id)
       DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment`,
      [req.user.user_id, product_id, rating, comment || null]
    );
    res.status(201).json({ message: 'Отзыв сохранён' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка сохранения отзыва' });
  }
});

module.exports = router;
