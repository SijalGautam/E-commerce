import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "", price: "", discount_percent: "0", category_id: "", stock_quantity: "1" });
  const [images, setImages] = useState([]);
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
      images.forEach((image) => body.append("images", image));
      const response = await authFetch(`${API}/products`, { method: "POST", body });
      const data = await response.json(); if (!response.ok) throw new Error(data.message || "Could not create product");
      setOpen(false); setForm({ name: "", description: "", price: "", discount_percent: "0", category_id: "", stock_quantity: "1" }); setImages([]); setSpecs([{ group: "General", name: "", value: "" }]); await refresh();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  if (loading || !user) return <div className="mt-40 text-center">Loading shop…</div>;
  return <main className="mx-[112px] my-14 mt-40 min-h-screen">
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-3xl font-bold">{user.store_name || "My Shop"}</h1><p className="mt-2 text-gray-500">Manage your products</p></div><div className="flex gap-3">
      <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border-2 border-[#7650ff] px-4 py-2"><option value="newest">Sort: Newest</option><option value="price_low">Price: Low to High</option><option value="price_high">Price: High to Low</option></select>
      <select aria-label="Filter products" value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-xl border-2 border-[#7650ff] px-4 py-2"><option value="all">Filter: All</option><option value="discounted">Discounted</option><option value="in_stock">In stock</option></select>
      <button onClick={() => { setError(""); setOpen(true); }} className="rounded-xl bg-[#7650ff] px-5 py-2 font-semibold text-white">+ Add</button>
    </div></div>
    {error && <p className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
    {!shown.length ? <p className="py-24 text-center text-gray-500">No products yet. Use + Add to list your first product.</p> : <div className="mt-10 grid grid-cols-4 gap-6 sm:grid-cols-2 lg:grid-cols-4">{shown.map((product) => <Link key={product.product_id} to={`/product/${product.product_id}`} className="group overflow-hidden rounded-2xl bg-neutral-50 p-2 shadow hover:scale-[1.02]">
      <div className="h-[220px] overflow-hidden rounded-2xl bg-neutral-200">{product.image_url && <img src={product.image_url} alt={product.name} className="h-full w-full object-cover transition group-hover:scale-105" />}</div><div className="p-3"><div className="line-clamp-2 font-semibold text-[#7650ff]">{product.name}</div><div className="mt-2 font-bold">{priceText(Number(product.price) * (1 - Number(product.discount_percent || 0) / 100))}</div>{Number(product.discount_percent) > 0 && <div className="text-sm text-green-600">{product.discount_percent}% OFF</div>}<div className="mt-2 text-sm text-gray-500">{product.stock_quantity} in stock · {product.total_sold} sold</div></div>
    </Link>)}</div>}

    {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="add-product-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><h2 id="add-product-title" className="text-2xl font-bold">Add a product</h2><button aria-label="Close" onClick={() => setOpen(false)} className="text-2xl">×</button></div>
      <form onSubmit={addProduct} className="space-y-4">
        <label className="block">Title<input required maxLength="200" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label>
        <label className="block">Description <span className="text-sm text-gray-500">(one detail per line, shown as product page bullets)</span><textarea rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label>
        <div className="grid grid-cols-2 gap-3"><label>Price<input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label><label>Discount (%)<input type="number" min="0" max="100" step="0.01" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label></div>
        <div className="grid grid-cols-2 gap-3"><label>Category<select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="mt-1 w-full rounded-lg border p-3"><option value="">Choose category</option>{categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}</select></label><label>Stock<input required type="number" min="0" step="1" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label></div>
        <label className="block">Product pictures <span className="text-sm text-gray-500">(JPG, PNG or WEBP; first picture is the main image)</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setImages(Array.from(e.target.files || []))} className="mt-2 block w-full" /></label>
        <div><div className="mb-2 flex items-center justify-between font-semibold">Specifications<button type="button" onClick={() => setSpecs([...specs, { group: "General", name: "", value: "" }])} className="text-sm text-[#7650ff]">+ Add row</button></div>{specs.map((spec, i) => <div key={i} className="mb-2 grid grid-cols-[1fr_1fr_1fr_auto] gap-2"><input aria-label="Specification group" placeholder="Group" value={spec.group} onChange={(e) => setSpecs(specs.map((s, n) => n === i ? { ...s, group: e.target.value } : s))} className="min-w-0 rounded-lg border p-2"/><input aria-label="Specification name" placeholder="Name" value={spec.name} onChange={(e) => setSpecs(specs.map((s, n) => n === i ? { ...s, name: e.target.value } : s))} className="min-w-0 rounded-lg border p-2"/><input aria-label="Specification value" placeholder="Value" value={spec.value} onChange={(e) => setSpecs(specs.map((s, n) => n === i ? { ...s, value: e.target.value } : s))} className="min-w-0 rounded-lg border p-2"/><button type="button" aria-label="Remove specification" onClick={() => setSpecs(specs.filter((_, n) => n !== i))} className="text-red-600">×</button></div>)}</div>
        <div className="flex justify-end gap-3 pt-2"><button type="button" onClick={() => setOpen(false)} className="rounded-xl border px-5 py-3">Cancel</button><button disabled={busy} className="rounded-xl bg-[#7650ff] px-6 py-3 font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save product"}</button></div>
      </form>
    </section></div>}
  </main>;
}
