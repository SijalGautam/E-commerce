import { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";

const API = "http://localhost:5000/product";
const BULLET_LIMIT = 5; // bullets shown before "View More"
const SPEC_LIMIT = 8;   // spec rows shown before "View More"

function ProductDetails({ product }) {
  const { user, authFetch } = useAuth();
  const [activeTab, setActiveTab] = useState("about");

  const [showAllBullets, setShowAllBullets] = useState(false);
  const [showAllSpecs, setShowAllSpecs] = useState(false);
  const [specs, setSpecs] = useState([]);

  const [reviews, setReviews] = useState([]);
  const [reviewPage, setReviewPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sort, setSort] = useState("highest");
  const [minRating, setMinRating] = useState(0);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);
  const [replyOpen, setReplyOpen] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewsVersion, setReviewsVersion] = useState(0);
  const [canInteract, setCanInteract] = useState(false);

  // reset everything when the user moves to another product
  useEffect(() => {
    setActiveTab("about");
    setShowAllBullets(false);
    setShowAllSpecs(false);
    setSpecs([]);
    setReviewPage(1);
    setSort("highest");
    setMinRating(0);
  }, [product.product_id]);

  // specs: fetch when the tab opens
  useEffect(() => {
    if (activeTab !== "specification") return;

    let cancelled = false;
    fetch(`${API}/${product.product_id}/specs`)
      .then((res) => res.json())
      .then((data) => !cancelled && setSpecs(data))
      .catch(console.error);

    return () => {
      cancelled = true;
    };
  }, [activeTab, product.product_id]);

  // reviews: fetch when the tab opens or sort / filter / page changes
  useEffect(() => {
    if (activeTab !== "review") return;

    let cancelled = false;
    setLoadingReviews(true);

    fetch(
      `${API}/${product.product_id}/reviews` +
        `?sort=${sort}&min_rating=${minRating}&page=${reviewPage}`,
      { headers: localStorage.getItem("token") ? { Authorization: `Bearer ${localStorage.getItem("token")}` } : {} }
    )
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setReviews(data.reviews);
        setTotalPages(data.totalPages);
        setCanInteract(data.canInteract);
      })
      .catch(console.error)
      .finally(() => !cancelled && setLoadingReviews(false));

    return () => {
      cancelled = true;
    };
  }, [activeTab, product.product_id, sort, minRating, reviewPage, reviewsVersion]);

  const reloadReviews = () => setReviewsVersion((version) => version + 1);

  async function submitComment(event) {
    event.preventDefault();
    setReviewMessage("");
    try {
      const response = await authFetch(`${API}/${product.product_id}/reviews`, {
        method: "POST", body: JSON.stringify({ rating, review_text: comment }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not post comment");
      setComment("");
      setReviewMessage("Comment posted.");
      setReviewPage(1);
      if (reviewPage === 1) reloadReviews();
      else setReviewPage(1);
    } catch (error) { setReviewMessage(error.message); }
  }

  async function toggleLike(reviewId) {
    try {
      const response = await authFetch(`${API}/reviews/${reviewId}/like`, { method: "POST", body: JSON.stringify({}) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not update like");
      setReviews((items) => items.map((item) => item.review_id === reviewId ? { ...item, liked_by_me: data.liked, disliked_by_me: false, likes: data.likes, dislikes: data.dislikes } : item));
    } catch (error) { setReviewMessage(error.message); }
  }

  async function toggleDislike(reviewId) {
    try {
      const response = await authFetch(`${API}/reviews/${reviewId}/dislike`, { method: "POST", body: JSON.stringify({}) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not update dislike");
      setReviews((items) => items.map((item) => item.review_id === reviewId ? { ...item, disliked_by_me: data.disliked, liked_by_me: false, dislikes: data.dislikes, likes: data.likes } : item));
    } catch (error) { setReviewMessage(error.message); }
  }

  async function submitReply(event, reviewId) {
    event.preventDefault();
    try {
      const response = await authFetch(`${API}/reviews/${reviewId}/reply`, { method: "POST", body: JSON.stringify({ reply_text: replyText }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not post reply");
      setReviews((items) => items.map((item) => item.review_id === reviewId ? { ...item, reply_text: data.reply_text, reply_by: user.store_name || user.name } : item));
      setReplyOpen(null); setReplyText("");
    } catch (error) { setReviewMessage(error.message); }
  }

  // ---------- About: one bullet per line of product.description ----------
  const bullets = (product.description || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const visibleBullets = showAllBullets ? bullets : bullets.slice(0, BULLET_LIMIT);

  // ---------- Specs: limit the rows first, then group by spec_group ----------
  const visibleSpecs = showAllSpecs ? specs : specs.slice(0, SPEC_LIMIT);
  const specGroups = visibleSpecs.reduce((acc, s) => {
    (acc[s.spec_group] ??= []).push(s);
    return acc;
  }, {});

  return (
    <div className="my-16">

      {/* ================= TABS ================= */}

      <div className="flex items-center justify-center gap-0 text-2xl font-semibold">

        <button
          onClick={() => setActiveTab("about")}
          className={`
            px-8
            py-3
            cursor-pointer
            ${
              activeTab === "about"
                ? "text-[#7650ff] border-t-4 border-r-4 border-l-4"
                : "text-gray-500 border-b-4 "
            }
          `}
        >
          About this Product
        </button>

        <button
          onClick={() => setActiveTab("specification")}
          className={`
            px-8
            py-3
            cursor-pointer
            ${
              activeTab === "specification"
                ? "text-[#7650ff] border-t-4 border-r-4 border-l-4"
                : "text-gray-500 border-b-4 border-r-2 border-l-2"
            }
          `}
        >
          Specification
        </button>

        <button
          onClick={() => setActiveTab("review")}
          className={`
            px-8
            py-3
            cursor-pointer
            ${
              activeTab === "review"
                ? "text-[#7650ff] border-t-4 border-r-4 border-l-4"
                : "text-gray-500 border-b-4 border-l-2"
            }
          `}
        >
          Review
        </button>

      </div>

      {/* ================= ABOUT THIS ITEM ================= */}

      {activeTab === "about" && (
        <div className="max-w-4xl mx-auto p-6 bg-white font-sans text-gray-900">

          <h2 className="text-xl font-bold mb-4 border-b border-gray-100 pb-2">
            About this item
          </h2>

          {bullets.length === 0 ? (
            <p className="text-gray-500">No details available yet.</p>
          ) : (
            <ul className="list-disc pl-5 space-y-4 text-[14px] leading-relaxed tracking-wide">
              {visibleBullets.map((line, i) => {
                // "TITLE – text": bold the part before the first " – "
                const [title, ...rest] = line.split(" – ");

                return (
                  <li key={i} className="pl-1">
                    {rest.length > 0 ? (
                      <>
                        <span className="font-bold tracking-tight">{title}</span>
                        {" – "}
                        <span className="text-gray-800">{rest.join(" – ")}</span>
                      </>
                    ) : (
                      <span className="text-gray-800">{line}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {bullets.length > BULLET_LIMIT && (
            <button
              onClick={() => setShowAllBullets(!showAllBullets)}
              className="mt-8 text-[#7650ff] underline cursor-pointer"
            >
              {showAllBullets ? "View Less" : "View More"}
            </button>
          )}
        </div>
      )}

      {/* ================= SPECIFICATION ================= */}

      {activeTab === "specification" && (
        <div className="mt-8 border rounded-2xl p-8">

          <h2 className="text-2xl font-bold mb-6">Product Specifications</h2>

          {specs.length === 0 && (
            <p className="text-gray-500">No specifications available.</p>
          )}

          {Object.entries(specGroups).map(([group, rows]) => (
            <div key={group} className="mb-6">

              {/* subtitle = spec group */}
              <h3 className="text-lg font-semibold text-[#7650ff] mb-3">
                {group}
              </h3>

              <div className="grid grid-cols-2 gap-y-4">
                {rows.map((s) => (
                  <div key={s.spec_id} className="contents">
                    <div className="font-semibold">{s.spec_name}</div>
                    <div>{s.spec_value}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {specs.length > SPEC_LIMIT && (
            <button
              onClick={() => setShowAllSpecs(!showAllSpecs)}
              className="mt-4 text-[#7650ff] underline cursor-pointer"
            >
              {showAllSpecs ? "View Less" : "View More"}
            </button>
          )}
        </div>
      )}

      {/* ================= REVIEWS ================= */}

      {activeTab === "review" && (
        <div className="mt-8">

          {user?.role === "customer" && canInteract && (
            <form onSubmit={submitComment} className="mb-6 rounded-2xl border p-5">
              <label className="mb-2 block font-semibold" htmlFor="review-comment">Write a comment</label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <select aria-label="Rating" value={rating} onChange={(event) => setRating(Number(event.target.value))} className="rounded-lg border px-3 py-2">
                  {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} star{value === 1 ? "" : "s"}</option>)}
                </select>
                <input id="review-comment" value={comment} onChange={(event) => setComment(event.target.value)} required maxLength={2000} placeholder="Share your thoughts..." className="min-w-0 flex-1 rounded-lg border px-4 py-2" />
                <button type="submit" className="rounded-lg bg-[#7650ff] px-5 py-2 font-medium text-white">Send</button>
              </div>
            </form>
          )}
          {user?.role === "customer" && !canInteract && <p className="mb-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">Purchase and pay for this product to write or react to reviews.</p>}
          {reviewMessage && <p role="status" className="mb-4 text-sm text-[#7650ff]">{reviewMessage}</p>}

          {/* Sort / Filter */}
          <div className="flex justify-end gap-3 mb-6">

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setReviewPage(1);
              }}
              className="border rounded-lg px-4 py-2"
            >
              <option value="highest">Sort: Highest Rating</option>
              <option value="lowest">Sort: Lowest Rating</option>
              <option value="liked">Sort: Most Liked</option>
              <option value="newest">Sort: Newest</option>
            </select>

            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(Number(e.target.value));
                setReviewPage(1);
              }}
              className="border rounded-lg px-4 py-2"
            >
              <option value={0}>Filter: All</option>
              <option value={5}>5 Star</option>
              <option value={4}>4 Star &amp; above</option>
              <option value={3}>3 Star &amp; above</option>
              <option value={2}>2 Star &amp; above</option>
            </select>

          </div>

          {/* Reviews */}
          <div className={`space-y-4 ${loadingReviews ? "opacity-50" : ""}`}>

            {reviews.length === 0 && !loadingReviews && (
              <div className="text-center text-gray-500 py-10">
                No reviews found.
              </div>
            )}

            {reviews.map((review) => (
              <div key={review.review_id} className="border rounded-2xl p-5">

                <div className="flex justify-between">
                  <div className="font-semibold">{review.customer_name}</div>

                  <div className="text-yellow-400">
                    {"★".repeat(review.rating)}
                    <span className="text-gray-300">
                      {"★".repeat(5 - review.rating)}
                    </span>
                  </div>
                </div>

                <div className="text-gray-600 mt-3">{review.review_text}</div>

                <div className="flex gap-4 text-sm text-gray-500 mt-3">
                  {user?.role === "customer" && canInteract ? (
                    <button type="button" onClick={() => toggleLike(review.review_id)} aria-pressed={review.liked_by_me} className={`cursor-pointer ${review.liked_by_me ? "text-[#7650ff]" : ""}`}>👍 {review.likes}</button>
                  ) : <span>👍 {review.likes}</span>}
                  {user?.role === "customer" && canInteract ? (
                    <button type="button" onClick={() => toggleDislike(review.review_id)} aria-pressed={review.disliked_by_me} className={`cursor-pointer ${review.disliked_by_me ? "text-[#7650ff]" : ""}`}>👎 {review.dislikes}</button>
                  ) : <span>👎 {review.dislikes}</span>}
                </div>

                {user?.role === "seller" && (
                  <div className="mt-3">
                    <button type="button" onClick={() => { setReplyOpen(replyOpen === review.review_id ? null : review.review_id); setReplyText(review.reply_text || ""); }} className="text-sm font-medium text-[#7650ff]">{review.reply_text ? "Edit reply" : "Reply"}</button>
                    {replyOpen === review.review_id && <form onSubmit={(event) => submitReply(event, review.review_id)} className="mt-2 flex gap-2">
                      <input value={replyText} onChange={(event) => setReplyText(event.target.value)} required maxLength={2000} placeholder="Write a reply..." className="min-w-0 flex-1 rounded-lg border px-3 py-2" />
                      <button className="rounded-lg bg-[#7650ff] px-4 py-2 text-white">Send</button>
                    </form>}
                  </div>
                )}

                {/* seller reply */}
                {review.reply_text && (
                  <div className="mt-4 ml-6 p-4 rounded-xl bg-[#3c206d12] border-l-4 border-[#7650ff]">
                    <div className="text-sm font-semibold text-[#7650ff]">
                      Reply from {review.reply_by}
                    </div>
                    <div className="text-gray-600 mt-1">{review.reply_text}</div>
                  </div>
                )}

              </div>
            ))}
          </div>

          {/* Review pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">

              <button
                onClick={() => setReviewPage(Math.max(1, reviewPage - 1))}
                disabled={reviewPage === 1}
                className="border px-4 py-2 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ←
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setReviewPage(page)}
                  className={`px-4 py-2 rounded-lg cursor-pointer ${
                    reviewPage === page ? "bg-[#7650ff] text-white" : "border"
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => setReviewPage(Math.min(totalPages, reviewPage + 1))}
                disabled={reviewPage === totalPages}
                className="border px-4 py-2 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                →
              </button>

            </div>
          )}
        </div>
      )}

    </div>
  );
}

export default ProductDetails;
