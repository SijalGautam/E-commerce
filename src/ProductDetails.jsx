import { useState } from "react";

const reviews = [
  {
    id: 1,
    name: "Ram",
    rating: 5,
    text: "Excellent product. Very happy with the purchase.",
  },
  {
    id: 2,
    name: "Sita",
    rating: 4,
    text: "Good quality and fast delivery.",
  },
  {
    id: 3,
    name: "Hari",
    rating: 5,
    text: "Performance is really good.",
  },
  {
    id: 4,
    name: "John",
    rating: 3,
    text: "Product is good but packaging could be better.",
  },
];

function ProductDetails(product) {

  const [activeTab, setActiveTab] = useState("specification");

  const [reviewPage, setReviewPage] = useState(1);

  return (
    <div className="my-16">


      {/* ================= TABS ================= */}

      <div className="flex items-center justify-center text-2xl font-semibold">

        <button
          onClick={() => setActiveTab("specification")}
          className={`
            px-8
            py-3
            cursor-pointer
            ${
              activeTab === "specification"
                ? "text-[#7650ff] overline"
                : "text-gray-500"
            }
          `}
        >
          Specification
        </button>


        <div className="text-gray-400">
          |
        </div>


        <button
          onClick={() => setActiveTab("review")}
          className={`
            px-8
            py-3
            cursor-pointer
            ${
              activeTab === "review"
                ? "text-[#7650ff] underline"
                : "text-gray-500"
            }
          `}
        >
          Review
        </button>

      </div>


      {/* ================= SPECIFICATION ================= */}

      {activeTab === "specification" && (

        <div className="mt-8 border rounded-2xl p-8">

          <h2 className="text-2xl font-bold mb-6">
            Product Specifications
          </h2>

          <div className="grid grid-cols-2 gap-y-5">

            <div className="font-semibold">Brand</div>
            <div>ASUS</div>

            <div className="font-semibold">Processor</div>
            <div>Intel Core i7</div>

            <div className="font-semibold">RAM</div>
            <div>16 GB</div>

            <div className="font-semibold">Storage</div>
            <div>512 GB SSD</div>

            <div className="font-semibold">Display</div>
            <div>15.6 inch</div>

            <div className="font-semibold">Graphics</div>
            <div>NVIDIA RTX</div>

          </div>


          <button className="
            mt-8
            text-[#7650ff]
            underline
            cursor-pointer
          ">
            View More
          </button>

        </div>

      )}


      {/* ================= REVIEWS ================= */}

      {activeTab === "review" && (

        <div className="mt-8">


          {/* Sort / Filter */}

          <div className="flex justify-end gap-3 mb-6">

            <select className="border rounded-lg px-4 py-2">
              <option>Sort: Highest Rating</option>
              <option>Sort: Lowest Rating</option>
              <option>Sort: Most Liked</option>
            </select>

            <select className="border rounded-lg px-4 py-2">
              <option>Filter: All</option>
              <option>5 Star</option>
              <option>Above 4 Star</option>
              <option>Above 3 Star</option>
              <option>Above 2 Star</option>
            </select>

          </div>


          {/* Reviews */}

          <div className="space-y-4">

            {reviews.map((review) => (

              <div
                key={review.id}
                className="
                  border
                  rounded-2xl
                  p-5
                "
              >

                <div className="flex justify-between">

                  <div className="font-semibold">
                    {review.name}
                  </div>

                  <div className="text-yellow-400">
                    {"★".repeat(review.rating)}
                    <span className="text-gray-300">
                      {"★".repeat(5 - review.rating)}
                    </span>
                  </div>

                </div>

                <div className="text-gray-600 mt-3">
                  {review.text}
                </div>

              </div>

            ))}

          </div>


          {/* View More */}

          <button className="
            mt-6
            text-[#7650ff]
            underline
            cursor-pointer
          ">
            View More Reviews
          </button>


          {/* Review pagination */}

          <div className="
            flex
            justify-center
            gap-2
            mt-8
          ">

            <button
              onClick={() => setReviewPage(Math.max(1, reviewPage - 1))}
              className="border px-4 py-2 rounded-lg cursor-pointer"
            >
              ←
            </button>

            {[1, 2, 3, 4].map((page) => (

              <button
                key={page}
                onClick={() => setReviewPage(page)}
                className={`
                  px-4
                  py-2
                  rounded-lg
                  cursor-pointer
                  ${
                    reviewPage === page
                      ? "bg-[#7650ff] text-white"
                      : "border"
                  }
                `}
              >
                {page}
              </button>

            ))}

            <button
              onClick={() => setReviewPage(Math.min(4, reviewPage + 1))}
              className="border px-4 py-2 rounded-lg cursor-pointer"
            >
              →
            </button>

          </div>

        </div>

      )}

    </div>
  );
}

export default ProductDetails;