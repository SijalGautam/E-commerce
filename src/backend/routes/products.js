const express = require("express");
const pool = require("../db");
const { authenticate, authorize } = require("../middleware/auth");
const jwt = require("jsonwebtoken");

const router = express.Router();

async function hasPaidPurchase(customerId, productId) {
  const result = await pool.query(
    `SELECT 1
     FROM order_items oi
     JOIN orders o ON o.order_id = oi.order_id
     JOIN payments pay ON pay.order_id = o.order_id
     WHERE o.customer_id = $1 AND oi.product_id = $2
       AND pay.payment_status = 'paid'
       AND o.status NOT IN ('cancelled', 'returned')
     LIMIT 1`,
    [customerId, productId]
  );
  return result.rowCount > 0;
}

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

// GET product/:id/specs
router.get("/:id/specs", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const result = await pool.query(
      `
      SELECT
        ps.spec_id,
        ps.spec_group,
        ps.spec_name,
        ps.spec_value
      FROM products p
      JOIN product_specs ps ON ps.product_id = p.product_id
      WHERE p.product_id = $1
      ORDER BY ps.display_order, ps.spec_id
      `,
      [id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch specs" });
  }
});

// GET /product/:id/reviews?sort=highest&min_rating=0&page=1
router.get("/:id/reviews", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const LIMIT = 5;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const minRating = Math.min(5, Math.max(0, parseInt(req.query.min_rating, 10) || 0));

    // whitelist: never put raw query input into ORDER BY
    const sorts = {
      highest: "r.rating DESC",
      lowest: "r.rating ASC",
      liked: "likes DESC",
      newest: "r.created_at DESC",
    };
    const orderBy = sorts[req.query.sort] || sorts.highest;
    let customerId = null;
    const token = (req.headers.authorization || "").split(" ")[1];
    if (token) {
      try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        if (payload.role === "customer") customerId = payload.id;
      } catch { /* reviews remain public when the session is missing or expired */ }
    }
    const canInteract = customerId ? await hasPaidPurchase(customerId, id) : false;

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM reviews
       WHERE product_id = $1 AND rating >= $2`,
      [id, minRating]
    );
    const total = countResult.rows[0].total;

    const result = await pool.query(
      `
      SELECT
        r.review_id,
        r.rating,
        r.review_text,
        r.created_at,
        c.name       AS customer_name,
        rr.reply_text,
        s.store_name AS reply_by,
        COUNT(DISTINCT rl.customer_id)::int AS likes,
        COUNT(DISTINCT rd.customer_id)::int AS dislikes,
        COALESCE(BOOL_OR(rl.customer_id = $5), FALSE) AS liked_by_me,
        COALESCE(BOOL_OR(rd.customer_id = $5), FALSE) AS disliked_by_me
      FROM reviews r
      JOIN customers c             ON c.customer_id = r.customer_id
      LEFT JOIN review_replies rr  ON rr.review_id  = r.review_id
      LEFT JOIN sellers s          ON s.seller_id   = rr.seller_id
      LEFT JOIN review_likes rl    ON rl.review_id  = r.review_id
      LEFT JOIN review_dislikes rd ON rd.review_id  = r.review_id
      WHERE r.product_id = $1 AND r.rating >= $2
      GROUP BY r.review_id, c.customer_id, rr.reply_id, s.seller_id
      ORDER BY ${orderBy}, r.review_id DESC
      LIMIT $3 OFFSET $4
      `,
      [id, minRating, LIMIT, (page - 1) * LIMIT, customerId]
    );

    res.json({
      reviews: result.rows,
      canInteract,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / LIMIT)),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch reviews" });
  }
});

// Create a customer review, toggle its like, and let the product's seller reply.
router.post("/:id/reviews", authenticate, authorize("customer"), async (req, res) => {
  const productId = Number(req.params.id);
  const rating = Number(req.body.rating);
  const reviewText = (req.body.review_text || "").trim();
  if (!Number.isInteger(productId) || !Number.isInteger(rating) || rating < 1 || rating > 5 || !reviewText) {
    return res.status(400).json({ message: "A comment and a rating from 1 to 5 are required" });
  }
  try {
    if (!(await hasPaidPurchase(req.user.id, productId))) {
      return res.status(403).json({ message: "Only customers who have paid for this product can review it" });
    }
    const result = await pool.query(
      `INSERT INTO reviews (product_id, customer_id, rating, review_text)
       VALUES ($1, $2, $3, $4) RETURNING review_id`,
      [productId, req.user.id, rating, reviewText]
    );
    res.status(201).json({ review_id: result.rows[0].review_id });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "You have already reviewed this product" });
    if (error.code === "23503") return res.status(404).json({ message: "Product not found" });
    console.error(error);
    res.status(500).json({ message: "Failed to post review" });
  }
});

router.post("/reviews/:reviewId/like", authenticate, authorize("customer"), async (req, res) => {
  const reviewId = Number(req.params.reviewId);
  if (!Number.isInteger(reviewId)) return res.status(400).json({ message: "Invalid review id" });
  try {
    const found = await pool.query("SELECT product_id FROM reviews WHERE review_id = $1", [reviewId]);
    if (!found.rowCount) return res.status(404).json({ message: "Review not found" });
    if (!(await hasPaidPurchase(req.user.id, found.rows[0].product_id))) {
      return res.status(403).json({ message: "Only customers who have paid for this product can like or dislike reviews" });
    }
    const removed = await pool.query(
      "DELETE FROM review_likes WHERE review_id = $1 AND customer_id = $2 RETURNING review_id",
      [reviewId, req.user.id]
    );
    const liked = removed.rowCount === 0;
    if (liked) {
      await pool.query("DELETE FROM review_dislikes WHERE review_id = $1 AND customer_id = $2", [reviewId, req.user.id]);
      await pool.query("INSERT INTO review_likes (review_id, customer_id) VALUES ($1, $2)", [reviewId, req.user.id]);
    }
    const count = await pool.query("SELECT COUNT(*)::int AS likes FROM review_likes WHERE review_id = $1", [reviewId]);
    const dislikes = await pool.query("SELECT COUNT(*)::int AS dislikes FROM review_dislikes WHERE review_id = $1", [reviewId]);
    res.json({ liked, likes: count.rows[0].likes, dislikes: dislikes.rows[0].dislikes });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update like" });
  }
});

router.post("/reviews/:reviewId/dislike", authenticate, authorize("customer"), async (req, res) => {
  const reviewId = Number(req.params.reviewId);
  if (!Number.isInteger(reviewId)) return res.status(400).json({ message: "Invalid review id" });
  try {
    const found = await pool.query("SELECT product_id FROM reviews WHERE review_id = $1", [reviewId]);
    if (!found.rowCount) return res.status(404).json({ message: "Review not found" });
    if (!(await hasPaidPurchase(req.user.id, found.rows[0].product_id))) {
      return res.status(403).json({ message: "Only customers who have paid for this product can like or dislike reviews" });
    }
    const removed = await pool.query(
      "DELETE FROM review_dislikes WHERE review_id = $1 AND customer_id = $2 RETURNING review_id",
      [reviewId, req.user.id]
    );
    const disliked = removed.rowCount === 0;
    if (disliked) {
      await pool.query("DELETE FROM review_likes WHERE review_id = $1 AND customer_id = $2", [reviewId, req.user.id]);
      await pool.query("INSERT INTO review_dislikes (review_id, customer_id) VALUES ($1, $2)", [reviewId, req.user.id]);
    }
    const count = await pool.query("SELECT COUNT(*)::int AS dislikes FROM review_dislikes WHERE review_id = $1", [reviewId]);
    const likes = await pool.query("SELECT COUNT(*)::int AS likes FROM review_likes WHERE review_id = $1", [reviewId]);
    res.json({ disliked, dislikes: count.rows[0].dislikes, likes: likes.rows[0].likes });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update dislike" });
  }
});

router.post("/reviews/:reviewId/reply", authenticate, authorize("seller"), async (req, res) => {
  const reviewId = Number(req.params.reviewId);
  const replyText = (req.body.reply_text || "").trim();
  if (!Number.isInteger(reviewId) || !replyText) return res.status(400).json({ message: "A reply is required" });
  try {
    const result = await pool.query(
      `INSERT INTO review_replies (review_id, seller_id, reply_text)
       SELECT r.review_id, p.seller_id, $3
       FROM reviews r JOIN products p ON p.product_id = r.product_id
       WHERE r.review_id = $1 AND p.seller_id = $2
       ON CONFLICT (review_id) DO UPDATE SET reply_text = EXCLUDED.reply_text, updated_at = CURRENT_TIMESTAMP
       RETURNING reply_text`,
      [reviewId, req.user.id, replyText]
    );
    if (!result.rowCount) return res.status(404).json({ message: "Review not found for your store" });
    res.json({ reply_text: result.rows[0].reply_text });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to post reply" });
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
router.delete("/:id", authenticate, authorize("seller"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const result = await pool.query(
      `
      DELETE FROM products
      WHERE product_id = $1 AND seller_id = $2
      RETURNING *
      `,
      [id, req.user.id]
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

    if (error.code === "23503") {
      return res.status(409).json({
        message: "This product is linked to an order or cart and cannot be deleted.",
      });
    }

    res.status(500).json({
      message: "Failed to delete product",
    });
  }
});

module.exports = router;
