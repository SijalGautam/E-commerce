import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { getImageUrl } from "./imageUrl.js";

function ProductHero({ product }) {
  const navigate = useNavigate();
  const { user, authFetch } = useAuth();
  const [cartMessage, setCartMessage] = useState("");

  const [currentImage, setCurrentImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  // Postgres returns numeric columns as strings
  const price = Number(product.price);
  const discount = Number(product.discount_percent) || 0;
  const finalPrice = price * (1 - discount / 100);
  const rating = Number(product.rating) || 0;
  const reviewCount = Number(product.review_count) || 0;
  const stock = product.stock_quantity;
  const images = product.images?.length ? product.images : [];

  const formatPrice = (n) => `Rs. ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  const increaseQuantity = () => {
    if (quantity < stock) setQuantity(quantity + 1);
  };

  const decreaseQuantity = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  const handleQuantityChange = (e) => {
    const value = Number(e.target.value);
    if (value >= 1 && value <= stock) setQuantity(value);
  };

  const addToCart = async () => {
    if (user?.role !== "customer") { navigate("/login"); return; }
    try {
      const response = await authFetch("http://localhost:5000/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ product_id: product.product_id, quantity }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not add item");
      setCartMessage("Added to cart");
    } catch (error) { setCartMessage(error.message); }
  };

  const buyNow = async () => {
    if (user?.role !== "customer") { navigate("/login"); return; }
    try {
      const response = await authFetch("http://localhost:5000/api/cart/items", {
        method: "POST", body: JSON.stringify({ product_id: product.product_id, quantity }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not add this product");
      navigate(`/cart?buyNow=${product.product_id}`);
    } catch (error) { setCartMessage(error.message); }
  };

  return (
    <div className="flex mt-40">

      {/* ================= IMAGE ================= */}

      <div className="w-[50%]">
        <div className="h-[400px] w-[83%] rounded-2xl overflow-hidden relative bg-neutral-100">

          {images.length > 0 && (
            <img
              src={getImageUrl(images[currentImage].image_url)}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          )}

          {/* Image pagination */}
          {images.length > 1 && (
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2 bg-white/80 px-3 py-2 rounded-full">
              {images.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentImage(index)}
                  className={`w-3 h-3 rounded-full border cursor-pointer transition ${
                    currentImage === index ? "bg-[#7650ff] scale-125" : "bg-white"
                  }`}
                />
              ))}
            </div>
          )}

        </div>
      </div>

      {/* ================= PRODUCT INFORMATION ================= */}

      <div className="w-[50%]">

        {/* Seller */}
        <div className="text-sm text-gray-500">{product.store_name}</div>

        {/* Product name */}
        <h1 className="text-4xl font-bold mt-2">{product.name}</h1>

        {/* Price */}
        <div className="flex items-center gap-4 mt-5">
          <span className="text-3xl font-bold text-[#7650ff]">
            {formatPrice(finalPrice)}
          </span>

          {discount > 0 && (
            <>
              <span className="text-lg text-gray-500 line-through">
                {formatPrice(price)}
              </span>
              <span className="text-lg font-bold text-green-600">
                {discount}% OFF
              </span>
            </>
          )}
        </div>

        {/* Rating */}
        <div className="flex items-center gap-1 mt-5 text-xl">
          {[1, 2, 3, 4, 5].map((star) => (
            <span
              key={star}
              className={star <= Math.round(rating) ? "text-yellow-400" : "text-gray-300"}
            >
              ★
            </span>
          ))}
          {rating > 0 && (
            <span className="text-sm text-gray-500 ml-2">{rating.toFixed(1)}</span>
          )}
        </div>

        {/* Reviews */}
        <div className="text-sm text-gray-500 mt-1">
          {reviewCount > 0
            ? `${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}`
            : "No reviews yet"}
        </div>

        {/* Stock */}
        <div className={`text-sm mt-3 ${stock > 0 ? "text-green-600" : "text-red-500"}`}>
          {stock > 0 ? `${stock} in stock` : "Out of stock"}
        </div>

        {/* More from category */}
        <div className="mt-5">
          <button
            onClick={() => navigate(`/search?category=${product.category_id}`)}
            className="text-[#7650ff] underline cursor-pointer"
          >
            More in {product.category_name} →
          </button>
        </div>

        {/* ================= QUANTITY ================= */}

        <div className="mt-7">
          <div className="font-semibold mb-2">Quantity</div>

          <div className="flex w-[150px] h-[45px] border-2 rounded-xl overflow-hidden">
            <button
              onClick={decreaseQuantity}
              className="w-12 hover:bg-gray-100 cursor-pointer"
            >
              −
            </button>

            <input
              type="number"
              value={quantity}
              onChange={handleQuantityChange}
              className="w-full text-center outline-none"
            />

            <button
              onClick={increaseQuantity}
              className="w-12 hover:bg-gray-100 cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        {/* ================= BUTTONS ================= */}

        <div className="flex gap-4 mt-7">
          <button
            onClick={addToCart}
            disabled={stock === 0}
            className="flex-1 h-14 rounded-xl border-2 border-[#7650ff] text-[#7650ff] font-bold hover:bg-[#7650ff] hover:text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add to Cart
          </button>

          <button
            onClick={buyNow}
            disabled={stock === 0}
            className="flex-1 h-14 rounded-xl bg-[#7650ff] text-white font-bold hover:scale-[1.02] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Buy Now
          </button>
        </div>
        {cartMessage && <div role="status" className="mt-3 text-sm text-[#522E92]">{cartMessage} {cartMessage === "Added to cart" && <button onClick={() => navigate("/cart")} className="underline">View cart</button>}</div>}

      </div>
    </div>
  );
}

export default ProductHero;
