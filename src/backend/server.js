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

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
