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

// GET one product
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const productResult = await pool.query(
      `
      SELECT
        p.*,
        s.seller_id,
        s.store_name,
        c.category_id,
        c.name AS category_name
      FROM products p
      JOIN sellers s
        ON p.seller_id = s.seller_id
      JOIN categories c
        ON p.category_id = c.category_id
      WHERE p.product_id = $1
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