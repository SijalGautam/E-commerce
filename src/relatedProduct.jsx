import laptop from "./assets/Laptop.jpg";
import catalogue from "./assets/Catalogue.png";
import cosmetics from "./assets/Cosmetics.webp";

const relatedProducts = [
  {
    id: 1,
    name: "Gaming Mouse",
    price: "Rs. 2,500",
    oldPrice: "Rs. 3,500",
    image: laptop,
  },
  {
    id: 2,
    name: "Gaming Keyboard",
    price: "Rs. 4,500",
    oldPrice: "Rs. 6,000",
    image: catalogue,
  },
  {
    id: 3,
    name: "Gaming Headset",
    price: "Rs. 3,200",
    oldPrice: "Rs. 4,500",
    image: cosmetics,
  },
];

function RelatedProducts() {
  return (
    <div className="my-12">

         <div className="flex justify-between items-center mb-8">

        <h2 className="text-2xl font-bold">
          People Also Like
         
        </h2>

        <button className="
          text-[#7650ff]
          font-semibold
          cursor-pointer
        ">
          View All →
        </button>

      </div>
      <div className="grid grid-cols-3 gap-6">

        {relatedProducts.map((product) => (

          <div
            key={product.id}
            className="
              flex
              gap-4
              p-4
              rounded-2xl
              border
              shadow-sm
              cursor-pointer
              hover:shadow-lg
              transition
            "
          >

            {/* Image */}

            <div className="w-[120px] h-[120px] rounded-xl overflow-hidden">

              <img
                src={product.image}
                alt={product.name}
                className="w-full h-full object-cover"
              />

            </div>


            {/* Information */}

            <div className="flex flex-col justify-center">

              <div className="font-semibold">
                {product.name}
              </div>

              <div className="font-bold text-[#7650ff] mt-2">
                {product.price}
              </div>

              <div className="text-sm text-gray-500 line-through">
                {product.oldPrice}
              </div>

            </div>

          </div>

        ))}

      </div>

    </div>
  );
}

export default RelatedProducts;