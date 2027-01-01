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

CREATE TABLE order_status_history (
    history_id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    previous_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actor_role VARCHAR(20) NOT NULL,
    actor_id INTEGER,
    actor_name VARCHAR(150) NOT NULL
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



SELECT
        p.product_id,
        p.name,
        p.price,
        p.discount_percent,
        pi.image_url,
        COALESCE(SUM(oi.quantity), 0)::int AS total_sold
      FROM products p
      JOIN categories c ON c.category_id = p.category_id
      LEFT JOIN order_items oi ON oi.product_id = p.product_id
      LEFT JOIN product_images pi
        ON pi.product_id = p.product_id AND pi.is_primary = TRUE
      WHERE p.category_id = 1
        AND p.product_id <> 3
      GROUP BY p.product_id, pi.image_id
      ORDER BY total_sold DESC, p.product_id
      LIMIT 3
      
      CREATE TABLE product_specs (
    spec_id       SERIAL PRIMARY KEY,
    product_id    INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    spec_group    VARCHAR(100) NOT NULL DEFAULT 'General',
    spec_name     VARCHAR(100) NOT NULL,
    spec_value    TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 1
);


-- 1: Dell Inspiron 15 Laptop
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(1, 'General',     'Brand',            'Dell',                       1),
(1, 'General',     'Model',            'Inspiron 15',                2),
(1, 'General',     'Color',            'Carbon Black',               3),
(1, 'General',     'Operating System', 'Windows 11 Home',            4),
(1, 'Performance', 'Processor',        'Intel Core i5 (13th Gen)',   5),
(1, 'Performance', 'RAM',              '16 GB DDR4',                 6),
(1, 'Performance', 'Storage',          '512 GB NVMe SSD',            7),
(1, 'Performance', 'Graphics',         'Intel Iris Xe',              8),
(1, 'Display',     'Screen Size',      '15.6 inch',                  9),
(1, 'Display',     'Resolution',       '1920 x 1080 (Full HD)',      10),
(1, 'Display',     'Refresh Rate',     '120 Hz',                     11),
(1, 'Connectivity','Ports',            '2x USB-A, 1x USB-C, HDMI, SD card reader', 12),
(1, 'Connectivity','Wireless',         'Wi-Fi 6, Bluetooth 5.2',     13),
(1, 'Physical',    'Battery',          '3-cell, 54 Wh',              14),
(1, 'Physical',    'Weight',           '1.65 kg',                    15),
(1, 'Physical',    'Warranty',         '1 year manufacturer warranty', 16);
 
-- 2: HP Pavilion 14 Laptop
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(2, 'General',     'Brand',            'HP',                         1),
(2, 'General',     'Model',            'Pavilion 14',                2),
(2, 'General',     'Color',            'Natural Silver',             3),
(2, 'General',     'Operating System', 'Windows 11 Home',            4),
(2, 'Performance', 'Processor',        'Intel Core i7 (13th Gen)',   5),
(2, 'Performance', 'RAM',              '16 GB DDR4',                 6),
(2, 'Performance', 'Storage',          '1 TB NVMe SSD',              7),
(2, 'Performance', 'Graphics',         'Intel Iris Xe',              8),
(2, 'Display',     'Screen Size',      '14 inch',                    9),
(2, 'Display',     'Resolution',       '1920 x 1080 (Full HD)',      10),
(2, 'Display',     'Panel Type',       'IPS, micro-edge',            11),
(2, 'Connectivity','Ports',            '2x USB-A, 1x USB-C, HDMI 2.1, headphone jack', 12),
(2, 'Connectivity','Wireless',         'Wi-Fi 6, Bluetooth 5.3',     13),
(2, 'Physical',    'Battery',          '3-cell, 43 Wh',              14),
(2, 'Physical',    'Weight',           '1.4 kg',                     15),
(2, 'Physical',    'Warranty',         '1 year manufacturer warranty', 16);
 
-- 3: Wireless Bluetooth Headphones
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(3, 'General',     'Brand',            'SoundWave',                  1),
(3, 'General',     'Type',             'Over-ear, wireless',         2),
(3, 'General',     'Color',            'Matte Black',                3),
(3, 'Audio',       'Driver Size',      '40 mm dynamic',              4),
(3, 'Audio',       'Frequency Response','20 Hz - 20 kHz',            5),
(3, 'Audio',       'Microphone',       'Built-in, with call controls', 6),
(3, 'Connectivity','Bluetooth Version','5.3',                        7),
(3, 'Connectivity','Wireless Range',   'Up to 10 m',                 8),
(3, 'Connectivity','Wired Option',     '3.5 mm audio cable included', 9),
(3, 'Battery',     'Playback Time',    'Up to 30 hours',             10),
(3, 'Battery',     'Charging',         'USB-C, about 2 hours (full)', 11),
(3, 'Physical',    'Weight',           '250 g',                      12),
(3, 'Physical',    'Warranty',         '6 months',                   13);
 
-- 4: Mechanical Keyboard
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(4, 'General',     'Brand',            'KeyForge',                   1),
(4, 'General',     'Layout',           'Full-size, 104 keys',        2),
(4, 'General',     'Color',            'Black',                      3),
(4, 'Switches',    'Switch Type',      'Mechanical, Blue (clicky)',  4),
(4, 'Switches',    'Switch Lifespan',  '50 million keystrokes',      5),
(4, 'Switches',    'Anti-Ghosting',    'N-key rollover',             6),
(4, 'Lighting',    'Backlight',        'RGB, per-key, multiple effects', 7),
(4, 'Connectivity','Interface',        'USB 2.0, wired',             8),
(4, 'Connectivity','Cable',            '1.8 m braided',              9),
(4, 'Connectivity','Compatibility',    'Windows, macOS, Linux',      10),
(4, 'Physical',    'Wrist Rest',       'Detachable, magnetic',       11),
(4, 'Physical',    'Weight',           '980 g',                      12),
(4, 'Physical',    'Warranty',         '1 year',                     13);
 
-- 5: Matte Lipstick Set
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(5, 'General',     'Brand',            'Glow Beauty',                1),
(5, 'General',     'Product Type',     'Lipstick set',               2),
(5, 'General',     'Finish',           'Matte',                      3),
(5, 'General',     'Pieces',           '6 shades',                   4),
(5, 'Details',     'Net Weight',       '3.5 g each',                 5),
(5, 'Details',     'Wear Time',        'Up to 12 hours',             6),
(5, 'Details',     'Key Ingredients',  'Vitamin E, jojoba oil',      7),
(5, 'Safety',      'Skin Type',        'All skin tones',             8),
(5, 'Safety',      'Cruelty Free',     'Yes',                        9),
(5, 'Safety',      'Paraben Free',     'Yes',                        10),
(5, 'Safety',      'Shelf Life',       '24 months',                  11),
(5, 'Safety',      'Country of Origin','South Korea',                12);
 
-- 6: Vitamin C Face Serum
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(6, 'General',     'Brand',            'Glow Beauty',                1),
(6, 'General',     'Product Type',     'Face serum',                 2),
(6, 'General',     'Volume',           '30 ml',                      3),
(6, 'General',     'Packaging',        'Amber glass dropper bottle', 4),
(6, 'Details',     'Key Ingredients',  '15% Vitamin C, hyaluronic acid, vitamin E, ferulic acid', 5),
(6, 'Details',     'Skin Type',        'All skin types',             6),
(6, 'Details',     'Concerns',         'Dullness, dark spots, uneven tone', 7),
(6, 'Details',     'Usage',            'Morning, 3-4 drops on clean skin', 8),
(6, 'Safety',      'Fragrance Free',   'Yes',                        9),
(6, 'Safety',      'Dermatologist Tested', 'Yes',                    10),
(6, 'Safety',      'Shelf Life',       '12 months after opening',    11),
(6, 'Safety',      'Country of Origin','South Korea',                12);
 
-- 7: Aloe Vera Moisturizer
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(7, 'General',     'Brand',            'Glow Beauty',                1),
(7, 'General',     'Product Type',     'Gel moisturizer',            2),
(7, 'General',     'Volume',           '100 ml',                     3),
(7, 'General',     'Packaging',        'Squeeze tube',               4),
(7, 'Details',     'Key Ingredients',  '98% aloe vera, vitamin E, glycerin', 5),
(7, 'Details',     'Skin Type',        'All skin types',             6),
(7, 'Details',     'Texture',          'Light gel-cream, non-greasy', 7),
(7, 'Details',     'Usage',            'Morning and night',          8),
(7, 'Safety',      'Paraben Free',     'Yes',                        9),
(7, 'Safety',      'Alcohol Free',     'Yes',                        10),
(7, 'Safety',      'Dermatologist Tested', 'Yes',                    11),
(7, 'Safety',      'Shelf Life',       '24 months',                  12);
 
-- 8: Makeup Brush Kit
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(8, 'General',     'Brand',            'Glow Beauty',                1),
(8, 'General',     'Product Type',     'Makeup brush set',           2),
(8, 'General',     'Pieces',           '12 brushes + case',          3),
(8, 'General',     'Color',            'Rose Gold / Black',          4),
(8, 'Materials',   'Bristles',         'Soft synthetic, cruelty-free', 5),
(8, 'Materials',   'Handle',           'Lightweight lacquered wood', 6),
(8, 'Materials',   'Ferrule',          'Aluminium',                  7),
(8, 'Details',     'Suitable For',     'Foundation, powder, blush, contour, eyes, lips', 8),
(8, 'Details',     'Case',             'Zippered PU carrying case',  9),
(8, 'Details',     'Care',             'Wash with mild soap, dry flat', 10),
(8, 'Details',     'Warranty',         '3 months',                   11);
 
-- 9: Product Catalogue 2026 (Printed)
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(9, 'General',     'Title',            'Product Catalogue 2026',     1),
(9, 'General',     'Publisher',        'Book Nook',                  2),
(9, 'General',     'Language',         'English',                    3),
(9, 'General',     'Edition',          '2026',                       4),
(9, 'Print',       'Pages',            '120',                        5),
(9, 'Print',       'Printing',         'Full colour',                6),
(9, 'Print',       'Paper',            '150 GSM glossy',             7),
(9, 'Print',       'Binding',          'Perfect bound, laminated cover', 8),
(9, 'Physical',    'Size',             'A4 (210 x 297 mm)',          9),
(9, 'Physical',    'Weight',           '450 g',                      10),
(9, 'Physical',    'Country of Origin','Nepal',                      11);
 
-- 10: Hardcover Notebook Pack
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(10, 'General',    'Brand',            'Book Nook',                  1),
(10, 'General',    'Pack Size',        '3 notebooks',                2),
(10, 'General',    'Color',            'Assorted (navy, maroon, forest green)', 3),
(10, 'General',    'Size',             'A5 (148 x 210 mm)',          4),
(10, 'Paper',      'Pages',            '160 per notebook (80 sheets)', 5),
(10, 'Paper',      'Paper Weight',     '100 GSM, acid-free',         6),
(10, 'Paper',      'Ruling',           'Single line',                7),
(10, 'Construction','Cover',           'Hardcover, matte finish',    8),
(10, 'Construction','Binding',         'Thread-sewn, lay-flat',      9),
(10, 'Construction','Extras',          'Elastic closure, ribbon marker, back pocket', 10),
(10, 'Construction','Weight',          '1.1 kg (full pack)',         11);
 
-- 11: Fountain Pen Set
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(11, 'General',    'Brand',            'Book Nook',                  1),
(11, 'General',    'Type',             'Fountain pen set',           2),
(11, 'General',    'Color',            'Midnight Blue with silver trim', 3),
(11, 'Pen',        'Nib Material',     'Stainless steel, iridium tip', 4),
(11, 'Pen',        'Nib Size',         'Medium',                     5),
(11, 'Pen',        'Body Material',    'Metal',                      6),
(11, 'Pen',        'Cap Type',         'Snap-on',                    7),
(11, 'Set Contents','Ink System',      'Cartridge and converter',    8),
(11, 'Set Contents','Included',        'Pen, 5 ink cartridges, converter, gift box', 9),
(11, 'Set Contents','Ink Color',       'Blue',                       10),
(11, 'Set Contents','Weight',          '45 g',                       11);
 
-- 12: Gaming Mouse
INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES
(12, 'General',    'Brand',            'ClickPro',                   1),
(12, 'General',    'Type',             'Wired optical gaming mouse', 2),
(12, 'General',    'Color',            'Black',                      3),
(12, 'Performance','Sensor',           'Optical',                    4),
(12, 'Performance','DPI',              '7200 (5 adjustable levels)', 5),
(12, 'Performance','Polling Rate',     '1000 Hz',                    6),
(12, 'Performance','Switch Lifespan',  '10 million clicks',          7),
(12, 'Controls',   'Buttons',          '6 programmable',             8),
(12, 'Controls',   'Lighting',         'RGB, customizable',          9),
(12, 'Connectivity','Interface',       'USB, 1.8 m braided cable',   10),
(12, 'Connectivity','Compatibility',   'Windows, macOS',             11),
(12, 'Physical',   'Weight',           '95 g',                       12),
(12, 'Physical',   'Warranty',         '1 year',                     13);

ALTER TABLE customers ADD COLUMN IF NOT EXISTS profile_image TEXT;
ALTER TABLE sellers   ADD COLUMN IF NOT EXISTS profile_image TEXT;
