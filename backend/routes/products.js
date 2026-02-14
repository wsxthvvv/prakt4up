const express = require('express');
const { pool } = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { category, minPrice, maxPrice, sort, hasDuration } = req.query;
    let query = `
      SELECT p.product_id, p.product_name, p.description, p.duration_minutes, p.price, p.image_url,
             c.category_name, c.category_id
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      WHERE 1=1
    `;
    const params = [];
    let i = 1;
    if (category) {
      query += ` AND c.category_name = $${i}`;
      params.push(category);
      i++;
    }
    if (minPrice) {
      query += ` AND p.price >= $${i}`;
      params.push(parseFloat(minPrice));
      i++;
    }
    if (maxPrice) {
      query += ` AND p.price <= $${i}`;
      params.push(parseFloat(maxPrice));
      i++;
    }
    if (hasDuration === 'true') {
      query += ' AND p.duration_minutes IS NOT NULL';
    } else if (hasDuration === 'false') {
      query += ' AND p.duration_minutes IS NULL';
    }
    const sortVal = Array.isArray(sort) ? sort[0] : (sort || '').toLowerCase();
    let orderBy = 'p.product_name ASC';
    if (sortVal === 'price_asc') orderBy = 'p.price ASC, p.product_name ASC';
    else if (sortVal === 'price_desc') orderBy = 'p.price DESC, p.product_name ASC';
    query += ` ORDER BY ${orderBy}`;
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки каталога' });
  }
});

router.get('/categories', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT category_id, category_name FROM categories ORDER BY category_name'
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки категорий' });
  }
});

router.get('/:productId', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.product_id, p.product_name, p.description, p.duration_minutes, p.price, p.image_url,
              c.category_name, c.category_id
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.category_id
       WHERE p.product_id = $1`,
      [req.params.productId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Товар не найден' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки товара' });
  }
});

module.exports = router;
