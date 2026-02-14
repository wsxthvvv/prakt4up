const jwt = require('jsonwebtoken');
const { pool } = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'soundwave-secret-key';

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Требуется авторизация' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    const result = await pool.query(
      `SELECT u.user_id, u.full_name, u.email, u.phone, u.default_address, u.role_name
       FROM users u WHERE u.user_id = $1`,
      [decoded.userId]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Пользователь не найден' });
    }
    req.user = result.rows[0];
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Сессия истекла' });
    }
    return res.status(401).json({ error: 'Неверный токен' });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role_name !== 'admin') {
    return res.status(403).json({ error: 'Доступ запрещён' });
  }
  next();
};

module.exports = { authenticate, requireAdmin, JWT_SECRET };
