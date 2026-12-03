const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// whitelist: these names are the only values ever put into SQL text
const TABLES = {
  customer: { table: "customers", idCol: "customer_id" },
  seller: { table: "sellers", idCol: "seller_id" },
};

const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// never send password_hash to the client
const publicUser = (row, role) => ({
  id: row[TABLES[role].idCol],
  role,
  name: row.name,
  email: row.email,
  phone: row.phone,
  ...(role === "seller" && { store_name: row.store_name }),
});

// POST /auth/register
router.post("/register", async (req, res) => {
  const { role, name, password, phone, store_name } = req.body;
  const email = (req.body.email || "").trim().toLowerCase();

  if (!TABLES[role]) return res.status(400).json({ message: "Role must be customer or seller" });
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: "Invalid email" });
  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters" });
  }
  if (role === "seller" && !store_name) {
    return res.status(400).json({ message: "Store name is required for sellers" });
  }

  const client = await pool.connect();
  try {
    const hash = await bcrypt.hash(password, 10);
    await client.query("BEGIN");

    let row;
    if (role === "customer") {
      const r = await client.query(
        `INSERT INTO customers (name, email, password_hash, phone)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [name, email, hash, phone || null]
      );
      row = r.rows[0];
      // every customer gets a cart (carts.customer_id is UNIQUE)
      await client.query("INSERT INTO carts (customer_id) VALUES ($1)", [row.customer_id]);
    } else {
      const r = await client.query(
        `INSERT INTO sellers (name, email, password_hash, phone, store_name)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [name, email, hash, phone || null, store_name]
      );
      row = r.rows[0];
    }

    await client.query("COMMIT");

    const user = publicUser(row, role);
    res.status(201).json({ token: signToken(user.id, role), user });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") {
      return res.status(409).json({ message: "An account with this email already exists" });
    }
    console.error(error);
    res.status(500).json({ message: "Failed to register" });
  } finally {
    client.release();
  }
});

// POST /auth/login
router.post("/login", async (req, res) => {
  try {
    const { role, password } = req.body;
    const email = (req.body.email || "").trim().toLowerCase();

    if (!TABLES[role] || !email || !password) {
      return res.status(400).json({ message: "Role, email and password are required" });
    }

    const { table } = TABLES[role];
    const result = await pool.query(`SELECT * FROM ${table} WHERE email = $1`, [email]);
    const row = result.rows[0];

    // same message for "no such user" and "wrong password"
    const ok = row && (await bcrypt.compare(password, row.password_hash));
    if (!ok) return res.status(401).json({ message: "Invalid email or password" });

    const user = publicUser(row, role);
    res.json({ token: signToken(user.id, role), user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to log in" });
  }
});

// GET /auth/me  (frontend calls this on page load to restore the session)
router.get("/me", authenticate, async (req, res) => {
  try {
    const { role, id } = req.user;
    const { table, idCol } = TABLES[role];

    const result = await pool.query(`SELECT * FROM ${table} WHERE ${idCol} = $1`, [id]);
    if (result.rows.length === 0) {
      return res.status(401).json({ message: "Account no longer exists" });
    }

    res.json({ user: publicUser(result.rows[0], role) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch user" });
  }
});

module.exports = router;