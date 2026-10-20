const express = require("express");
const pool = require("../db");

const router = express.Router();


// GET search?category=1&seller=2&search=lap&sort=popular&min_rating=4&page=1
router.get("/", async (req, res) => {
  try {
    const { category, seller, search } = req.query;
    const LIMIT = 12;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const minRating = Math.min(5, Math.max(0, parseInt(req.query.min_rating, 10) || 0));

    const values = [];
    const conditions = [];

    if (category) {
      const id = Number(category);
      if (!Number.isInteger(id)) return res.status(400).json({ message: "Invalid category" });
      values.push(id);
      conditions.push(`p.category_id = $${values.length}`);
    }

    if (seller) {
      const id = Number(seller);
      if (!Number.isInteger(id)) return res.status(400).json({ message: "Invalid seller" });
      values.push(id);
      conditions.push(`p.seller_id = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`p.name ILIKE $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    // whitelist: never put raw query input into ORDER BY
    const sorts = {
      price_low:  "t.final_price ASC",
      price_high: "t.final_price DESC",
      newest:     "t.created_at DESC",
      popular:    "t.total_sold DESC",
      rating:     "t.rating DESC NULLS LAST",
    };
    const orderBy = sorts[req.query.sort] || sorts.newest;

    values.push(minRating);
    const ratingParam = `$${values.length}`;
    values.push(LIMIT);
    const limitParam = `$${values.length}`;
    values.push((page - 1) * LIMIT);
    const offsetParam = `$${values.length}`;

    const result = await pool.query(
      `
      SELECT t.*, COUNT(*) OVER()::int AS total_count
      FROM (
        SELECT
          p.product_id,
          p.name,
          p.price,
          p.discount_percent,
          p.stock_quantity,
          p.created_at,
          p.price * (1 - p.discount_percent / 100) AS final_price,
          pi.image_url,
          COALESCE(
            (SELECT SUM(oi.quantity) FROM order_items oi
             WHERE oi.product_id = p.product_id), 0
          )::int AS total_sold,
          (SELECT ROUND(AVG(r.rating), 1) FROM reviews r
           WHERE r.product_id = p.product_id) AS rating,
          (SELECT COUNT(*)::int FROM reviews r
           WHERE r.product_id = p.product_id) AS review_count
        FROM products p
        LEFT JOIN product_images pi
          ON pi.product_id = p.product_id AND pi.is_primary = TRUE
        ${where}
      ) t
      WHERE COALESCE(t.rating, 0) >= ${ratingParam}
      ORDER BY ${orderBy}, t.product_id
      LIMIT ${limitParam} OFFSET ${offsetParam}
      `,
      values
    );

    const total = result.rows[0]?.total_count ?? 0;

    // what the page heading should say
    let context = { type: "all", name: null };
    if (category) {
      const r = await pool.query("SELECT name FROM categories WHERE category_id = $1", [Number(category)]);
      if (r.rows[0]) context = { type: "category", name: r.rows[0].name };
    } else if (seller) {
      const r = await pool.query("SELECT store_name FROM sellers WHERE seller_id = $1", [Number(seller)]);
      if (r.rows[0]) context = { type: "store", name: r.rows[0].store_name };
    } else if (search) {
      context = { type: "search", name: search };
    }

    res.json({
      products: result.rows,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / LIMIT)),
      context,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch products" });
  }
});

module.exports = router;