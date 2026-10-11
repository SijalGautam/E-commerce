-- Active: 1768564054355@@localhost@5432@store_db
CREATE TABLE customers (
    customer_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sellers (
    seller_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone VARCHAR(20),
    store_name VARCHAR(150) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    category_id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

CREATE TABLE products (
    product_id SERIAL PRIMARY KEY,
    seller_id INTEGER NOT NULL REFERENCES sellers(seller_id),
    category_id INTEGER NOT NULL REFERENCES categories(category_id),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    discount_percent NUMERIC(5, 2) DEFAULT 0 CHECK (
        discount_percent >= 0 AND discount_percent <= 100
    ),
    stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE product_images (
    image_id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    display_order INTEGER DEFAULT 1
);

CREATE TABLE carts (
    cart_id SERIAL PRIMARY KEY,
    customer_id INTEGER UNIQUE NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cart_items (
    cart_item_id SERIAL PRIMARY KEY,
    cart_id INTEGER NOT NULL REFERENCES carts(cart_id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(product_id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (cart_id, product_id)
);

CREATE TABLE addresses (
    address_id SERIAL PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    province VARCHAR(100),
    city VARCHAR(100),
    street TEXT NOT NULL,
    postal_code VARCHAR(20),
    is_default BOOLEAN DEFAULT FALSE
);

CREATE TABLE orders (
    order_id SERIAL PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',

    shipping_name VARCHAR(100) NOT NULL,
    shipping_phone VARCHAR(20) NOT NULL,
    shipping_province VARCHAR(100),
    shipping_city VARCHAR(100),
    shipping_address TEXT NOT NULL,

    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
    discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    shipping_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0
);

CREATE TABLE order_items (
    order_item_id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(product_id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) NOT NULL,
    discount_percent NUMERIC(5, 2) DEFAULT 0,
    subtotal NUMERIC(12, 2) NOT NULL
);

CREATE TABLE payments (
    payment_id SERIAL PRIMARY KEY,
    order_id INTEGER UNIQUE NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    payment_method VARCHAR(30) NOT NULL,
    payment_status VARCHAR(30) NOT NULL DEFAULT 'pending',
    transaction_id VARCHAR(255),
    amount NUMERIC(12, 2) NOT NULL,
    paid_at TIMESTAMP
);

CREATE TABLE reviews (
    review_id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (product_id, customer_id)
);

CREATE TABLE review_likes (
    review_id INTEGER NOT NULL REFERENCES reviews(review_id) ON DELETE CASCADE,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,

    PRIMARY KEY (review_id, customer_id)
);

CREATE TABLE review_dislikes (
    review_id INTEGER NOT NULL REFERENCES reviews(review_id) ON DELETE CASCADE,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,

    PRIMARY KEY (review_id, customer_id)
);

CREATE TABLE review_replies (
    reply_id SERIAL PRIMARY KEY,
    review_id INTEGER UNIQUE NOT NULL REFERENCES reviews(review_id) ON DELETE CASCADE,
    seller_id INTEGER NOT NULL REFERENCES sellers(seller_id),
    reply_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);




-- Dummy data for the e-commerce schema
-- Run AFTER the CREATE TABLE statements, on empty tables, in this order.
-- IDs rely on SERIAL starting at 1, so the foreign keys line up.

-- ============ CUSTOMERS (5) ============
INSERT INTO customers (name, email, password_hash, phone) VALUES
('Aarav Sharma',  'aarav.sharma@example.com',  '$2b$10$abcdefghijklmnopqrstuuAbCdEfGhIjKlMnOpQrStUvWxYz01234', '9841000001'),
('Sita Gurung',   'sita.gurung@example.com',   '$2b$10$abcdefghijklmnopqrstuuAbCdEfGhIjKlMnOpQrStUvWxYz01235', '9841000002'),
('Rohan Thapa',   'rohan.thapa@example.com',   '$2b$10$abcdefghijklmnopqrstuuAbCdEfGhIjKlMnOpQrStUvWxYz01236', '9841000003'),
('Priya Adhikari','priya.adhikari@example.com','$2b$10$abcdefghijklmnopqrstuuAbCdEfGhIjKlMnOpQrStUvWxYz01237', '9841000004'),
('Bikash Rai',    'bikash.rai@example.com',    '$2b$10$abcdefghijklmnopqrstuuAbCdEfGhIjKlMnOpQrStUvWxYz01238', '9841000005');

-- ============ SELLERS (3) ============
INSERT INTO sellers (name, email, password_hash, phone, store_name) VALUES
('Suresh Karki',  'suresh@techhub.com',  '$2b$10$abcdefghijklmnopqrstuuAbCdEfGhIjKlMnOpQrStUvWxYz11111', '9851000001', 'TechHub Nepal'),
('Anita Shrestha','anita@glowbeauty.com','$2b$10$abcdefghijklmnopqrstuuAbCdEfGhIjKlMnOpQrStUvWxYz11112', '9851000002', 'Glow Beauty'),
('Prakash Joshi', 'prakash@booknook.com','$2b$10$abcdefghijklmnopqrstuuAbCdEfGhIjKlMnOpQrStUvWxYz11113', '9851000003', 'Book Nook');

-- ============ CATEGORIES (5) ============
INSERT INTO categories (name, description) VALUES
('Electronics',        'Laptops, accessories and gadgets'),
('Beauty & Cosmetics', 'Makeup, skincare and beauty tools'),
('Books & Stationery', 'Catalogues, notebooks, pens and more'),
('Fashion',            'Clothing, shoes and accessories'),
('Home & Kitchen',     'Home essentials and kitchenware');

-- ============ PRODUCTS (12) ============
-- (seller_id, category_id, name, description, price, discount_percent, stock_quantity)
INSERT INTO products (seller_id, category_id, name, description, price, discount_percent, stock_quantity) VALUES
(1, 1, 'Dell Inspiron 15 Laptop',        '15.6" FHD, Intel Core i5, 16GB RAM, 512GB SSD',        85000.00, 10, 15),
(1, 1, 'HP Pavilion 14 Laptop',          '14" FHD, Intel Core i7, 16GB RAM, 1TB SSD',            95000.00,  5, 10),
(1, 1, 'Wireless Bluetooth Headphones',  'Over-ear, noise isolation, 30-hour battery life',       3500.00, 15, 50),
(1, 1, 'Mechanical Keyboard',            'RGB backlit, blue switches, full-size layout',          4500.00,  0, 30),
(2, 2, 'Matte Lipstick Set',             'Set of 6 long-lasting matte lipsticks',                 1200.00, 20, 100),
(2, 2, 'Vitamin C Face Serum',           'Brightening serum with 15% Vitamin C, 30ml',            1800.00, 10, 60),
(2, 2, 'Aloe Vera Moisturizer',          'Lightweight daily moisturizer for all skin types',       950.00,  0, 80),
(2, 2, 'Makeup Brush Kit',               '12-piece professional makeup brush set with case',      2200.00, 25, 40),
(3, 3, 'Product Catalogue 2026 (Printed)','Full-colour printed catalogue, 120 pages',              500.00,  0, 200),
(3, 3, 'Hardcover Notebook Pack',        'Pack of 3 A5 hardcover ruled notebooks',                 650.00, 10, 150),
(3, 3, 'Fountain Pen Set',               'Smooth-writing fountain pen with 5 ink cartridges',     1500.00,  5, 70),
(1, 1, 'Gaming Mouse',                   '7200 DPI optical sensor, 6 programmable buttons',       2200.00,  0, 45);

-- ============ PRODUCT IMAGES (24, random from the 3 urls) ============
INSERT INTO product_images (product_id, image_url, is_primary, display_order) VALUES
(1,  '/src/assets/Laptop.jpg',     TRUE,  1),
(1,  '/src/assets/Catalogue.png',  FALSE, 2),
(2,  '/src/assets/Laptop.jpg',     TRUE,  1),
(2,  '/src/assets/Cosmetics.webp', FALSE, 2),
(3,  '/src/assets/Catalogue.png',  TRUE,  1),
(3,  '/src/assets/Laptop.jpg',     FALSE, 2),
(4,  '/src/assets/Laptop.jpg',     TRUE,  1),
(4,  '/src/assets/Catalogue.png',  FALSE, 2),
(5,  '/src/assets/Cosmetics.webp', TRUE,  1),
(5,  '/src/assets/Catalogue.png',  FALSE, 2),
(6,  '/src/assets/Cosmetics.webp', TRUE,  1),
(6,  '/src/assets/Laptop.jpg',     FALSE, 2),
(7,  '/src/assets/Cosmetics.webp', TRUE,  1),
(7,  '/src/assets/Cosmetics.webp', FALSE, 2),
(8,  '/src/assets/Catalogue.png',  TRUE,  1),
(8,  '/src/assets/Cosmetics.webp', FALSE, 2),
(9,  '/src/assets/Catalogue.png',  TRUE,  1),
(9,  '/src/assets/Laptop.jpg',     FALSE, 2),
(10, '/src/assets/Catalogue.png',  TRUE,  1),
(10, '/src/assets/Cosmetics.webp', FALSE, 2),
(11, '/src/assets/Cosmetics.webp', TRUE,  1),
(11, '/src/assets/Catalogue.png',  FALSE, 2),
(12, '/src/assets/Laptop.jpg',     TRUE,  1),
(12, '/src/assets/Laptop.jpg',     FALSE, 2);

-- ============ CARTS (one per customer; unique customer_id) ============
INSERT INTO carts (customer_id) VALUES (1), (2), (3), (5);
-- cart_id 1 -> customer 1, 2 -> customer 2, 3 -> customer 3, 4 -> customer 5

-- ============ CART ITEMS ============
INSERT INTO cart_items (cart_id, product_id, quantity) VALUES
(1, 2,  1),
(1, 12, 1),
(2, 8,  1),
(2, 11, 2),
(3, 3,  1),
(4, 5,  3),
(4, 10, 2);

-- ============ ADDRESSES ============
INSERT INTO addresses (customer_id, full_name, phone, province, city, street, postal_code, is_default) VALUES
(1, 'Aarav Sharma',   '9841000001', 'Bagmati',  'Kathmandu', 'Baneshwor, House No. 24',   '44600', TRUE),
(1, 'Aarav Sharma',   '9841000001', 'Gandaki',  'Baglung',   'Hospital Road, Ward 3',     '33300', FALSE),
(2, 'Sita Gurung',    '9841000002', 'Gandaki',  'Pokhara',   'Lakeside, Street 5',        '33700', TRUE),
(3, 'Rohan Thapa',    '9841000003', 'Bagmati',  'Lalitpur',  'Jawalakhel, Block B',       '44700', TRUE),
(4, 'Priya Adhikari', '9841000004', 'Koshi',    'Biratnagar','Main Road, Ward 7',         '56613', TRUE),
(5, 'Bikash Rai',     '9841000005', 'Bagmati',  'Bhaktapur', 'Suryabinayak, Ward 2',      '44800', TRUE);

-- ============ ORDERS (5) ============
-- total_amount = subtotal - discount_amount + shipping_cost
INSERT INTO orders (customer_id, order_date, status, shipping_name, shipping_phone, shipping_province, shipping_city, shipping_address, subtotal, discount_amount, shipping_cost, total_amount) VALUES
(1, '2026-09-01 10:15:00', 'delivered', 'Aarav Sharma',   '9841000001', 'Bagmati', 'Kathmandu',  'Baneshwor, House No. 24', 92000.00, 9550.00, 200.00, 82650.00),
(2, '2026-09-05 14:30:00', 'delivered', 'Sita Gurung',    '9841000002', 'Gandaki', 'Pokhara',    'Lakeside, Street 5',       4200.00,  660.00, 100.00,  3640.00),
(3, '2026-09-20 09:00:00', 'shipped',   'Rohan Thapa',    '9841000003', 'Bagmati', 'Lalitpur',   'Jawalakhel, Block B',      2800.00,  130.00, 100.00,  2770.00),
(1, '2026-09-28 18:45:00', 'delivered', 'Aarav Sharma',   '9841000001', 'Gandaki', 'Baglung',    'Hospital Road, Ward 3',    4500.00,    0.00, 150.00,  4650.00),
(4, '2026-10-08 11:20:00', 'pending',   'Priya Adhikari', '9841000004', 'Koshi',   'Biratnagar', 'Main Road, Ward 7',        4100.00,  550.00, 100.00,  3650.00);

-- ============ ORDER ITEMS ============
-- unit_price = price at purchase, subtotal = quantity * unit_price * (1 - discount/100)
INSERT INTO order_items (order_id, product_id, quantity, unit_price, discount_percent, subtotal) VALUES
(1, 1, 1, 85000.00, 10, 76500.00),
(1, 3, 2,  3500.00, 15,  5950.00),
(2, 5, 2,  1200.00, 20,  1920.00),
(2, 6, 1,  1800.00, 10,  1620.00),
(3, 9, 3,   500.00,  0,  1500.00),
(3, 10, 2,  650.00, 10,  1170.00),
(4, 4, 1,  4500.00,  0,  4500.00),
(5, 8, 1,  2200.00, 25,  1650.00),
(5, 7, 2,   950.00,  0,  1900.00);

-- ============ PAYMENTS (one per order) ============
INSERT INTO payments (order_id, payment_method, payment_status, transaction_id, amount, paid_at) VALUES
(1, 'esewa',  'completed', 'ESW-20260901-0001', 82650.00, '2026-09-01 10:20:00'),
(2, 'khalti', 'completed', 'KHL-20260905-0002',  3640.00, '2026-09-05 14:35:00'),
(3, 'cod',    'pending',    NULL,                 2770.00, NULL),
(4, 'card',   'completed', 'CRD-20260928-0004',  4650.00, '2026-09-28 18:50:00'),
(5, 'cod',    'pending',    NULL,                 3650.00, NULL);

-- ============ REVIEWS (unique per product + customer) ============
INSERT INTO reviews (product_id, customer_id, rating, review_text) VALUES
(1, 1, 5, 'Excellent laptop! Fast, lightweight and the battery easily lasts a full day.'),
(3, 1, 4, 'Great sound quality for the price. Slightly tight on the ears after long use.'),
(5, 2, 4, 'Beautiful shades and they last all day. Packaging was nice too.'),
(6, 2, 5, 'My skin looks brighter after two weeks. Highly recommended!'),
(4, 1, 3, 'Keys feel good but the typing sound is quite loud.'),
(1, 2, 4, 'Very good performance. Delivery took a little longer than expected.');
-- review_id 1..6 in the order above

-- ============ REVIEW LIKES ============
INSERT INTO review_likes (review_id, customer_id) VALUES
(1, 2), (1, 3),
(2, 3),
(4, 1), (4, 3),
(3, 1);

-- ============ REVIEW DISLIKES ============
INSERT INTO review_dislikes (review_id, customer_id) VALUES
(5, 2),
(6, 3);

-- ============ REVIEW REPLIES (max one per review) ============
INSERT INTO review_replies (review_id, seller_id, reply_text) VALUES
(1, 1, 'Thank you for the kind words, Aarav! Enjoy your new laptop.'),
(2, 1, 'Thanks for the feedback! Cushion replacements are available if you need them.'),
(4, 2, 'So happy to hear that, Sita! Remember to use sunscreen daily with Vitamin C.'),
(5, 1, 'Sorry about the noise. Our linear-switch model is quieter if you want to try it.');