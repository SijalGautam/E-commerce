import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { getImageUrl } from "./imageUrl.js";

const API = "http://localhost:5000/api/seller-shop";
const priceText = (value) => `Rs. ${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function SellerShop() {
  const { user, loading, authFetch } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sort, setSort] = useState("newest");
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "", price: "", discount_percent: "0", category_id: "", stock_quantity: "1" });
  const [images, setImages] = useState([]);
  const [primaryImage, setPrimaryImage] = useState(0);
  const [specs, setSpecs] = useState([{ group: "General", name: "", value: "" }]);

  const refresh = useCallback(async () => {
    const [p, c] = await Promise.all([authFetch(API), authFetch(`${API}/categories`)]);
    const [productData, categoryData] = await Promise.all([p.json(), c.json()]);
    if (!p.ok || !c.ok) throw new Error("Could not load shop");
    setProducts(productData); setCategories(categoryData);
  }, [authFetch]);
  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== "seller") { navigate("/login", { replace: true }); return; }
    refresh().catch((e) => setError(e.message));
  }, [loading, user, navigate, refresh]);

  const shown = useMemo(() => products.filter((p) => filter === "all" || (filter === "discounted" ? Number(p.discount_percent) > 0 : Number(p.stock_quantity) > 0)).sort((a, b) => sort === "price_low" ? Number(a.price) * (1 - Number(a.discount_percent) / 100) - Number(b.price) * (1 - Number(b.discount_percent) / 100) : sort === "price_high" ? Number(b.price) * (1 - Number(b.discount_percent) / 100) - Number(a.price) * (1 - Number(a.discount_percent) / 100) : new Date(b.created_at) - new Date(a.created_at)), [products, filter, sort]);

  const addProduct = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => body.append(key, value));
      body.append("specs", JSON.stringify(specs));
      const files = images.filter((image) => image.file);
      files.forEach((image) => body.append("images", image.file));
      const imageOrder = images.map((image) => image.file ? { type: "file", index: files.indexOf(image) } : { type: "existing", url: image.url });
      body.append("image_order", JSON.stringify(imageOrder));
      body.append("primary_image_index", String(primaryImage));
      const response = await authFetch(`${API}/products${editingId ? `/${editingId}` : ""}`, { method: editingId ? "PUT" : "POST", body });
      const data = await response.json(); if (!response.ok) throw new Error(data.message || "Could not create product");
      setOpen(false); setEditingId(null); setForm({ name: "", description: "", price: "", discount_percent: "0", category_id: "", stock_quantity: "1" }); setImages([]); setPrimaryImage(0); setSpecs([{ group: "General", name: "", value: "" }]); await refresh();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const deleteProduct = async () => {
    if (!editingId || !window.confirm("Delete this product? This cannot be undone.")) return;
    setBusy(true); setError("");
    try {
      const response = await authFetch(`${API}/products/${editingId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not delete product");
      setOpen(false); setEditingId(null); setImages([]); setPrimaryImage(0);
      await refresh();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const openEdit = async (productId) => {
    setError("");
    try {
      const [productResponse, specsResponse] = await Promise.all([fetch(`http://localhost:5000/product/${productId}`), fetch(`http://localhost:5000/product/${productId}/specs`)]);
      const product = await productResponse.json();
      const productSpecs = await specsResponse.json();
      if (!productResponse.ok || !specsResponse.ok || product.seller_id !== user.id) throw new Error("Could not load this product");
      setForm({ name: product.name || "", description: product.description || "", price: String(product.price ?? ""), discount_percent: String(product.discount_percent ?? 0), category_id: String(product.category_id ?? ""), stock_quantity: String(product.stock_quantity ?? 0) });
      setImages((product.images || []).map((image) => ({ url: image.image_url, name: image.image_url.split("/").pop(), primary: image.is_primary })));
      setPrimaryImage(Math.max(0, (product.images || []).findIndex((image) => image.is_primary)));
      setSpecs(productSpecs.length ? productSpecs.map((spec) => ({ group: spec.spec_group, name: spec.spec_name, value: spec.spec_value })) : [{ group: "General", name: "", value: "" }]);
      setEditingId(productId); setOpen(true);
    } catch (e) { setError(e.message); }
  };

  if (loading || !user) return <div className="mt-40 text-center">Loading shop…</div>;
  return <main className="mx-[112px] my-14 mt-40 min-h-screen">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-3xl font-bold">{user.store_name || "My Shop"}</h1><p className="mt-2 text-gray-500">Manage your products</p></div><div className="flex gap-3">
      <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border-2 border-[#7650ff] px-4 py-2"><option value="newest">Sort: Newest</option><option value="price_low">Price: Low to High</option><option value="price_high">Price: High to Low</option></select>
      <select aria-label="Filter products" value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-xl border-2 border-[#7650ff] px-4 py-2"><option value="all">Filter: All</option><option value="discounted">Discounted</option><option value="in_stock">In stock</option></select>
      <button onClick={() => { setError(""); setEditingId(null); setForm({ name: "", description: "", price: "", discount_percent: "0", category_id: "", stock_quantity: "1" }); setImages([]); setPrimaryImage(0); setSpecs([{ group: "General", name: "", value: "" }]); setOpen(true); }} className="rounded-xl bg-[#7650ff] px-5 py-2 font-semibold text-white">+ Add</button>
    </div></div>


    {error && <p className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}


    {!shown.length ?
    <p className="py-24 text-center text-gray-500">No products yet. Use + Add to list your first product.</p> :

    <div className="mt-10 grid grid-cols-4 gap-6 sm:grid-cols-2 lg:grid-cols-4">

      {shown.map((product) =>

      <button type="button" key={product.product_id} onClick={() => openEdit(product.product_id)} className="group overflow-hidden rounded-2xl bg-neutral-50 p-2 text-left shadow hover:scale-[1.02]">

      <div className="h-[220px] overflow-hidden rounded-2xl bg-neutral-200">
        {product.image_url &&
        <img src={getImageUrl(product.image_url)} alt={product.name} className="h-full w-full object-cover transition group-hover:scale-105" />}</div>

      <div className="p-3">
        <div className="line-clamp-2 font-semibold text-[#7650ff]">
          {product.name}
        </div>

        <div className="mt-2 font-bold">
          {priceText(Number(product.price) * (1 - Number(product.discount_percent || 0) / 100))}
        </div>

        {Number(product.discount_percent) > 0 &&
        <div className="text-sm text-green-600">
          {product.discount_percent}% OFF
        </div>}

        <div className="mt-2 text-sm text-gray-500">
            {product.stock_quantity} in stock · {product.total_sold} sold
        </div>
      </div>
    </button>)}
    </div>}

    {open &&
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <section role="dialog" aria-modal="true" aria-labelledby="add-product-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl

      overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">

        <div className="mb-5 flex items-center justify-between"><h2 id="add-product-title" className="text-2xl font-bold">{editingId ? "Edit product" : "Add a product"}</h2><button type="button" aria-label="Close" onClick={() => setOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-gray-700 hover:bg-gray-300 cursor-pointer">
           <svg
    className="h-5 w-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
  </button></div>
      <form onSubmit={addProduct} className="space-y-4">
        <label className="block">Title<input required maxLength="200" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label>
        <label className="block">Description <span className="text-sm text-gray-500">(one detail per line, shown as product page bullets)</span><textarea rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label>
        <div className="grid grid-cols-2 gap-3"><label>Price<input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label><label>Discount (%)<input type="number" min="0" max="100" step="0.01" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label></div>
        <div className="grid grid-cols-2 gap-3"><label>Category<select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="mt-1 w-full rounded-lg border p-3"><option value="">Choose category</option>{categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}</select></label><label>Stock<input required type="number" min="0" step="1" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label></div>

        <div className="rounded-md bg-gray-100 p-3">
          <label className="block cursor-pointer font-medium ">Product pictures <span className="text-sm text-gray-500">(JPG, PNG or WEBP; choose the primary image below)</span> <div>Click to choose files</div>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => {
              const newFiles = Array.from(e.target.files || []).map((file) => ({ file, name: file.name }));
              if (newFiles.length) setImages((previous) => [...previous, ...newFiles]);
              e.target.value = "";
            }} className="mt-2 block w-full cursor-pointer sr-only" />
          </label>
          {images.length > 0 && <ul aria-label="Selected product pictures" className="mt-3 space-y-2">
            {images.map((image, index) => <li key={`${image.name}-${image.file?.lastModified || image.url}-${index}`} className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 text-sm">
              <label className="flex min-w-0 cursor-pointer items-center gap-2"><input type="radio" name="primary-image" checked={primaryImage === index} onChange={() => setPrimaryImage(index)} className="accent-[#7650ff]" /><span className="min-w-0 truncate">{index + 1}. {image.name}{image.file && <span className="text-gray-500"> ({(image.file.size / 1024).toFixed(0)} KB)</span>}{primaryImage === index && <span className="ml-2 font-semibold text-[#7650ff]">Primary</span>}</span></label>
              <button type="button" aria-label={`Remove ${image.name}`} onClick={() => { setImages((previous) => previous.filter((_, i) => i !== index)); setPrimaryImage((current) => current === index ? Math.max(0, index - 1) : current > index ? current - 1 : current); }} className="shrink-0 text-red-600 hover:underline">Remove</button>
            </li>)}
          </ul>}
        </div>

        <div><div className="mb-2 flex items-center justify-between font-semibold">Specifications<button type="button" onClick={() => setSpecs([...specs, { group: "General", name: "", value: "" }])} className="text-sm text-[#7650ff]">+ Add row</button></div>{specs.map((spec, i) => <div key={i} className="mb-2 grid grid-cols-[1fr_1fr_1fr_auto] gap-2"><input aria-label="Specification group" placeholder="Group" value={spec.group} onChange={(e) => setSpecs(specs.map((s, n) => n === i ? { ...s, group: e.target.value } : s))} className="min-w-0 rounded-lg border p-2"/><input aria-label="Specification name" placeholder="Name" value={spec.name} onChange={(e) => setSpecs(specs.map((s, n) => n === i ? { ...s, name: e.target.value } : s))} className="min-w-0 rounded-lg border p-2"/><input aria-label="Specification value" placeholder="Value" value={spec.value} onChange={(e) => setSpecs(specs.map((s, n) => n === i ? { ...s, value: e.target.value } : s))} className="min-w-0 rounded-lg border p-2"/><button type="button" aria-label="Remove specification" onClick={() => setSpecs(specs.filter((_, n) => n !== i))} className="text-red-600">×</button></div>)}</div>
        <div className="flex justify-end gap-3 pt-2"><button type="button" onClick={() => setOpen(false)} className="rounded-xl border px-5 py-3">Cancel</button><button type="submit" disabled={busy} className="rounded-xl bg-[#7650ff] px-6 py-3 font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editingId ? "Update product" : "Save product"}</button>{editingId && <button type="button" disabled={busy} onClick={deleteProduct} className="rounded-xl border border-red-600 px-5 py-3 font-semibold text-red-600 disabled:opacity-50">{busy ? "Working…" : "Delete product"}</button>}</div>
      </form>
    </section></div>}
  </main>;
}
