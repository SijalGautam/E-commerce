import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getImageUrl } from "./imageUrl.js";

function RelatedProducts({ categoryId, currentId }) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let cancelled = false;

    fetch(
      `http://localhost:5000/product/related?category=${categoryId}&exclude=${currentId}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setProducts(data);
      })
      .catch(console.error);

    return () => {
      cancelled = true;
    };
  }, [categoryId, currentId]);

  const formatPrice = (n) =>
    `Rs. ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  if (products.length === 0) return null;

  return (
    <div className="my-12">

      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold">People Also Like</h2>

        <button
          onClick={() => navigate(`/search?category=${categoryId}`)}
          className="text-[#7650ff] font-semibold cursor-pointer"
        >
          View All →
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {products.map((product) => {
          const price = Number(product.price);
          const discount = Number(product.discount_percent) || 0;
          const finalPrice = price * (1 - discount / 100);

          return (
            <div
              key={product.product_id}
              onClick={() => navigate(`/product/${product.product_id}`)}
              className="flex gap-4 p-4 rounded-2xl border shadow-sm cursor-pointer hover:shadow-lg transition"
            >
              {/* Image */}
              <div className="w-[120px] h-[120px] rounded-xl overflow-hidden bg-neutral-100 shrink-0">
                {product.image_url && (
                  <img
                    src={getImageUrl(product.image_url)}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {/* Information */}
              <div className="flex flex-col justify-center">
                <div className="font-semibold">{product.name}</div>

                <div className="font-bold text-[#7650ff] mt-2">
                  {formatPrice(finalPrice)}
                </div>

                {discount > 0 && (
                  <div className="text-sm text-gray-500 line-through">
                    {formatPrice(price)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default RelatedProducts;
