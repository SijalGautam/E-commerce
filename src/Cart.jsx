import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { getImageUrl } from "./imageUrl.js";

const API = "http://localhost:5000/api/cart";
const money = (value) => `Rs. ${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function Cart() {
  const { user, loading, authFetch } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState({});
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const response = await authFetch(API);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Could not load cart");
    setItems(data);
    setSelected((old) => Object.fromEntries(data.map((item) => [item.cart_item_id, old[item.cart_item_id] ?? true])));
  }, [authFetch]);

  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== "customer") { navigate("/login", { replace: true }); return; }
    refresh().catch((err) => setError(err.message));
  }, [user, loading, navigate, refresh]);

  const groups = useMemo(() => items.reduce((all, item) => {
    (all[item.seller_id] ||= { name: item.store_name, items: [] }).items.push(item);
    return all;
  }, {}), [items]);
  const allSelected = items.length > 0 && items.every((item) => selected[item.cart_item_id]);
  const subtotal = items.reduce((sum, item) => selected[item.cart_item_id] ? sum + Number(item.price) * (1 - Number(item.discount_percent || 0) / 100) * item.quantity : sum, 0);

  const updateQuantity = async (item, quantity) => {
    try {
      const response = await authFetch(`${API}/items/${item.cart_item_id}`, { method: "PATCH", body: JSON.stringify({ quantity }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message);
      await refresh(); setError("");
    } catch (err) { setError(err.message); }
  };
  const remove = async (item) => {
    try {
      const response = await authFetch(`${API}/items/${item.cart_item_id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not remove item");
      await refresh(); setError("");
    } catch (err) { setError(err.message); }
  };

  if (loading || !user) return <div className="mt-40 text-center">Loading cart…</div>;

  return <main className="mx-auto max-w-5xl px-5 pt-40 pb-36">
    <h1 className="mb-8 text-3xl font-bold">Shopping cart</h1>
    {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
    {!items.length ? <section className="rounded-2xl bg-white p-12 text-center shadow"><p className="text-xl">Your cart is empty</p><Link className="mt-5 inline-block text-[#7650ff] underline" to="/home">Continue shopping</Link></section> :
      <div className="space-y-6">{Object.entries(groups).map(([seller, group]) => {
        const shopSelected = group.items.every((item) => selected[item.cart_item_id]);
        return <section key={seller} className="overflow-hidden rounded-2xl border bg-white">
        <div className="flex items-center gap-3 border-b bg-[#f4efff] px-6 py-4">
          <input aria-label={`Select all products from ${group.name}`} type="checkbox" className="h-5 w-5 accent-[#7650ff]" checked={shopSelected} onChange={(e) => setSelected((current) => ({ ...current, ...Object.fromEntries(group.items.map((item) => [item.cart_item_id, e.target.checked])) }))} />
          <Link to={`/search?seller=${seller}`} className="text-xl font-semibold hover:text-[#7650ff]">{group.name}</Link>
        </div>
        {group.items.map((item) => {
          const price = Number(item.price) * (1 - Number(item.discount_percent || 0) / 100);
          return <article key={item.cart_item_id} className="flex items-center gap-4 border-b p-5 last:border-0">
            <input aria-label={`Select ${item.name}`} type="checkbox" className="h-5 w-5 accent-[#7650ff]" checked={!!selected[item.cart_item_id]} onChange={(e) => setSelected({ ...selected, [item.cart_item_id]: e.target.checked })} />
            <Link to={`/product/${item.product_id}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">{item.image_url && <img src={getImageUrl(item.image_url)} alt={item.name} className="h-full w-full object-cover" />}</Link>
            <div className="min-w-0 flex-1"><Link to={`/product/${item.product_id}`} className="font-semibold hover:text-[#7650ff]">{item.name}</Link><div className="mt-2 font-bold text-[#7650ff]">{money(price)}</div></div>
            <div className="flex items-center gap-3"><button aria-label="Decrease quantity" disabled={item.quantity <= 1} onClick={() => updateQuantity(item, item.quantity - 1)} className="h-9 w-9 rounded border disabled:opacity-40">−</button><span>{item.quantity}</span><button aria-label="Increase quantity" disabled={item.quantity >= item.stock_quantity} onClick={() => updateQuantity(item, item.quantity + 1)} className="h-9 w-9 rounded border disabled:opacity-40">+</button></div>
            <button onClick={() => remove(item)} className="ml-2 text-sm text-red-600 underline">Remove</button>
          </article>;
        })}
      </section>})}</div>}
    <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-white/95 shadow-[0_-4px_18px_rgba(0,0,0,.12)] backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
        <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#7650ff]" checked={allSelected} disabled={!items.length} onChange={(e) => setSelected(Object.fromEntries(items.map((item) => [item.cart_item_id, e.target.checked])))} />Select all</label>
        <div className="ml-auto text-right"><div className="text-sm text-gray-500">Subtotal</div><div className="text-xl font-bold">{money(subtotal)}</div></div>
        <button disabled={!items.some((item) => selected[item.cart_item_id])} onClick={() => setError("Checkout is not available yet.")} className="rounded-xl bg-[#7650ff] px-8 py-3 font-semibold text-white disabled:opacity-40">Checkout</button>
      </div>
    </div>
  </main>;
}
