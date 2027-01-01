import { useState } from "react";
import { useAuth } from "./AuthContext.jsx";
import { getImageUrl } from "./imageUrl.js";

const API = "http://localhost:5000/api/orders";
const STATUS = { pending: "Pending response", confirmed: "To ship", shipping: "Product shipping", shipped: "To receive", received: "To pay", paid: "Paid", cancelled: "Cancelled", returned: "Returned" };
const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const dateTime = (value) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function OrderDetailsModal({ order, onClose, onUpdated }) {
  const { user, authFetch } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!order) return null;

  const actions = [];
  if (user?.role === "seller") {
    if (order.status === "pending") actions.push(["confirm", "Confirm order", "primary"]);
    if (order.status === "confirmed") actions.push(["shipping", "Product Shipping", "primary"]);
    if (order.status === "shipping") actions.push(["delivered", "Delivered", "primary"]);
    if (order.status === "received") actions.push(["payment_received", "Payment Received", "primary"]);
  } else if (user?.role === "customer" && order.status === "shipped") {
    actions.push(["received", "Received", "primary"]);
  }
  if (["pending", "confirmed", "shipping"].includes(order.status)) actions.push(["cancel", "Cancel order", "danger"]);

  async function update(action, label) {
    if (action === "cancel" && !window.confirm("Cancel this order? It will remain in your order history.")) return;
    setBusy(true); setError("");
    try {
      const response = await authFetch(`${API}/${order.order_id}/status`, { method: "PATCH", body: JSON.stringify({ action }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Could not ${label.toLowerCase()}`);
      await onUpdated();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="order-modal-title" className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-8">
      <div className="flex items-start justify-between gap-4 border-b pb-4">
        <div><p className="text-sm text-gray-500">Order #{order.order_id}</p><h2 id="order-modal-title" className="mt-1 text-2xl font-bold">Order details</h2><p className="mt-1 text-sm text-gray-500">Placed {dateTime(order.order_date)}</p></div>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg border px-3 py-1 text-2xl leading-7">×</button>
      </div>
      <div className="my-5 flex flex-wrap gap-3 text-sm">
        <span className="rounded-full bg-violet-50 px-3 py-1 font-semibold text-violet-800">{STATUS[order.status] || order.status}</span>
        <span className="rounded-full bg-gray-100 px-3 py-1">Payment: {order.payment_status || "pending"}</span>
        {order.paid_at && <span className="text-gray-500">Paid {dateTime(order.paid_at)}</span>}
      </div>
      <div className="divide-y rounded-xl border">
        {(order.items || []).map((item) => <div key={item.order_item_id} className="flex gap-4 p-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">{item.image_url && <img src={getImageUrl(item.image_url)} alt={item.name} className="h-full w-full object-cover" />}</div>
          <div className="min-w-0 flex-1"><h3 className="font-semibold">{item.name}</h3><p className="text-sm text-gray-500">{item.store_name} · Qty {item.quantity}{item.category_name ? ` · ${item.category_name}` : ""}</p><p className="text-sm text-gray-500">Variations: {item.variations || "None"}</p><p className="mt-2 font-semibold text-[#7650ff]">{money(item.subtotal)} <span className="font-normal text-gray-500">({money(item.unit_price)} each)</span></p></div>
        </div>)}
      </div>
      <div className="mt-5 grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
        <div><h3 className="font-semibold">{user?.role === "seller" ? "Customer" : "Deliver to"}</h3><p className="mt-1 text-sm">{order.shipping_name} · {order.shipping_phone}</p><p className="text-sm text-gray-600">{[order.shipping_address, order.shipping_city, order.shipping_province].filter(Boolean).join(", ")}</p>{user?.role === "seller" && <p className="mt-1 text-sm text-gray-500">Account: {order.customer_name}</p>}</div>
        <div><h3 className="font-semibold">Order total</h3><p className="mt-1 text-xl font-bold">{money(order.total_amount)}</p><p className="text-sm text-gray-500">Subtotal {money(order.subtotal)} · Discount {money(order.discount_amount)} · Shipping {money(order.shipping_cost)}</p><p className="mt-1 text-sm text-gray-500">Payment method: {order.payment_method || "—"}</p></div>
      </div>
      <div className="mt-6"><h3 className="mb-3 font-semibold">Status history</h3>
        {!order.history?.length ? <p className="text-sm text-gray-500">No status updates recorded.</p> : <ol className="space-y-3 border-l-2 border-violet-200 pl-4">{order.history.map((entry, index) => <li key={`${entry.changed_at}-${index}`} className="relative"><span className="absolute -left-[22px] top-1 h-3 w-3 rounded-full bg-[#7650ff]"/><p className="font-medium">{entry.previous_status ? `${STATUS[entry.previous_status] || entry.previous_status} → ` : "Order created · "}{STATUS[entry.new_status] || entry.new_status}</p><p className="text-sm text-gray-500">{dateTime(entry.changed_at)} · {entry.actor_name} ({entry.actor_role})</p></li>)}</ol>}
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        {actions.map(([action, label, kind]) => <button key={action} type="button" disabled={busy} onClick={() => update(action, label)} className={`rounded-xl px-5 py-3 font-semibold disabled:opacity-50 ${kind === "danger" ? "border border-red-300 text-red-600 hover:bg-red-50" : "bg-[#7650ff] text-white hover:bg-[#5b3bd0]"}`}>{busy ? "Updating…" : label}</button>)}
        {actions.length === 0 && <button type="button" onClick={onClose} className="rounded-xl border px-5 py-3 font-semibold">Close</button>}
      </div>
    </section>
  </div>;
}
