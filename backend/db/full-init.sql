DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS cart_items CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

CREATE TABLE roles (
    role_name VARCHAR(50) PRIMARY KEY
);

INSERT INTO roles (role_name) VALUES ('user'), ('admin')
ON CONFLICT (role_name) DO NOTHING;

CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    default_address TEXT,
    role_name VARCHAR(50) REFERENCES roles(role_name) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    category_id SERIAL PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE products (
    product_id SERIAL PRIMARY KEY,
    product_name VARCHAR(255) NOT NULL,
    description TEXT,
    duration_minutes INTEGER,
    price DECIMAL(10, 2) NOT NULL,
    image_url VARCHAR(500),
    category_id INTEGER REFERENCES categories(category_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cart_items (
    cart_item_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    UNIQUE(user_id, product_id)
);

CREATE TABLE orders (
    order_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id),
    delivery_address TEXT NOT NULL,
    delivery_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
    order_item_id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(product_id),
    quantity INTEGER NOT NULL,
    price_at_order DECIMAL(10, 2) NOT NULL
);

CREATE TABLE reviews (
    review_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(product_id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_cart_user ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);

INSERT INTO categories (category_name) VALUES
    ('Музыкальные инструменты'),
    ('Аксессуары'),
    ('Уроки и услуги'),
    ('Ноты и учебники')
ON CONFLICT (category_name) DO NOTHING;

INSERT INTO products (product_name, description, duration_minutes, price, image_url, category_id)
SELECT 'Акустическая гитара Yamaha F310', 'Классическая гитара для начинающих', NULL, 8990.00, 'https://i.pinimg.com/1200x/89/fa/64/89fa641320e686b130a23c42e172bd2d.jpg', category_id FROM categories WHERE category_name = 'Музыкальные инструменты' LIMIT 1;

INSERT INTO products (product_name, description, duration_minutes, price, image_url, category_id)
SELECT 'Синтезатор Casio CTK-2550', '61 клавиша, 48 полифония', NULL, 12990.00, 'https://i.pinimg.com/736x/99/d9/a5/99d9a5d959e8b7ef2f91cc3c26c19bf0.jpg', category_id FROM categories WHERE category_name = 'Музыкальные инструменты' LIMIT 1;

INSERT INTO products (product_name, description, duration_minutes, price, image_url, category_id)
SELECT 'Укулеле Kala', 'Гавайская укулеле сопрано', NULL, 4500.00, 'https://i.pinimg.com/736x/5c/3d/9c/5c3d9c54138d2753f2b1d83f2ae4f259.jpg', category_id FROM categories WHERE category_name = 'Музыкальные инструменты' LIMIT 1;

INSERT INTO products (product_name, description, duration_minutes, price, image_url, category_id)
SELECT 'Набор медиаторов', 'Комплект из 12 медиаторов разной толщины', NULL, 350.00, 'https://i.pinimg.com/736x/ab/f3/e3/abf3e3ac34ef6a74dee341ffbc82dca9.jpg', category_id FROM categories WHERE category_name = 'Аксессуары' LIMIT 1;

INSERT INTO products (product_name, description, duration_minutes, price, image_url, category_id)
SELECT 'Чехол для гитары', 'Защитный чехол из нейлона', NULL, 1200.00, 'https://i.pinimg.com/736x/8c/1c/80/8c1c80ff4bfa51ad241b2328ec0e05be.jpg', category_id FROM categories WHERE category_name = 'Аксессуары' LIMIT 1;

INSERT INTO products (product_name, description, duration_minutes, price, image_url, category_id)
SELECT 'Урок игры на гитаре', 'Индивидуальный урок с преподавателем', 60, 1500.00, 'https://i.pinimg.com/736x/cb/70/47/cb70477fc1824ac11233a539122ecf3f.jpg', category_id FROM categories WHERE category_name = 'Уроки и услуги' LIMIT 1;

INSERT INTO products (product_name, description, duration_minutes, price, image_url, category_id)
SELECT 'Урок вокала', 'Постановка голоса, техника пения', 45, 1200.00, 'https://i.pinimg.com/1200x/88/91/0b/88910b5ef3084247b382ab7194843566.jpg', category_id FROM categories WHERE category_name = 'Уроки и услуги' LIMIT 1;

INSERT INTO products (product_name, description, duration_minutes, price, image_url, category_id)
SELECT 'Школа игры на гитаре', 'Учебное пособие для начинающих', NULL, 450.00, 'https://i.pinimg.com/736x/13/88/2c/13882c5aa11b8e3fce933a192217e663.jpg', category_id FROM categories WHERE category_name = 'Ноты и учебники' LIMIT 1;
