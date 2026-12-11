import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getImageUrl } from "./imageUrl.js";

const API = "http://localhost:5000/search";

const SORT_OPTIONS = [
  { value: "price_low", label: "Price: Low to High" },
  { value: "price_high", label: "Price: High to Low" },
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Most Popular" },
  { value: "rating", label: "Top Rated" },
];

const FILTER_OPTIONS = [
  { value: "", label: "All ratings" },
  { value: "5", label: "5 stars" },
  { value: "4", label: "4 stars & above" },
  { value: "3", label: "3 stars & above" },
  { value: "2", label: "2 stars & above" },
  { value: "1", label: "1 star & above" },
];

// 1 2 3 ... 8  style page list
function getPageList(page, totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);

  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const list = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) list.push("...");
    list.push(p);
  });
  return list;
}

const formatPrice = (n) =>
  `Rs. ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [data, setData] = useState({ products: [], total: 0, totalPages: 1, context: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  const sort = searchParams.get("sort") || "";
  const minRating = searchParams.get("min_rating") || "";
  const page = Math.max(1, parseInt(searchParams.get("page"), 10) || 1);

  // change one or more URL params; null / "" removes the param
  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === null || value === "" || value === undefined) next.delete(key);
      else next.set(key, value);
    });
    setSearchParams(next);
  };

  // fetch whenever anything in the URL changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`${API}?${searchParams.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load products");
        return res.json();
      })
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  // jump to top when the page changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  const { products, total, totalPages, context } = data;

  let heading = "All products";
  if (context?.type === "category") {
    heading = `${total} ${total === 1 ? "result" : "results"} on ${context.name} items`;
  } else if (context?.type === "store") {
    heading = `${total} ${total === 1 ? "item" : "items"} from ${context.name}`;
  } else if (context?.type === "search") {
    heading = `${total} ${total === 1 ? "result" : "results"} for "${context.name}"`;
  }

  return (
    <div className="mx-[112px] my-14 mt-40">

      {/* Heading */}
      <div className="text-3xl font-bold">{loading && !context ? "Loading..." : heading}</div>

      {/* Sort + Filter */}
      <div className="flex justify-center items-center gap-4 my-10">

        {/* SORT */}
        <div className="relative">
          <button
            onClick={() => {
              setSortOpen(!sortOpen);
              setFilterOpen(false);
            }}
            className="px-6 py-3 border-2 border-[#7650ff] rounded-xl font-semibold text-[#7650ff] hover:bg-[#7650ff] hover:text-white transition cursor-pointer"
          >
            Sort{sort && ": " + SORT_OPTIONS.find((o) => o.value === sort)?.label}
          </button>

          {sortOpen && (
            <div className="absolute top-full mt-2 left-0 w-52 bg-white border rounded-xl shadow-lg overflow-hidden z-20">
              {SORT_OPTIONS.map((o) => (
                <div
                  key={o.value}
                  onClick={() => {
                    updateParams({ sort: o.value, page: null });
                    setSortOpen(false);
                  }}
                  className={`px-4 py-3 hover:bg-gray-100 cursor-pointer ${
                    sort === o.value ? "text-[#7650ff] font-semibold" : ""
                  }`}
                >
                  {o.label}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* FILTER */}
        <div className="relative">
          <button
            onClick={() => {
              setFilterOpen(!filterOpen);
              setSortOpen(false);
            }}
            className="px-6 py-3 border-2 border-[#7650ff] rounded-xl font-semibold text-[#7650ff] hover:bg-[#7650ff] hover:text-white transition cursor-pointer"
          >
            Filter{minRating && ": " + FILTER_OPTIONS.find((o) => o.value === minRating)?.label}
          </button>

          {filterOpen && (
            <div className="absolute top-full mt-2 left-0 w-52 bg-white border rounded-xl shadow-lg overflow-hidden z-20">
              {FILTER_OPTIONS.map((o) => (
                <div
                  key={o.value}
                  onClick={() => {
                    updateParams({ min_rating: o.value, page: null });
                    setFilterOpen(false);
                  }}
                  className={`px-4 py-3 hover:bg-gray-100 cursor-pointer ${
                    minRating === o.value ? "text-[#7650ff] font-semibold" : ""
                  }`}
                >
                  {o.label}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && <div className="text-center text-red-500 py-10">{error}</div>}

      {!loading && !error && products.length === 0 && (
        <div className="text-center text-gray-500 py-20">No products found.</div>
      )}

      {/* Product Cards */}
      <div
        className={`grid grid-cols-4 gap-6 transition-opacity ${
          loading ? "opacity-50" : ""
        }`}
      >
        {products.map((product) => {
          const price = Number(product.price);
          const discount = Number(product.discount_percent) || 0;
          const finalPrice = price * (1 - discount / 100);
          const rating = Number(product.rating) || 0;

          return (
            <div
              key={product.product_id}
              onClick={() => navigate(`/product/${product.product_id}`)}
              className="
                p-2
                rounded-2xl
                bg-neutral-50
                shadow-[0px_0px_5px_2px_rgb(0,0,0,0.3)]
                cursor-pointer
                group
                overflow-hidden
                hover:scale-[1.02]
                transition
                duration-200
              "
            >
              {/* Image */}
              <div className="h-[220px] rounded-2xl overflow-hidden relative bg-neutral-200">
                {product.image_url && (
                  <img
                    src={getImageUrl(product.image_url)}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                  />
                )}
              </div>

              {/* Product Information */}
              <div className="p-3">

                <div className="font-semibold text-[#7650ff] line-clamp-2">
                  {product.name}
                </div>

                {/* price */}
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="font-bold text-lg">{formatPrice(finalPrice)}</span>
                  {discount > 0 && (
                    <span className="text-sm text-gray-500 line-through">
                      {formatPrice(price)}
                    </span>
                  )}
                </div>

                {discount > 0 && (
                  <div className="text-sm font-semibold text-green-600">
                    Save {discount}%
                  </div>
                )}

                {/* rating + reviews */}
                <div className="flex items-center gap-1 mt-2 text-sm">
                  {product.review_count > 0 ? (
                    <>
                      <span className="text-yellow-400">★</span>
                      <span className="font-semibold">{rating.toFixed(1)}</span>
                      <span className="text-gray-500">
                        ({product.review_count}{" "}
                        {product.review_count === 1 ? "review" : "reviews"})
                      </span>
                    </>
                  ) : (
                    <span className="text-gray-400">No reviews yet</span>
                  )}
                </div>

                {/* sold */}
                <div className="text-sm text-gray-500 mt-1">
                  {product.total_sold} sold
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-12">

          <button
            onClick={() => updateParams({ page: Math.max(1, page - 1) })}
            disabled={page === 1}
            className="px-4 py-2 border rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ←
          </button>

          {getPageList(page, totalPages).map((p, i) =>
            p === "..." ? (
              <span key={`dots-${i}`}>...</span>
            ) : (
              <button
                key={p}
                onClick={() => updateParams({ page: p })}
                className={`px-4 py-2 rounded-lg cursor-pointer ${
                  page === p ? "bg-[#7650ff] text-white" : "border"
                }`}
              >
                {p}
              </button>
            )
          )}

          <button
            onClick={() => updateParams({ page: Math.min(totalPages, page + 1) })}
            disabled={page === totalPages}
            className="px-4 py-2 border rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}

export default SearchPage;
