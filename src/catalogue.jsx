import { useState } from "react";

const products = [
  {
    id: 1,
    name: "Gaming Laptop",
    price: "Rs. 95,000",
    image: "/src/assets/Laptop.jpg",
  },
  {
    id: 2,
    name: "Anime Catalogue",
    price: "Rs. 1,500",
    image: "/src/assets/Catalogue.png",
  },
  {
    id: 3,
    name: "Face Cream Combo",
    price: "Rs. 2,500",
    image: "/src/assets/Cosmetics.webp",
  },
  {
    id: 4,
    name: "Gaming Laptop Pro",
    price: "Rs. 125,000",
    image: "/src/assets/Laptop.jpg",
  },
  {
    id: 5,
    name: "Anime Catalogue Premium",
    price: "Rs. 2,000",
    image: "/src/assets/Catalogue.png",
  },
  {
    id: 6,
    name: "Cosmetics Combo",
    price: "Rs. 3,500",
    image: "/src/assets/Cosmetics.webp",
  },
  {
    id: 7,
    name: "Gaming Laptop Ultra",
    price: "Rs. 150,000",
    image: "/src/assets/Laptop.jpg",
  },
  {
    id: 8,
    name: "Anime Collection",
    price: "Rs. 1,800",
    image: "/src/assets/Catalogue.png",
  },
];

function SearchPage() {

    const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  return (
    <div className="mx-[112px] my-14">

      {/* Search Result Heading */}
      <div className="text-3xl font-bold">
        Search results for: Electronics
      </div>


      {/* Sort + Filter */}
      <div className="flex justify-center items-center gap-4 my-10">

        <div className="relative">

    <button
      onClick={() => {
        setSortOpen(!sortOpen);
        setFilterOpen(false);
      }}
      className="
        px-6 py-3
        border-2 border-[#7650ff]
        rounded-xl
        font-semibold
        text-[#7650ff]
        hover:bg-[#7650ff]
        hover:text-white
        transition
        cursor-pointer
      "
    >
      Sort
    </button>

    {sortOpen && (
      <div
        className="
          absolute
          top-full
          mt-2
          left-0
          w-48
          bg-white
          border
          rounded-xl
          shadow-lg
          overflow-hidden
          z-20
        "
      >
        <div className="px-4 py-3 hover:bg-gray-100 cursor-pointer">
          Price: Low to High
        </div>

        <div className="px-4 py-3 hover:bg-gray-100 cursor-pointer">
          Price: High to Low
        </div>

        <div className="px-4 py-3 hover:bg-gray-100 cursor-pointer">
          Newest
        </div>

        <div className="px-4 py-3 hover:bg-gray-100 cursor-pointer">
          Most Popular
        </div>
      </div>
    )}

  </div>

        <div className="relative">

    <button
      onClick={() => {
        setFilterOpen(!filterOpen);
        setSortOpen(false);
      }}
      className="
        px-6 py-3
        border-2 border-[#7650ff]
        rounded-xl
        font-semibold
        text-[#7650ff]
        hover:bg-[#7650ff]
        hover:text-white
        transition
        cursor-pointer
      "
    >
      Filter
    </button>

    {filterOpen && (
      <div
        className="
          absolute
          top-full
          mt-2
          left-0
          w-48
          bg-white
          border
          rounded-xl
          shadow-lg
          overflow-hidden
          z-20
        "
      >
        <div className="px-4 py-3 hover:bg-gray-100 cursor-pointer">
          Electronics
        </div>

        <div className="px-4 py-3 hover:bg-gray-100 cursor-pointer">
          Cosmetics
        </div>

        <div className="px-4 py-3 hover:bg-gray-100 cursor-pointer">
          Furniture
        </div>

        <div className="px-4 py-3 hover:bg-gray-100 cursor-pointer">
          Under Rs. 10,000
        </div>
      </div>
    )}

  </div>
  </div>


      {/* Product Cards */}
      <div className="grid grid-cols-4 gap-6">

        {products.map((product) => (

          <div
            key={product.id}
            className="
              h-[360px]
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
            <div
              className="
                h-[75%]
                rounded-2xl
                overflow-hidden
                relative
              "
            >
              <img
                src={product.image}
                alt={product.name}
                className="
                  w-full
                  h-full
                  object-cover
                  group-hover:scale-110
                  transition
                  duration-500
                "
              />
            </div>


            {/* Product Information */}
            <div className="p-3">

              <div className="font-semibold text-[#7650ff]">
                {product.name}
              </div>

              <div className="font-bold text-lg mt-2">
                {product.price}
              </div>

            </div>

          </div>

        ))}

      </div>


      {/* Pagination */}
      <div className="flex justify-center items-center gap-2 mt-12">

        <button
          className="
            px-4 py-2
            border rounded-lg
            cursor-pointer
          "
        >
          ←
        </button>

        <button
          className="
            px-4 py-2
            rounded-lg
            bg-[#7650ff]
            text-white
            cursor-pointer
          "
        >
          1
        </button>

        <button
          className="
            px-4 py-2
            border rounded-lg
            cursor-pointer
          "
        >
          2
        </button>

        <button
          className="
            px-4 py-2
            border rounded-lg
            cursor-pointer
          "
        >
          3
        </button>

        <span>...</span>

        <button
          className="
            px-4 py-2
            border rounded-lg
            cursor-pointer
          "
        >
          8
        </button>

        <button
          className="
            px-4 py-2
            border rounded-lg
            cursor-pointer
          "
        >
          →
        </button>

      </div>

    </div>
  );
}

export default SearchPage;