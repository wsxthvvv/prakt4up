const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const { authenticate } = require('../middleware/auth');
const { isValidPhone } = require('../utils/validation');

const router = express.Router();
router.use(authenticate);

router.get('/profile', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT user_id, full_name, email, phone, default_address, role_name
       FROM users WHERE user_id = $1`,
      [req.user.user_id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    const { password_hash, ...profile } = result.rows[0];
    res.json(profile);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки профиля' });
  }
});

router.patch('/profile', async (req, res) => {
  try {
    const { full_name, email, phone, default_address } = req.body;
    const updates = [];
    const params = [];
    let i = 1;
    if (full_name !== undefined) {
      updates.push(`full_name = $${i++}`);
      params.push(full_name);
    }
    if (email !== undefined) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Некорректный email' });
      }
      const existing = await pool.query(
        'SELECT user_id FROM users WHERE email = $1 AND user_id != $2',
        [email, req.user.user_id]
      );
      if (existing.rows.length > 0) {
        return res.status(400).json({ error: 'Email уже занят' });
      }
      updates.push(`email = $${i++}`);
      params.push(email);
    }
    if (phone !== undefined) {
      if (phone && !isValidPhone(phone)) {
        return res.status(400).json({ error: 'Телефон должен начинаться с +7 и содержать 10 цифр' });
      }
      updates.push(`phone = $${i++}`);
      params.push(phone || null);
    }
    if (default_address !== undefined) {
      updates.push(`default_address = $${i++}`);
      params.push(default_address);
    }
    if (updates.length === 0) {
      return res.status(400).json({ error: 'Нет данных для обновления' });
    }
    params.push(req.user.user_id);
    await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE user_id = $${i}`,
      params
    );
    res.json({ message: 'Профиль обновлён' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка обновления' });
  }
});

router.patch('/password', async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Укажите текущий и новый пароль' });
    }
    const result = await pool.query(
      'SELECT password_hash FROM users WHERE user_id = $1',
      [req.user.user_id]
    );
    const valid = await bcrypt.compare(current_password, result.rows[0].password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Неверный текущий пароль' });
    }
    const hash = await bcrypt.hash(new_password, 10);
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE user_id = $2',
      [hash, req.user.user_id]
    );
    res.json({ message: 'Пароль изменён' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка смены пароля' });
  }
});

module.exports = router;
