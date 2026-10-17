const express = require("express");
const pool = require("../db");

const router = express.Router();

// GET products
router.get("/", async (req, res) => {
  try {
    const {
      category,
      sort,
      search
    } = req.query;

    let query = `
      SELECT
        p.product_id,
        p.name,
        p.description,
        p.price,
        p.discount_percent,
        p.stock_quantity,
        p.created_at,
        s.seller_id,
        s.store_name,
        c.category_id,
        c.name AS category_name
      FROM products p
      JOIN sellers s
        ON p.seller_id = s.seller_id
      JOIN categories c
        ON p.category_id = c.category_id
    `;

    const values = [];
    const conditions = [];

    // Filter by category
    if (category) {
      values.push(category);

      conditions.push(`
        c.category_id = $${values.length}
      `);
    }

    // Search by product name
    if (search) {
      values.push(`%${search}%`);

      conditions.push(`
        p.name ILIKE $${values.length}
      `);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(" AND ")}`;
    }

    // Sorting
    if (sort === "price_low") {
      query += `
        ORDER BY p.price ASC
      `;
    } else if (sort === "price_high") {
      query += `
        ORDER BY p.price DESC
      `;
    } else if (sort === "newest") {
      query += `
        ORDER BY p.created_at DESC
      `;
    } else {
      query += `
        ORDER BY p.product_id DESC
      `;
    }

    const result = await pool.query(query, values);

    res.json(result.rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch products",
    });
  }
});

    // GET /product/related?category=1&exclude=3
router.get("/related", async (req, res) => {
  try {
    const categoryId = Number(req.query.category);
    const excludeId = Number(req.query.exclude) || 0;

    if (!Number.isInteger(categoryId)) {
      return res.status(400).json({ message: "Invalid category id" });
    }

    const result = await pool.query(
      `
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
      WHERE p.category_id = $1
        AND p.product_id <> $2
      GROUP BY p.product_id, pi.image_id
      ORDER BY total_sold DESC, p.product_id
      LIMIT 3
      `,
      [categoryId, excludeId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch related products" });
  }
});

// GET product/store?seller=1&exclude=3&page=1
router.get("/store", async (req, res) => {
  try {
    const sellerId = Number(req.query.seller);
    const excludeId = Number(req.query.exclude) || 0;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const LIMIT = 4;

    if (!Number.isInteger(sellerId)) {
      return res.status(400).json({ message: "Invalid seller id" });
    }

    const countResult = await pool.query(
      `
      SELECT COUNT(*)::int AS total
      FROM products
      WHERE seller_id = $1 AND product_id <> $2
      `,
      [sellerId, excludeId]
    );
    const total = countResult.rows[0].total;

    const result = await pool.query(
      `
      SELECT
        p.product_id,
        p.name,
        p.price,
        p.discount_percent,
        pi.image_url,
        COALESCE(SUM(oi.quantity), 0)::int AS total_sold
      FROM products p
      LEFT JOIN order_items oi ON oi.product_id = p.product_id
      LEFT JOIN product_images pi
        ON pi.product_id = p.product_id AND pi.is_primary = TRUE
      WHERE p.seller_id = $1
        AND p.product_id <> $2
      GROUP BY p.product_id, pi.image_id
      ORDER BY total_sold DESC, p.product_id
      LIMIT $3 OFFSET $4
      `,
      [sellerId, excludeId, LIMIT, (page - 1) * LIMIT]
    );

    res.json({
      products: result.rows,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / LIMIT)),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch store products" });
  }
});


// GET one product
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const productResult = await pool.query(
      `
      SELECT
        p.*, AVG(r.rating) AS rating, COUNT(r.review_id) AS review_count,
        s.seller_id,
        s.store_name,
        c.category_id,
        c.name AS category_name
      FROM products p
      JOIN sellers s
        ON p.seller_id = s.seller_id
      JOIN categories c
        ON p.category_id = c.category_id
      LEFT JOIN reviews r
        ON p.product_id = r.product_id
      WHERE p.product_id = $1
      GROUP BY p.product_id, s.seller_id, c.category_id
      `,
      [id]
    );

    if (productResult.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    const imagesResult = await pool.query(
      `
      SELECT *
      FROM product_images
      WHERE product_id = $1
      ORDER BY display_order ASC
      `,
      [id]
    );

    res.json({
      ...productResult.rows[0],
      images: imagesResult.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch product",
    });
  }
});

// CREATE product
router.post("/", async (req, res) => {
  try {
    const {
      seller_id,
      category_id,
      name,
      description,
      price,
      discount_percent,
      stock_quantity
    } = req.body;

    if (
      !seller_id ||
      !category_id ||
      !name ||
      price === undefined
    ) {
      return res.status(400).json({
        message: "seller_id, category_id, name and price are required",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO products (
        seller_id,
        category_id,
        name,
        description,
        price,
        discount_percent,
        stock_quantity
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
      `,
      [
        seller_id,
        category_id,
        name,
        description || null,
        price,
        discount_percent || 0,
        stock_quantity || 0
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to create product",
    });
  }
});

// UPDATE product
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const {
      category_id,
      name,
      description,
      price,
      discount_percent,
      stock_quantity
    } = req.body;

    const result = await pool.query(
      `
      UPDATE products
      SET
        category_id = $1,
        name = $2,
        description = $3,
        price = $4,
        discount_percent = $5,
        stock_quantity = $6,
        updated_at = CURRENT_TIMESTAMP
      WHERE product_id = $7
      RETURNING *
      `,
      [
        category_id,
        name,
        description,
        price,
        discount_percent,
        stock_quantity,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to update product",
    });
  }
});

// DELETE product
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      DELETE FROM products
      WHERE product_id = $1
      RETURNING *
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.json({
      message: "Product deleted",
      product: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to delete product",
    });
  }
});

module.exports = router;