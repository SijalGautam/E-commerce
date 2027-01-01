const express = require("express");
const pool = require("../db");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

const customerFilters = {
  all: null,
  to_ship: ["pending", "confirmed", "shipping"],
  to_receive: ["shipped"],
  to_pay: ["received"],
  paid: ["paid"],
  to_review: ["paid"],
  returns: ["cancelled", "returned"],
};
const sellerFilters = {
  all: null,
  to_respond: ["pending"],
  to_deliver: ["confirmed"],
  delivering: ["shipping"],
  delivered: ["shipped"],
  yet_to_pay: ["received"],
  paid: ["paid"],
  returns: ["cancelled", "returned"],
};

function nextOrderStatus(role, action, status) {
  if (action === "confirm" && role === "seller" && status === "pending") return "confirmed";
  if (action === "shipping" && role === "seller" && status === "confirmed") return "shipping";
  if (action === "delivered" && role === "seller" && ["confirmed", "shipping"].includes(status)) return "shipped";
  if (action === "received" && role === "customer" && status === "shipped") return "received";
  if (action === "payment_received" && role === "seller" && status === "received") return "paid";
  if (action === "cancel" && ["customer", "seller"].includes(role) && ["pending", "confirmed", "shipping"].includes(status)) return "cancelled";
  return null;
}

async function writeHistory(client, orderId, previous, next, actor) {
  await client.query(
    `INSERT INTO order_status_history (order_id, previous_status, new_status, actor_role, actor_id, actor_name)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [orderId, previous, next, actor.role, actor.id, actor.name]
  );
}

const orderSelect = `
  SELECT o.order_id, o.order_date, o.status, o.customer_id,
    o.shipping_name, o.shipping_phone, o.shipping_province, o.shipping_city, o.shipping_address,
    o.subtotal, o.discount_amount, o.shipping_cost, o.total_amount,
    c.name AS customer_name, pay.payment_method, pay.payment_status, pay.paid_at,
    COALESCE(jsonb_agg(DISTINCT jsonb_build_object(
      'order_item_id', oi.order_item_id, 'product_id', p.product_id, 'name', p.name,
      'quantity', oi.quantity, 'unit_price', oi.unit_price, 'discount_percent', oi.discount_percent,
      'subtotal', oi.subtotal, 'image_url', pi.image_url, 'seller_id', s.seller_id,
      'store_name', s.store_name, 'category_id', p.category_id, 'category_name', cat.name
    )) FILTER (WHERE oi.order_item_id IS NOT NULL), '[]'::jsonb) AS items,
    COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'previous_status', h.previous_status, 'new_status', h.new_status, 'changed_at', h.changed_at,
      'actor_role', h.actor_role, 'actor_name', h.actor_name
    ) ORDER BY h.changed_at, h.history_id) FROM order_status_history h WHERE h.order_id = o.order_id), '[]'::jsonb) AS history
  FROM orders o
  JOIN customers c ON c.customer_id = o.customer_id
  LEFT JOIN payments pay ON pay.order_id = o.order_id
  LEFT JOIN order_items oi ON oi.order_id = o.order_id
  LEFT JOIN products p ON p.product_id = oi.product_id
  LEFT JOIN sellers s ON s.seller_id = p.seller_id 
  LEFT JOIN categories cat ON cat.category_id = p.category_id
  LEFT JOIN product_images pi ON pi.product_id = p.product_id AND pi.is_primary = TRUE
`;

router.get("/categories", async (req, res) => {
  try {
    const query = req.user.role === "customer"
      ? `SELECT DISTINCT c.category_id, c.name FROM categories c JOIN products p ON p.category_id=c.category_id JOIN order_items oi ON oi.product_id=p.product_id JOIN orders o ON o.order_id=oi.order_id WHERE o.customer_id=$1 ORDER BY c.name`
      : `SELECT DISTINCT c.category_id, c.name FROM categories c JOIN products p ON p.category_id=c.category_id JOIN order_items oi ON oi.product_id=p.product_id WHERE p.seller_id=$1 ORDER BY c.name`;
    const { rows } = await pool.query(query, [req.user.id]);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load order categories" });
  }
});

router.get("/", async (req, res) => {
  try {
    const role = req.user.role;
    if (!["customer", "seller"].includes(role)) return res.status(403).json({ message: "Unsupported account role" });
    const filters = role === "customer" ? customerFilters : sellerFilters;
    const filter = req.query.status || "all";
    if (!(filter in filters)) return res.status(400).json({ message: "Invalid order filter" });
    const sort = req.query.sort === "oldest" ? "ASC" : "DESC";
    const args = [req.user.id];
    const clauses = [role === "customer"
      ? "o.customer_id = $1"
      : "EXISTS (SELECT 1 FROM order_items own_oi JOIN products own_p ON own_p.product_id = own_oi.product_id WHERE own_oi.order_id=o.order_id AND own_p.seller_id=$1)"];
    if (filters[filter]) {
      args.push(filters[filter]);
      clauses.push(`o.status = ANY($${args.length}::varchar[])`);
    }
    if (role === "customer" && filter === "to_review") {
      clauses.push("EXISTS (SELECT 1 FROM order_items roi WHERE roi.order_id=o.order_id AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.product_id=roi.product_id AND r.customer_id=o.customer_id))");
    }
    if (req.query.category) {
      const category = Number(req.query.category);
      if (!Number.isInteger(category)) return res.status(400).json({ message: "Invalid category" });
      args.push(category);
      clauses.push(`EXISTS (SELECT 1 FROM order_items coi JOIN products cp ON cp.product_id=coi.product_id WHERE coi.order_id=o.order_id AND cp.category_id=$${args.length})`);
    }
    const query = `${orderSelect} WHERE ${clauses.join(" AND ")} GROUP BY o.order_id, c.customer_id, pay.payment_id ORDER BY o.order_date ${sort}, o.order_id ${sort}`;
    const { rows } = await pool.query(query, args);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load orders" });
  }
});

router.post("/checkout", async (req, res) => {
  if (req.user.role !== "customer") return res.status(403).json({ message: "Customers only" });
  const itemIds = [...new Set((Array.isArray(req.body.item_ids) ? req.body.item_ids : []).map(Number))];
  const shipping = req.body.shipping || {};
  const fullName = String(shipping.full_name || "").trim();
  const phone = String(shipping.phone || "").trim();
  const address = String(shipping.address || "").trim();
  if (!itemIds.length || itemIds.some((id) => !Number.isInteger(id) || id < 1) || !fullName || !phone || !address) {
    return res.status(400).json({ message: "Select cart items and provide a name, phone, and shipping address" });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: items } = await client.query(
      `SELECT ci.cart_item_id, ci.quantity, p.product_id, p.name, p.price, p.discount_percent,
        p.stock_quantity, p.seller_id
       FROM carts c JOIN cart_items ci ON ci.cart_id=c.cart_id JOIN products p ON p.product_id=ci.product_id
       WHERE c.customer_id=$1 AND ci.cart_item_id=ANY($2::int[]) FOR UPDATE OF ci, p`,
      [req.user.id, itemIds]
    );
    if (items.length !== itemIds.length) throw Object.assign(new Error("One or more selected cart items are unavailable"), { status: 409 });
    for (const item of items) if (item.quantity > item.stock_quantity) throw Object.assign(new Error(`${item.name} no longer has enough stock`), { status: 409 });
    const customer = await client.query("SELECT name FROM customers WHERE customer_id=$1", [req.user.id]);
    if (!customer.rowCount) throw Object.assign(new Error("Customer account not found"), { status: 404 });

    const grouped = items.reduce((groups, item) => ((groups[item.seller_id] ||= []).push(item), groups), {});
    const orderIds = [];
    for (const sellerItems of Object.values(grouped)) {
      const subtotal = sellerItems.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
      const discount = sellerItems.reduce((sum, item) => sum + Number(item.price) * item.quantity * Number(item.discount_percent || 0) / 100, 0);
      const total = subtotal - discount;
      const order = await client.query(
        `INSERT INTO orders (customer_id, status, shipping_name, shipping_phone, shipping_province, shipping_city, shipping_address, subtotal, discount_amount, shipping_cost, total_amount)
         VALUES ($1, 'pending', $2, $3, $4, $5, $6, $7, $8, 0, $9) RETURNING order_id, order_date`,
        [req.user.id, fullName, phone, shipping.province || null, shipping.city || null, address, subtotal, discount, total]
      );
      const orderId = order.rows[0].order_id;
      for (const item of sellerItems) {
        const unitPrice = Number(item.price);
        await client.query(
          "INSERT INTO order_items (order_id, product_id, quantity, unit_price, discount_percent, subtotal) VALUES ($1,$2,$3,$4,$5,$6)",
          [orderId, item.product_id, item.quantity, unitPrice, item.discount_percent || 0, unitPrice * item.quantity * (1 - Number(item.discount_percent || 0) / 100)]
        );
        await client.query("UPDATE products SET stock_quantity=stock_quantity-$1 WHERE product_id=$2", [item.quantity, item.product_id]);
      }
      await client.query("INSERT INTO payments (order_id, payment_method, payment_status, amount) VALUES ($1, 'cod', 'pending', $2)", [orderId, total]);
      await writeHistory(client, orderId, null, "pending", { role: "customer", id: req.user.id, name: customer.rows[0].name });
      orderIds.push(orderId);
    }
    await client.query("DELETE FROM cart_items WHERE cart_item_id=ANY($1::int[])", [itemIds]);
    await client.query("COMMIT");
    res.status(201).json({ order_ids: orderIds, message: "Order placed" });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error.status) return res.status(error.status).json({ message: error.message });
    console.error(error);
    res.status(500).json({ message: "Checkout failed" });
  } finally { client.release(); }
});

router.patch("/:id/status", async (req, res) => {
  const orderId = Number(req.params.id);
  const action = req.body.action;
  if (!Number.isInteger(orderId) || orderId < 1) return res.status(400).json({ message: "Invalid order id" });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT o.status, o.customer_id, c.name AS customer_name, pay.payment_status
       FROM orders o JOIN customers c ON c.customer_id=o.customer_id
       LEFT JOIN payments pay ON pay.order_id=o.order_id
       WHERE o.order_id=$1 FOR UPDATE OF o`, [orderId]
    );
    if (!result.rowCount) throw Object.assign(new Error("Order not found"), { status: 404 });
    const order = result.rows[0];
    if (req.user.role === "customer" && order.customer_id !== req.user.id) throw Object.assign(new Error("Order not found"), { status: 404 });
    if (req.user.role === "seller") {
      const owned = await client.query("SELECT 1 FROM order_items oi JOIN products p ON p.product_id=oi.product_id WHERE oi.order_id=$1 AND p.seller_id=$2", [orderId, req.user.id]);
      if (!owned.rowCount) throw Object.assign(new Error("Order not found"), { status: 404 });
    }
    if (action === "payment_received" && order.payment_status !== "pending") {
      throw Object.assign(new Error("This order has no pending payment to confirm"), { status: 409 });
    }
    const next = nextOrderStatus(req.user.role, action, order.status);
    if (!next) throw Object.assign(new Error("This action is not valid for the current order status"), { status: 409 });

    await client.query("UPDATE orders SET status=$1 WHERE order_id=$2", [next, orderId]);
    if (next === "cancelled") {
      await client.query(
        `UPDATE products p SET stock_quantity=p.stock_quantity + oi.quantity
         FROM order_items oi WHERE oi.order_id=$1 AND oi.product_id=p.product_id`,
        [orderId]
      );
    }
    if (next === "paid") await client.query("UPDATE payments SET payment_status='paid', paid_at=CURRENT_TIMESTAMP WHERE order_id=$1", [orderId]);
    const actorResult = req.user.role === "customer"
      ? { rows: [{ name: order.customer_name }] }
      : await client.query("SELECT name FROM sellers WHERE seller_id=$1", [req.user.id]);
    await writeHistory(client, orderId, order.status, next, { role: req.user.role, id: req.user.id, name: actorResult.rows[0].name });
    await client.query("COMMIT");
    res.json({ order_id: orderId, previous_status: order.status, status: next });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error.status) return res.status(error.status).json({ message: error.message });
    console.error(error);
    res.status(500).json({ message: "Failed to update order" });
  } finally { client.release(); }
});

module.exports = { router, writeHistory, nextOrderStatus };
