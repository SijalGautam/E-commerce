const express = require("express");
const cors = require("cors");
require("dotenv").config();

const productRoutes = require("./routes/products");
const categoryRoutes = require("./routes/categories");
const searchRoutes = require("./routes/search");
const authRoutes = require("./routes/auth");
const path = require("path");
const profileRoutes = require("./routes/profile");
const cartRoutes = require("./routes/cart");
const sellerShopRoutes = require("./routes/sellerShop");
const { router: orderRoutes } = require("./routes/orders");
const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Store API is running",
  });
});

app.use("/product", productRoutes);
app.use("/home", categoryRoutes);
app.use("/search", searchRoutes);

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing in .env");
}

app.use("/auth", authRoutes);

app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/profile", profileRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/seller-shop", sellerShopRoutes);
app.use("/api/orders", orderRoutes);

pool.query(`CREATE TABLE IF NOT EXISTS order_status_history (
  history_id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  previous_status VARCHAR(30),
  new_status VARCHAR(30) NOT NULL,
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor_role VARCHAR(20) NOT NULL,
  actor_id INTEGER,
  actor_name VARCHAR(150) NOT NULL
)`).then(() => pool.query(`
  INSERT INTO order_status_history (order_id, previous_status, new_status, changed_at, actor_role, actor_id, actor_name)
  SELECT o.order_id, NULL, o.status, o.order_date, 'system', NULL, 'Imported order history'
  FROM orders o
  WHERE NOT EXISTS (SELECT 1 FROM order_status_history h WHERE h.order_id=o.order_id)
`)).then(() => {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}).catch((error) => {
  console.error("Failed to initialize order history:", error);
  process.exit(1);
});
