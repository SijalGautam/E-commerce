const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const pool = require("../db");
const { authenticate } = require("../middleware/auth");
const { TABLES, publicUser } = require("../utils/user");

const router = express.Router();
router.use(authenticate); // every route here needs a logged-in user

// ---------- avatar upload setup ----------
const UPLOAD_DIR = path.join(__dirname, "..", "uploads", "avatars");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// the extension comes from the verified mime type, never from the user's filename
const ALLOWED = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) =>
      cb(null, `${req.user.role}-${req.user.id}-${Date.now()}${ALLOWED[file.mimetype]}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) =>
    ALLOWED[file.mimetype]
      ? cb(null, true)
      : cb(new Error("Only JPG, PNG or WEBP images are allowed")),
});

// GET /api/profile
router.get("/", async (req, res) => {
  try {
    const { table, idCol } = TABLES[req.user.role];
    const result = await pool.query(`SELECT * FROM ${table} WHERE ${idCol} = $1`, [req.user.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Account not found" });
    }
    res.json({ user: publicUser(result.rows[0], req.user.role) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch profile" });
  }
});

// PUT /api/profile  (update name, email, phone, and store_name for sellers)
router.put("/", async (req, res) => {
  try {
    const { role, id } = req.user;
    const name = (req.body.name || "").trim();
    const email = (req.body.email || "").trim().toLowerCase();
    const phone = (req.body.phone || "").trim() || null;
    const storeName = (req.body.store_name || "").trim();

    if (!name || !email) {
      return res.status(400).json({ message: "Name and email are required" });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: "Invalid email" });
    }
    if (role === "seller" && !storeName) {
      return res.status(400).json({ message: "Store name is required" });
    }

    const result =
      role === "customer"
        ? await pool.query(
            `UPDATE customers
             SET name = $1, email = $2, phone = $3, updated_at = CURRENT_TIMESTAMP
             WHERE customer_id = $4
             RETURNING *`,
            [name, email, phone, id]
          )
        : await pool.query(
            `UPDATE sellers
             SET name = $1, email = $2, phone = $3, store_name = $4, updated_at = CURRENT_TIMESTAMP
             WHERE seller_id = $5
             RETURNING *`,
            [name, email, phone, storeName, id]
          );

    res.json({ user: publicUser(result.rows[0], role) });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "This email is already in use" });
    }
    console.error(error);
    res.status(500).json({ message: "Failed to update profile" });
  }
});

// POST /api/profile/avatar  (multipart form, field name: "avatar")
router.post("/avatar", (req, res) => {
  upload.single("avatar")(req, res, async (err) => {
    if (err) {
      const message = err.code === "LIMIT_FILE_SIZE" ? "Image must be under 2 MB" : err.message;
      return res.status(400).json({ message });
    }
    if (!req.file) return res.status(400).json({ message: "No image uploaded" });

    try {
      const { role, id } = req.user;
      const { table, idCol } = TABLES[role];

      const old = await pool.query(`SELECT profile_image FROM ${table} WHERE ${idCol} = $1`, [id]);
      const imagePath = `/uploads/avatars/${req.file.filename}`;

      const result = await pool.query(
        `UPDATE ${table}
         SET profile_image = $1, updated_at = CURRENT_TIMESTAMP
         WHERE ${idCol} = $2
         RETURNING *`,
        [imagePath, id]
      );

      // remove the previous picture from disk
      const prev = old.rows[0]?.profile_image;
      if (prev && prev.startsWith("/uploads/avatars/")) {
        fs.unlink(path.join(__dirname, "..", prev), () => {});
      }

      res.json({ user: publicUser(result.rows[0], role) });
    } catch (error) {
      fs.unlink(req.file.path, () => {}); // don't leave an orphan file behind
      console.error(error);
      res.status(500).json({ message: "Failed to save profile picture" });
    }
  });
});

// GET /api/profile/counts  (numbers shown on the left card's buttons)
router.get("/counts", async (req, res) => {
  try {
    const { role, id } = req.user;

    if (role === "customer") {
      const main = await pool.query(
        `
        SELECT
          COUNT(*) FILTER (WHERE p.payment_status = 'pending'
                             AND p.payment_method <> 'cod'
                             AND o.status NOT IN ('cancelled', 'returned'))::int AS to_pay,
          COUNT(*) FILTER (WHERE o.status = 'pending')::int                      AS to_ship,
          COUNT(*) FILTER (WHERE o.status = 'shipped')::int                      AS to_receive,
          COUNT(*) FILTER (WHERE o.status IN ('cancelled', 'returned'))::int     AS returns
        FROM orders o
        LEFT JOIN payments p ON p.order_id = o.order_id
        WHERE o.customer_id = $1
        `,
        [id]
      );

      // delivered products this customer has not reviewed yet
      const review = await pool.query(
        `
        SELECT COUNT(DISTINCT oi.product_id)::int AS to_review
        FROM order_items oi
        JOIN orders o ON o.order_id = oi.order_id
        WHERE o.customer_id = $1
          AND o.status = 'delivered'
          AND NOT EXISTS (
            SELECT 1 FROM reviews r
            WHERE r.product_id = oi.product_id AND r.customer_id = $1
          )
        `,
        [id]
      );

      return res.json({ ...main.rows[0], ...review.rows[0] });
    }

    // seller
    const [respond, deliver, returns] = await Promise.all([
      pool.query(
        `
        SELECT COUNT(*)::int AS to_respond
        FROM reviews r
        JOIN products p ON p.product_id = r.product_id
        LEFT JOIN review_replies rr ON rr.review_id = r.review_id
        WHERE p.seller_id = $1 AND rr.reply_id IS NULL
        `,
        [id]
      ),
      pool.query(
        `
        SELECT COUNT(DISTINCT o.order_id)::int AS to_deliver
        FROM orders o
        JOIN order_items oi ON oi.order_id = o.order_id
        JOIN products p ON p.product_id = oi.product_id
        WHERE p.seller_id = $1 AND o.status = 'pending'
        `,
        [id]
      ),
      pool.query(
        `
        SELECT COUNT(DISTINCT o.order_id)::int AS returns
        FROM orders o
        JOIN order_items oi ON oi.order_id = o.order_id
        JOIN products p ON p.product_id = oi.product_id
        WHERE p.seller_id = $1 AND o.status IN ('cancelled', 'returned')
        `,
        [id]
      ),
    ]);

    res.json({ ...respond.rows[0], ...deliver.rows[0], ...returns.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch counts" });
  }
});

module.exports = router;