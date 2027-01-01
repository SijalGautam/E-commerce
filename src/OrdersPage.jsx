import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { getImageUrl } from "./imageUrl.js";
import OrderDetailsModal from "./OrderDetailsModal.jsx";

const API = "http://localhost:5000/api/orders";
const CUSTOMER_FILTERS = [["all", "All Orders"], ["to_ship", "To Ship"], ["to_receive", "To Receive"], ["to_pay", "To Pay"], ["to_review", "To Review"], ["paid", "Paid"], ["returns", "Returns & Cancellations"]];

const SELLER_FILTERS = [["all", "All Orders"], ["to_respond", "To Respond"], ["to_deliver", "To Deliver"], ["delivering", "Delivering"], ["delivered", "Delivered"], ["yet_to_pay", "Yet to Pay"], ["paid", "Paid"], ["returns", "Returns & Cancellations"]];

const STATUS = { pending: "Pending response", confirmed: "To ship", shipping: "Product shipping", shipped: "To receive", received: "To pay", paid: "Paid", cancelled: "Cancelled", returned: "Returned" };

const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const dateTime = (value) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function OrdersPage() {
  const { user, loading, authFetch } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = user?.role === "seller" ? SELLER_FILTERS : CUSTOMER_FILTERS;
  const requested = searchParams.get("status") || "all";
  const status = filters.some(([key]) => key === requested) ? requested : "all";
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("newest");
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const selected = orders.find((order) => order.order_id === selectedOrderId) || null;

  const refresh = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const query = new URLSearchParams({ status, sort, ...(category ? { category } : {}) });
      const response = await authFetch(`${API}?${query}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not load orders");
      setOrders(data);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }, [authFetch, status, sort, category]);

  useEffect(() => {
    if (!user) return;
    const firstLoad = window.setTimeout(refresh, 0);
    authFetch(`${API}/categories`).then((response) => response.ok ? response.json() : []).then(setCategories).catch(() => {});
    const interval = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => { window.clearTimeout(firstLoad); window.clearInterval(interval); window.removeEventListener("focus", refresh); };
  }, [user, refresh, authFetch]);

  if (loading || !user) return <main className="mx-auto max-w-6xl px-5 pt-40 text-center">Loading orders…</main>;
  const activeLabel = filters.find(([key]) => key === status)?.[1] || "All Orders";

  return <main className="mx-auto max-w-6xl px-5 pb-16 pt-36 sm:pt-40">
    <header className="mb-7">
      <p className="text-sm font-semibold uppercase tracking-wide text-[#7650ff]">
        {user.role} account
      </p>
      
      <h1 className="mt-1 text-3xl font-bold">Orders</h1>
      
      <p className="mt-2 text-gray-600">View order updates and details. Orders remain in All Orders throughout their lifecycle.</p>
    
    </header>

    <nav aria-label="Order filters" className="mb-5 flex gap-2 overflow-x-auto border-b pb-2">
      {filters.map(
        ([key, label]) => <button key={key} type="button" 
        onClick={() => { setSearchParams(key === "all" ? {} : { status: key }); 
        setSelectedOrderId(null); }} 
        className={`shrink-0 rounded-t-lg px-4 py-3 font-semibold 
        ${status === key ? "border-b-4 border-[#7650ff] text-[#7650ff]" : "text-gray-600 hover:bg-violet-50"}`}>{label}</button>)}
    </nav>

    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">
        {activeLabel} 
        <span className="text-sm font-normal text-gray-500">
          ({orders.length})
        </span>
      </h2>
      
      <div className="flex gap-3">
        <select aria-label="Filter orders by category" value={category} 
        onChange={(event) => setCategory(event.target.value)} 
        className="rounded-xl border px-4 py-2">
          <option value="">All categories</option>
          {categories.map((item) => <option key={item.category_id} value={item.category_id}>{item.name}</option>)}
        </select>
        
        <select aria-label="Sort orders" value={sort} 
        onChange={(event) => setSort(event.target.value)} 
        className="rounded-xl border px-4 py-2"><option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        </select></div></div>


    {error && <div role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">{error}<button type="button" onClick={refresh} className="ml-3 underline">Retry</button></div>}

    {busy ?
     <div className="rounded-2xl border bg-white p-12 text-center text-gray-500">Loading orders…</div> 
     : 
     orders.length === 0 
     ? <div className="rounded-2xl border bg-white p-12 text-center"><p className="text-xl font-semibold">No orders here yet</p><p className="mt-2 text-gray-500">Orders and their status updates will appear here.</p></div>
      : 
      <div className="space-y-4">
        {orders.map(
          (order) => 
          <button type="button" key={order.order_id} 
          onClick={() => setSelectedOrderId(order.order_id)} 
          className="block w-full overflow-hidden rounded-2xl border bg-white text-left shadow-sm transition hover:border-[#7650ff] hover:shadow-md">
      
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-[#f8f6ff] px-5 py-3">
        <div>
          <span className="font-semibold">Order #{order.order_id}</span>
          <span className="ml-3 text-sm text-gray-500">{dateTime(order.order_date)}</span>
          {order.history?.length > 0 && 
          <span className="ml-3 text-xs text-gray-500">Updated {dateTime(order.history.at(-1).changed_at)}</span>}
        </div>
          
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${order.status === "cancelled" ? "bg-red-100 text-red-700" : order.status === "paid" ? "bg-green-100 text-green-700" : "bg-violet-100 text-violet-800"}`}>{STATUS[order.status] || order.status}</span>
          
      </div>

      <div className="divide-y">{(order.items || []).map((item) => <div key={item.order_item_id} className="flex items-center gap-4 p-4 sm:px-5"><div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-100">{item.image_url && <img src={getImageUrl(item.image_url)} alt={item.name} className="h-full w-full object-cover" />}</div><div className="min-w-0 flex-1"><p className="truncate font-semibold">{item.name}</p><p className="mt-1 text-sm text-gray-500">Qty {item.quantity} · {item.store_name}{item.category_name ? ` · ${item.category_name}` : ""}</p></div><p className="font-semibold">{money(item.subtotal)}</p></div>)}</div>

      <div className="flex flex-wrap justify-between gap-2 border-t px-5 py-3 text-sm"><span className="text-gray-500">{user.role === "seller" ? `Customer: ${order.customer_name}` : `Payment: ${order.payment_status || "pending"}`}{order.status === "cancelled" && <span className="ml-2">· Cancelled {dateTime(order.history?.at(-1)?.changed_at || order.order_date)} by {order.history?.at(-1)?.actor_name || "—"}</span>}</span><span className="font-bold">Total {money(order.total_amount)}</span></div>
      
    </button>)}
    </div>}
    {selected && <OrderDetailsModal order={selected} onClose={() => setSelectedOrderId(null)} onUpdated={async () => { setSelectedOrderId(null); await refresh(); }} />}
  </main>;
}
