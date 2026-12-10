const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const pool = require("../db");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate, authorize("seller"));
const dir = path.join(__dirname, "..", "uploads", "products");
fs.mkdirSync(dir, { recursive: true });
const extensions = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const upload = multer({ storage: multer.diskStorage({ destination: dir, filename: (req, file, cb) => cb(null, `${req.user.id}-${Date.now()}-${Math.random().toString(36).slice(2)}${extensions[file.mimetype]}`) }), limits: { fileSize: 5 * 1024 * 1024, files: 8 }, fileFilter: (req, file, cb) => extensions[file.mimetype] ? cb(null, true) : cb(new Error("Images must be JPG, PNG or WEBP")) });

router.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT p.product_id, p.name, p.price, p.discount_percent, p.stock_quantity, p.created_at, pi.image_url, COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.product_id = p.product_id), 0)::int AS total_sold FROM products p LEFT JOIN product_images pi ON pi.product_id = p.product_id AND pi.is_primary = TRUE WHERE p.seller_id = $1 ORDER BY p.created_at DESC`, [req.user.id]);
    res.json(rows);
  } catch (error) { console.error(error); res.status(500).json({ message: "Failed to fetch shop products" }); }
});

router.get("/categories", async (req, res) => {
  try { const { rows } = await pool.query("SELECT category_id, name FROM categories ORDER BY name"); res.json(rows); }
  catch (error) { console.error(error); res.status(500).json({ message: "Failed to fetch categories" }); }
});

router.post("/products", (req, res) => {
  upload.array("images", 8)(req, res, async (uploadError) => {
    if (uploadError) return res.status(400).json({ message: uploadError.message });
    const { name, description, price, discount_percent, category_id, stock_quantity, specs } = req.body;
    const amount = Number(price), discount = Number(discount_percent || 0), category = Number(category_id), stock = Number(stock_quantity || 0);
    let specRows;
    try { specRows = JSON.parse(specs || "[]"); } catch { return res.status(400).json({ message: "Specifications are invalid" }); }
    if (!name?.trim() || !Number.isFinite(amount) || amount < 0 || !Number.isInteger(category) || !Number.isFinite(discount) || discount < 0 || discount > 100 || !Number.isInteger(stock) || stock < 0 || !Array.isArray(specRows)) return res.status(400).json({ message: "Check the product details, price, discount, stock and category" });
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const product = await client.query("INSERT INTO products (seller_id, category_id, name, description, price, discount_percent, stock_quantity) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING product_id", [req.user.id, category, name.trim(), description || null, amount, discount, stock]);
      const id = product.rows[0].product_id;
      for (const [index, file] of (req.files || []).entries()) await client.query("INSERT INTO product_images (product_id, image_url, is_primary, display_order) VALUES ($1,$2,$3,$4)", [id, `/uploads/products/${file.filename}`, index === 0, index + 1]);
      for (const [index, spec] of specRows.entries()) {
        if (spec.name?.trim() && spec.value?.trim()) await client.query("INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES ($1,$2,$3,$4,$5)", [id, spec.group?.trim() || "General", spec.name.trim(), spec.value.trim(), index + 1]);
      }
      await client.query("COMMIT");
      res.status(201).json({ product_id: id, message: "Product created" });
    } catch (error) { await client.query("ROLLBACK"); console.error(error); res.status(error.code === "23503" ? 400 : 500).json({ message: error.code === "23503" ? "Choose a valid category" : "Failed to create product" }); }
    finally { client.release(); }
  });
});

module.exports = router;
