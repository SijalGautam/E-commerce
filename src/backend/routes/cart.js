const express = require("express");
const pool = require("../db");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate, authorize("customer"));

router.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT ci.cart_item_id, ci.product_id, ci.quantity, p.name, p.price,
        p.discount_percent, p.stock_quantity, s.seller_id, s.store_name,
        pi.image_url
      FROM carts c
      JOIN cart_items ci ON ci.cart_id = c.cart_id
      JOIN products p ON p.product_id = ci.product_id
      JOIN sellers s ON s.seller_id = p.seller_id
      LEFT JOIN product_images pi ON pi.product_id = p.product_id AND pi.is_primary = TRUE
      WHERE c.customer_id = $1 ORDER BY s.store_name, ci.added_at DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch cart" });
  }
});

router.post("/items", async (req, res) => {
  const productId = Number(req.body.product_id);
  const quantity = Number(req.body.quantity || 1);
  if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ message: "Valid product and quantity are required" });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const cart = await client.query("SELECT cart_id FROM carts WHERE customer_id = $1 FOR UPDATE", [req.user.id]);
    if (!cart.rows.length) {
      return client.query("INSERT INTO carts (customer_id) VALUES ($1) RETURNING cart_id", [req.user.id])
        .then(async ({ rows }) => {
          const p = await client.query("SELECT stock_quantity FROM products WHERE product_id = $1", [productId]);
          if (!p.rows.length) throw Object.assign(new Error("Product not found"), { status: 404 });
          if (p.rows[0].stock_quantity < quantity) throw Object.assign(new Error("Not enough stock"), { status: 409 });
          await client.query("INSERT INTO cart_items (cart_id, product_id, quantity) VALUES ($1, $2, $3) ON CONFLICT (cart_id, product_id) DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity", [rows[0].cart_id, productId, quantity]);
          await client.query("COMMIT"); res.status(201).json({ message: "Added to cart" });
        });
    }
    const available = await client.query("SELECT stock_quantity FROM products WHERE product_id = $1", [productId]);
    if (!available.rows.length) throw Object.assign(new Error("Product not found"), { status: 404 });
    const existing = await client.query("SELECT quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2", [cart.rows[0].cart_id, productId]);
    if ((existing.rows[0]?.quantity || 0) + quantity > available.rows[0].stock_quantity) throw Object.assign(new Error("Not enough stock"), { status: 409 });
    await client.query("INSERT INTO cart_items (cart_id, product_id, quantity) VALUES ($1, $2, $3) ON CONFLICT (cart_id, product_id) DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity", [cart.rows[0].cart_id, productId, quantity]);
    await client.query("COMMIT");
    res.status(201).json({ message: "Added to cart" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    res.status(error.status || 500).json({ message: error.status ? error.message : "Failed to add to cart" });
  } finally { client.release(); }
});

router.patch("/items/:id", async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: "Quantity must be at least 1" });
  try {
    const result = await pool.query(`UPDATE cart_items ci SET quantity = $1 FROM carts c, products p WHERE ci.cart_id = c.cart_id AND ci.product_id = p.product_id AND c.customer_id = $2 AND ci.cart_item_id = $3 AND $1 <= p.stock_quantity RETURNING ci.cart_item_id`, [quantity, req.user.id, req.params.id]);
    if (!result.rowCount) return res.status(409).json({ message: "Cart item not found or quantity exceeds stock" });
    res.json({ message: "Cart updated" });
  } catch (error) { console.error(error); res.status(500).json({ message: "Failed to update cart" }); }
});

router.delete("/items/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM cart_items ci USING carts c WHERE ci.cart_id = c.cart_id AND c.customer_id = $1 AND ci.cart_item_id = $2", [req.user.id, req.params.id]);
    res.json({ message: "Item removed" });
  } catch (error) { console.error(error); res.status(500).json({ message: "Failed to remove item" }); }
});

module.exports = router;
