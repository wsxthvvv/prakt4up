const express = require('express');
const { pool } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ci.cart_item_id, ci.quantity,
              p.product_id, p.product_name, p.description, p.duration_minutes, p.price, p.image_url,
              c.category_name
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.product_id
       LEFT JOIN categories c ON p.category_id = c.category_id
       WHERE ci.user_id = $1`,
      [req.user.user_id]
    );
    const items = result.rows;
    const total = items.reduce((sum, i) => sum + parseFloat(i.price) * i.quantity, 0);
    res.json({ items, total: total.toFixed(2) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки корзины' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { product_id, quantity = 1 } = req.body;
    if (!product_id) {
      return res.status(400).json({ error: 'Укажите товар' });
    }
    await pool.query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, product_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
      [req.user.user_id, product_id, Math.max(1, parseInt(quantity) || 1)]
    );
    res.status(201).json({ message: 'Добавлено в корзину' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка добавления в корзину' });
  }
});

router.delete('/:productId', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2 RETURNING cart_item_id',
      [req.user.user_id, req.params.productId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Товар не найден в корзине' });
    }
    res.json({ message: 'Удалено из корзины' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка удаления' });
  }
});

router.patch('/:productId', async (req, res) => {
  try {
    const { quantity } = req.body;
    if (quantity < 1) {
      return res.status(400).json({ error: 'Количество должно быть не менее 1' });
    }
    const result = await pool.query(
      'UPDATE cart_items SET quantity = $1 WHERE user_id = $2 AND product_id = $3 RETURNING cart_item_id',
      [quantity, req.user.user_id, req.params.productId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Товар не найден в корзине' });
    }
    res.json({ message: 'Обновлено' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка обновления' });
  }
});

module.exports = router;
