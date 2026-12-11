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

const removeUploadedFiles = (files = []) => {
  for (const file of files) fs.promises.unlink(file.path).catch(() => {});
};

function readImageOrder(rawOrder, rawPrimaryIndex, files, allowExisting) {
  let imageOrder;
  try { imageOrder = JSON.parse(rawOrder || "[]"); }
  catch { throw Object.assign(new Error("Image selection is invalid"), { status: 400 }); }

  if (!Array.isArray(imageOrder) || imageOrder.length > 8) {
    throw Object.assign(new Error("Image selection is invalid"), { status: 400 });
  }

  const fileIndexes = new Set();
  for (const entry of imageOrder) {
    if (!entry || typeof entry !== "object") {
      throw Object.assign(new Error("Image selection is invalid"), { status: 400 });
    }
    if (entry.type === "file") {
      if (!Number.isInteger(entry.index) || entry.index < 0 || entry.index >= files.length || fileIndexes.has(entry.index)) {
        throw Object.assign(new Error("Image selection is invalid"), { status: 400 });
      }
      fileIndexes.add(entry.index);
    } else if (!(allowExisting && entry.type === "existing" && typeof entry.url === "string")) {
      throw Object.assign(new Error("Image selection is invalid"), { status: 400 });
    }
  }

  if (fileIndexes.size !== files.length) {
    throw Object.assign(new Error("Image selection is invalid"), { status: 400 });
  }

  const primaryImageIndex = Number(rawPrimaryIndex ?? 0);
  if (!Number.isInteger(primaryImageIndex) || primaryImageIndex < 0 || (imageOrder.length > 0 && primaryImageIndex >= imageOrder.length) || (imageOrder.length === 0 && primaryImageIndex !== 0)) {
    throw Object.assign(new Error("Primary image selection is invalid"), { status: 400 });
  }

  return { imageOrder, primaryImageIndex };
}

function isValidSpecRows(rows) {
  return Array.isArray(rows) && rows.length <= 100 && rows.every((spec) =>
    spec && typeof spec === "object" && !Array.isArray(spec) &&
    typeof spec.name === "string" && typeof spec.value === "string" &&
    (spec.group == null || typeof spec.group === "string")
  );
}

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
    if (uploadError) { removeUploadedFiles(req.files); return res.status(400).json({ message: uploadError.message }); }
    const { name, description, price, discount_percent, category_id, stock_quantity, specs } = req.body;
    const amount = Number(price), discount = Number(discount_percent || 0), category = Number(category_id), stock = Number(stock_quantity || 0);
    const files = req.files || [];
    let specRows, imageSelection;
    try {
      specRows = JSON.parse(specs || "[]");
      imageSelection = readImageOrder(req.body.image_order, req.body.primary_image_index, files, false);
    } catch (error) {
      removeUploadedFiles(files);
      return res.status(400).json({ message: error.message || "Specifications or images are invalid" });
    }
    if (typeof name !== "string" || !name.trim() || name.trim().length > 200 || (description != null && typeof description !== "string") || !Number.isFinite(amount) || amount < 0 || !Number.isInteger(category) || category < 1 || !Number.isFinite(discount) || discount < 0 || discount > 100 || !Number.isInteger(stock) || stock < 0 || !isValidSpecRows(specRows)) {
      removeUploadedFiles(files);
      return res.status(400).json({ message: "Check the product details, price, discount, stock and category" });
    }
    let client;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      const product = await client.query("INSERT INTO products (seller_id, category_id, name, description, price, discount_percent, stock_quantity) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING product_id", [req.user.id, category, name.trim(), description || null, amount, discount, stock]);
      const id = product.rows[0].product_id;
      for (const [index, entry] of imageSelection.imageOrder.entries()) await client.query("INSERT INTO product_images (product_id, image_url, is_primary, display_order) VALUES ($1,$2,$3,$4)", [id, `/uploads/products/${files[entry.index].filename}`, index === imageSelection.primaryImageIndex, index + 1]);
      for (const [index, spec] of specRows.entries()) {
        if (spec.name?.trim() && spec.value?.trim()) await client.query("INSERT INTO product_specs (product_id, spec_group, spec_name, spec_value, display_order) VALUES ($1,$2,$3,$4,$5)", [id, spec.group?.trim() || "General", spec.name.trim(), spec.value.trim(), index + 1]);
      }
      await client.query("COMMIT");
      res.status(201).json({ product_id: id, message: "Product created" });
    } catch (error) { if (client) await client.query("ROLLBACK").catch(() => {}); removeUploadedFiles(files); console.error(error); res.status(error.code === "23503" ? 400 : 500).json({ message: error.code === "23503" ? "Choose a valid category" : "Failed to create product" }); }
    finally { client?.release(); }
  });
});

router.put("/products/:id", (req, res) => {
  upload.array("images", 8)(req, res, async (uploadError) => {
    if (uploadError) { removeUploadedFiles(req.files); return res.status(400).json({ message: uploadError.message }); }
    const id = Number(req.params.id);
    const { name, description, price, discount_percent, category_id, stock_quantity, specs } = req.body;
    const amount = Number(price), discount = Number(discount_percent || 0), category = Number(category_id), stock = Number(stock_quantity || 0);
    const files = req.files || [];
    let specRows, imageSelection;
    try {
      specRows = JSON.parse(specs || "[]");
      imageSelection = readImageOrder(req.body.image_order, req.body.primary_image_index, files, true);
    } catch (error) {
      removeUploadedFiles(files);
      return res.status(400).json({ message: error.message || "Specifications or images are invalid" });
    }
    if (!Number.isInteger(id) || id < 1 || typeof name !== "string" || !name.trim() || name.trim().length > 200 || (description != null && typeof description !== "string") || !Number.isFinite(amount) || amount < 0 || !Number.isInteger(category) || category < 1 || !Number.isFinite(discount) || discount < 0 || discount > 100 || !Number.isInteger(stock) || stock < 0 || !isValidSpecRows(specRows)) {
      removeUploadedFiles(files);
      return res.status(400).json({ message: "Check the product details" });
    }
    let client;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      const owned = await client.query("UPDATE products SET category_id=$1, name=$2, description=$3, price=$4, discount_percent=$5, stock_quantity=$6, updated_at=CURRENT_TIMESTAMP WHERE product_id=$7 AND seller_id=$8 RETURNING product_id", [category, name.trim(), description || null, amount, discount, stock, id, req.user.id]);
      if (!owned.rowCount) { await client.query("ROLLBACK"); removeUploadedFiles(files); return res.status(404).json({ message: "Product not found in your shop" }); }
      const validUrls = new Set((await client.query("SELECT image_url FROM product_images WHERE product_id=$1", [id])).rows.map((row) => row.image_url));
      if (imageSelection.imageOrder.some((entry) => entry.type === "existing" && !validUrls.has(entry.url))) throw Object.assign(new Error("Image does not belong to this product"), { status: 400 });
      await client.query("DELETE FROM product_images WHERE product_id=$1", [id]);
      for (const [index, entry] of imageSelection.imageOrder.entries()) {
        const imageUrl = entry.type === "existing" ? entry.url : `/uploads/products/${files[entry.index].filename}`;
        await client.query("INSERT INTO product_images (product_id,image_url,is_primary,display_order) VALUES ($1,$2,$3,$4)", [id, imageUrl, index === imageSelection.primaryImageIndex, index + 1]);
      }
      await client.query("DELETE FROM product_specs WHERE product_id=$1", [id]);
      for (const [index, spec] of specRows.entries()) if (spec.name?.trim() && spec.value?.trim()) await client.query("INSERT INTO product_specs (product_id,spec_group,spec_name,spec_value,display_order) VALUES ($1,$2,$3,$4,$5)", [id, spec.group?.trim() || "General", spec.name.trim(), spec.value.trim(), index + 1]);
      await client.query("COMMIT");
      res.json({ message: "Product updated" });
    } catch (error) { if (client) await client.query("ROLLBACK").catch(() => {}); removeUploadedFiles(files); console.error(error); res.status(error.status || (error.code === "23503" ? 400 : 500)).json({ message: error.message || "Failed to update product" }); }
    finally { client?.release(); }
  });
});

router.delete("/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: "Invalid product id" });

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    const owned = await client.query("SELECT product_id FROM products WHERE product_id=$1 AND seller_id=$2 FOR UPDATE", [id, req.user.id]);
    if (!owned.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Product not found in your shop" });
    }

    const ordered = await client.query("SELECT 1 FROM order_items WHERE product_id=$1 LIMIT 1", [id]);
    if (ordered.rowCount) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "This product is part of an order and cannot be deleted." });
    }

    await client.query("DELETE FROM cart_items WHERE product_id=$1", [id]);
    await client.query("DELETE FROM products WHERE product_id=$1 AND seller_id=$2", [id, req.user.id]);
    await client.query("COMMIT");
    res.json({ message: "Product deleted" });
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => {});
    console.error(error);
    if (error.code === "23503") return res.status(409).json({ message: "This product is linked to an order and cannot be deleted." });
    res.status(500).json({ message: "Failed to delete product" });
  } finally {
    client?.release();
  }
});

module.exports = router;
