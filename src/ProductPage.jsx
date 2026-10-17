import ProductHero from "./productHero.jsx";
import RelatedProducts from "./relatedProduct.jsx";
import ProductDetails from "./ProductDetails.jsx";
import StoreProducts from "./StoreProducts.jsx";

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

function ProductPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {

    let isCurrent = true;

    setLoading(true);
    fetch(`http://localhost:5000/product/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Product not found");
        return res.json();
      })
      .then((data) => setProduct(data))
      .catch((err) => setError(err.message))
      .finally(() => {
      if (isCurrent) {
        setLoading(false);
      }
    });

       return () => {
    isCurrent = false; // Marks this fetch as outdated when id changes
  };

  }, [id]);

  if (loading) return <div className="mt-40 text-center">Loading...</div>;
  if (error) return <div className="mt-40 text-center">{error}</div>;

  return (
    <div className="mx-[112px] my-14">
      <ProductHero product={product} />
      <RelatedProducts categoryId={product.category_id} currentId={product.product_id} />
      <ProductDetails product={product} />
      <StoreProducts sellerId={product.seller_id} currentId={product.product_id} storeName={product.store_name}/>
    </div>
  );
}

export default ProductPage;