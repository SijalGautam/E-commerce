import ProductHero from "./productHero.jsx";
import RelatedProducts from "./relatedProduct.jsx";
import ProductDetails from "./ProductDetails.jsx";
import StoreProducts from "./StoreProducts.jsx";

function ProductPage() {
  return (
    <div className="mx-[112px] my-14">

      <ProductHero />

      <RelatedProducts />

      <ProductDetails />

      <StoreProducts />

    </div>
  );
}

export default ProductPage;