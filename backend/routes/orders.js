const express = require('express');
const { pool } = require('../db');
const { authenticate } = require('../middleware/auth');
const { isValidAddress } = require('../utils/validation');

const router = express.Router();

router.post('/', authenticate, async (req, res) => {
  try {
    const { delivery_address, delivery_date } = req.body;
    if (!delivery_address || !delivery_date) {
      return res.status(400).json({ error: 'Укажите адрес и дату доставки' });
    }
    if (!isValidAddress(delivery_address)) {
      return res.status(400).json({ error: 'Адрес должен содержать: улица, дом, корпус, квартира' });
    }
    const deliveryDate = new Date(delivery_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    deliveryDate.setHours(0, 0, 0, 0);
    if (deliveryDate < today) {
      return res.status(400).json({ error: 'Дата доставки не может быть в прошлом' });
    }
    const cartResult = await pool.query(
      `SELECT ci.product_id, ci.quantity, p.price
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.product_id
       WHERE ci.user_id = $1`,
      [req.user.user_id]
    );
    if (cartResult.rows.length === 0) {
      return res.status(400).json({ error: 'Корзина пуста' });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const orderResult = await client.query(
        `INSERT INTO orders (user_id, delivery_address, delivery_date, status)
         VALUES ($1, $2, $3, 'pending')
         RETURNING order_id`,
        [req.user.user_id, delivery_address, delivery_date]
      );
      const orderId = orderResult.rows[0].order_id;
      for (const item of cartResult.rows) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price_at_order)
           VALUES ($1, $2, $3, $4)`,
          [orderId, item.product_id, item.quantity, item.price]
        );
      }
      await client.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.user_id]);
      await client.query('COMMIT');
      res.status(201).json({ order_id: orderId, message: 'Заказ оформлен' });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка оформления заказа' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT o.order_id, o.delivery_address, o.delivery_date, o.status, o.created_at
       FROM orders o
       WHERE o.user_id = $1
       ORDER BY o.created_at DESC`,
      [req.user.user_id]
    );
    const orders = result.rows;
    for (const order of orders) {
      const itemsResult = await pool.query(
        `SELECT oi.quantity, oi.price_at_order, p.product_name, c.category_name
         FROM order_items oi
         JOIN products p ON oi.product_id = p.product_id
         LEFT JOIN categories c ON p.category_id = c.category_id
         WHERE oi.order_id = $1`,
        [order.order_id]
      );
      order.items = itemsResult.rows;
    }
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки заказов' });
  }
});

module.exports = router;
