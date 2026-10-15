import { useState } from "react";

import laptop from "./assets/Laptop.jpg";
import catalogue from "./assets/Catalogue.png";
import cosmetics from "./assets/Cosmetics.webp";

const storeProducts = [
  {
    id: 1,
    name: "Gaming Laptop",
    price: "Rs. 95,000",
    image: laptop,
  },
  {
    id: 2,
    name: "Anime Catalogue",
    price: "Rs. 1,500",
    image: catalogue,
  },
  {
    id: 3,
    name: "Face Cream Combo",
    price: "Rs. 2,500",
    image: cosmetics,
  },
  {
    id: 4,
    name: "Gaming Laptop Pro",
    price: "Rs. 125,000",
    image: laptop,
  },
];

function StoreProducts(sellerId, currentId) {

  const [page, setPage] = useState(1);

  return (
    <div className="my-16">


      {/* Heading */}

      <div className="flex justify-between items-center mb-8">

        <h2 className="text-2xl font-bold">
          More from this store
          <span className="text-gray-400">
            {" "}............
          </span>
        </h2>

        <button className="
          text-[#7650ff]
          font-semibold
          cursor-pointer
        ">
          View All →
        </button>

      </div>


      {/* Products */}

      <div className="grid grid-cols-4 gap-6">

        {storeProducts.map((product) => (

          <div
            key={product.id}
            className="
              rounded-2xl
              border
              p-2
              cursor-pointer
              hover:scale-[1.02]
              transition
            "
          >

            <div className="
              h-[230px]
              rounded-xl
              overflow-hidden
            ">

              <img
                src={product.image}
                alt={product.name}
                className="
                  w-full
                  h-full
                  object-cover
                "
              />

            </div>

            <div className="p-3">

              <div className="font-semibold">
                {product.name}
              </div>

              <div className="
                text-[#7650ff]
                font-bold
                mt-2
              ">
                {product.price}
              </div>

            </div>

          </div>

        ))}

      </div>


      {/* Pagination */}

      <div className="
        flex
        justify-center
        items-center
        gap-2
        mt-10
      ">

        <button
          className="
            border
            px-4
            py-2
            rounded-lg
            cursor-pointer
          "
        >
          ←
        </button>

        {[1, 2, 3, 4].map((number) => (

          <button
            key={number}
            onClick={() => setPage(number)}
            className={`
              px-4
              py-2
              rounded-lg
              cursor-pointer
              ${
                page === number
                  ? "bg-[#7650ff] text-white"
                  : "border"
              }
            `}
          >
            {number}
          </button>

        ))}

        <button
          className="
            border
            px-4
            py-2
            rounded-lg
            cursor-pointer
          "
        >
          →
        </button>

        <button className="
          ml-4
          text-[#7650ff]
          font-semibold
          cursor-pointer
        ">
          View All
        </button>

      </div>

    </div>
  );
}

export default StoreProducts;