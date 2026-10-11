import { useState } from "react";

import laptop from "./assets/Laptop.jpg";
import catalogue from "./assets/Catalogue.png";
import cosmetics from "./assets/Cosmetics.webp";

const productImages = [
  laptop,
  catalogue,
  cosmetics,
];

const colors = [
  "bg-black",
  "bg-white",
  "bg-red-500",
  "bg-blue-500",
];

function ProductHero() {

  const [currentImage, setCurrentImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const increaseQuantity = () => {
    setQuantity(quantity + 1);
  };

  const decreaseQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  const handleQuantityChange = (e) => {
    const value = Number(e.target.value);

    if (value >= 1) {
      setQuantity(value);
    }
  };

  return (
    <div className="flex mt-40">

      {/* ================= IMAGE ================= */}

      <div className="w-[50%]">

        <div className="h-[400px] w-[83%] rounded-2xl overflow-hidden relative">

          <img
            src={productImages[currentImage]}
            alt="product"
            className="w-full h-full object-cover"
          />

          {/* Image pagination */}

          <div className="
            absolute
            bottom-5
            left-1/2
            -translate-x-1/2
            flex
            gap-2
            bg-white/80
            px-3
            py-2
            rounded-full
          ">

            {productImages.map((_, index) => (

              <button
                key={index}
                onClick={() => setCurrentImage(index)}
                className={`
                  w-3
                  h-3
                  rounded-full
                  border
                  cursor-pointer
                  transition
                  ${
                    currentImage === index
                      ? "bg-[#7650ff] scale-125"
                      : "bg-white"
                  }
                `}
              />

            ))}

          </div>

        </div>

      </div>


      {/* ================= PRODUCT INFORMATION ================= */}

      <div className="w-[50%]">

        {/* Seller */}

        <div className="text-sm text-gray-500">
          Tech Store
        </div>


        {/* Product name */}

        <h1 className="text-4xl font-bold mt-2">
          Gaming Laptop
        </h1>


        {/* Price */}

        <div className="flex items-center gap-4 mt-5">

          <span className="text-3xl font-bold text-[#7650ff]">
            Rs. 95,000
          </span>

          <span className="text-lg text-gray-500 line-through">
            Rs. 120,000
          </span>

          <span className="text-lg font-bold text-green-600">
            21% OFF
          </span>

        </div>


        {/* Rating */}

        <div className="flex items-center gap-1 mt-5 text-xl">

          <span className="text-yellow-400">★</span>
          <span className="text-yellow-400">★</span>
          <span className="text-yellow-400">★</span>
          <span className="text-yellow-400">★</span>
          <span className="text-gray-300">★</span>

        </div>


        {/* Reviews */}

        <div className="text-sm text-gray-500 mt-1">
          248 reviews
        </div>


        {/* ================= VARIANTS ================= */}

        <div className="
          mt-7
          border-2
          rounded-2xl
          p-5
        ">

          <div className="font-semibold mb-4">
            Available Colors
          </div>

          <div className="flex gap-4">

            {colors.map((color, index) => (

              <button
                key={index}
                onClick={() => setSelectedColor(index)}
                className={`
                  w-10
                  h-10
                  rounded-full
                  ${color}
                  border-2
                  flex
                  items-center
                  justify-center
                  cursor-pointer
                `}
              >

                {selectedColor === index && (
                  <div className="
                    w-5
                    h-5
                    rounded-full
                    bg-white/70
                  " />
                )}

              </button>

            ))}

          </div>

        </div>


        {/* More from category */}

        <div className="mt-5">

          <button className="
            text-[#7650ff]
            underline
            cursor-pointer
          ">
            More with this category →
          </button>

        </div>


        {/* ================= QUANTITY ================= */}

        <div className="mt-7">

          <div className="font-semibold mb-2">
            Quantity
          </div>

          <div className="
            flex
            w-[150px]
            h-[45px]
            border-2
            rounded-xl
            overflow-hidden
          ">

            <button
              onClick={decreaseQuantity}
              className="
                w-12
                hover:bg-gray-100
                cursor-pointer
              "
            >
              −
            </button>

            <input
              type="number"
              value={quantity}
              onChange={handleQuantityChange}
              className="
                w-full
                text-center
                outline-none
              "
            />

            <button
              onClick={increaseQuantity}
              className="
                w-12
                hover:bg-gray-100
                cursor-pointer
              "
            >
              +
            </button>

          </div>

        </div>


        {/* ================= BUTTONS ================= */}

        <div className="flex gap-4 mt-7">

          <button className="
            flex-1
            h-14
            rounded-xl
            border-2
            border-[#7650ff]
            text-[#7650ff]
            font-bold
            hover:bg-[#7650ff]
            hover:text-white
            transition
            cursor-pointer
          ">
            Add to Cart
          </button>

          <button className="
            flex-1
            h-14
            rounded-xl
            bg-[#7650ff]
            text-white
            font-bold
            hover:scale-[1.02]
            transition
            cursor-pointer
          ">
            Buy Now
          </button>

        </div>

      </div>

    </div>
  );
}

export default ProductHero;