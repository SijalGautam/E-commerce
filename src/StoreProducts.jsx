import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getImageUrl } from "./imageUrl.js";

function StoreProducts({ sellerId, currentId, storeName }) {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // go back to page 1 when the user moves to a different product
  useEffect(() => {
    setPage(1);
  }, [sellerId, currentId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetch(
      `http://localhost:5000/product/store?seller=${sellerId}&exclude=${currentId}&page=${page}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      })
      .catch(console.error)
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [sellerId, currentId, page]);

  const formatPrice = (n) =>
    `Rs. ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  if (!loading && total === 0) return null;

  return (
    <div className="my-16">

      {/* Heading */}
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold">
          More from {storeName || "this store"}
        </h2>

        <button
          onClick={() => navigate(`/search?seller=${sellerId}`)}
          className="text-[#7650ff] font-semibold cursor-pointer"
        >
          View All →
        </button>
      </div>

      {/* Products */}
      <div
        className={`grid grid-cols-4 gap-6 transition-opacity ${
          loading ? "opacity-50" : ""
        }`}
      >
        {products.map((product) => {
          const price = Number(product.price);
          const discount = Number(product.discount_percent) || 0;
          const finalPrice = price * (1 - discount / 100);

          return (
            <div
              key={product.product_id}
              onClick={() => navigate(`/product/${product.product_id}`)}
              className="rounded-2xl border p-2 cursor-pointer hover:scale-[1.02] transition"
            >
              <div className="h-[230px] rounded-xl overflow-hidden bg-neutral-100">
                {product.image_url && (
                  <img
                    src={getImageUrl(product.image_url)}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              <div className="p-3">
                <div className="font-semibold">{product.name}</div>

                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[#7650ff] font-bold">
                    {formatPrice(finalPrice)}
                  </span>

                  {discount > 0 && (
                    <span className="text-sm text-gray-500 line-through">
                      {formatPrice(price)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-10">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="border px-4 py-2 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ←
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => (
            <button
              key={number}
              onClick={() => setPage(number)}
              className={`px-4 py-2 rounded-lg cursor-pointer ${
                page === number ? "bg-[#7650ff] text-white" : "border"
              }`}
            >
              {number}
            </button>
          ))}

          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="border px-4 py-2 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}

export default StoreProducts;
