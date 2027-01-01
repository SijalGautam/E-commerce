import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

const ORIGIN = "http://localhost:5000";
const API = `${ORIGIN}/api`;

const ROLE_LINKS = {
  customer: [
    { key: "to_pay", label: "To Pay", to: "/orders?status=to_pay" },
    { key: "to_ship", label: "To Ship", to: "/orders?status=to_ship" },
    { key: "to_receive", label: "To Receive", to: "/orders?status=to_receive" },
    { key: "to_review", label: "To Review", to: "/orders?status=to_review" },
    { key: "paid", label: "Paid", to: "/orders?status=paid" },
    { key: "returns", label: "Return & Cancellations", to: "/orders?status=returns" },
  ],
  seller: [
    { key: "to_respond", label: "To Respond", to: "/orders?status=to_respond" },
    { key: "to_deliver", label: "To Deliver", to: "/orders?status=to_deliver" },
    { key: "delivering", label: "Delivering", to: "/orders?status=delivering" },
    { key: "delivered", label: "Delivered", to: "/orders?status=delivered" },
    { key: "yet_to_pay", label: "Yet to Pay", to: "/orders?status=yet_to_pay" },
    { key: "paid", label: "Paid", to: "/orders?status=paid" },
    { key: "returns", label: "Return & Cancellations", to: "/orders?status=returns" },
  ],
};

function Profile() {
  const { user, setUser, authFetch, logout } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [tab, setTab] = useState("profile");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [counts, setCounts] = useState({});

  // numbers for the left-card buttons
  useEffect(() => {
    let cancelled = false;
    authFetch(`${API}/profile/counts`)
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => !cancelled && setCounts(data))
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [authFetch]);

  if (!user) return null;

  const isSeller = user.role === "seller";
  const avatarUrl = user.profile_image ? `${ORIGIN}${user.profile_image}` : null;

  const fields = [
    { key: "name", label: "Full name", type: "text" },
    { key: "email", label: "Email", type: "email" },
    { key: "phone", label: "Phone", type: "text" },
    ...(isSeller ? [{ key: "store_name", label: "Store name", type: "text" }] : []),
  ];

  // ---------- avatar ----------
  const handleAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the user pick the same file again later
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setAvatarError("Image must be under 2 MB");
      return;
    }

    setUploading(true);
    setAvatarError("");

    try {
      const body = new FormData();
      body.append("avatar", file);

      const res = await authFetch(`${API}/profile/avatar`, { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Upload failed");

      setUser(data.user);
    } catch (err) {
      setAvatarError(err.message);
    } finally {
      setUploading(false);
    }
  };

  // ---------- edit profile ----------
  const startEdit = () => {
    setForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      store_name: user.store_name || "",
    });
    setMessage({ type: "", text: "" });
    setEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      const res = await authFetch(`${API}/profile`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update");

      setUser(data.user);
      setEditing(false);
      setMessage({ type: "success", text: "Profile updated" });
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/home");
  };

  const tabClass = (name) =>
    `px-6 py-2 text-xl font-semibold cursor-pointer ${
      tab === name
        ? "text-[#7650ff] border-b-4 border-[#7650ff]"
        : "text-gray-500 border-b-4 border-transparent"
    }`;

  const inputClass = "w-full border-2 rounded-xl px-4 py-2 outline-none focus:border-[#7650ff]";

  return (
    <div className="mx-[112px] my-14 mt-40 flex gap-8 items-start">

      {/* ================= LEFT: CARD ================= */}
      <div className="w-[320px] shrink-0 flex flex-col items-center gap-6 p-6 rounded-2xl bg-neutral-50 shadow-[0px_0px_5px_2px_rgb(0,0,0,0.3)]">

        {/* profile picture */}
        <div className="flex flex-col items-center gap-2">
          <div
            onClick={() => !uploading && fileRef.current?.click()}
            className="relative group w-32 h-32 rounded-full overflow-hidden bg-[#c4afe7] cursor-pointer"
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-5xl font-bold text-[#522E92]">
                {user.name?.[0]?.toUpperCase()}
              </div>
            )}

            {/* edit icon on hover */}
            <div
              className={`absolute inset-0 bg-black/50 flex items-center justify-center text-white transition-opacity ${
                uploading ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              }`}
            >
              {uploading ? (
                <span className="text-sm font-semibold">Uploading...</span>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24"
                     fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              )}
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatar}
              className="hidden"
            />
          </div>

          {avatarError && <div className="text-sm text-red-500 text-center">{avatarError}</div>}
        </div>

        {/* name */}
        <div className="text-center">
          <div className="text-2xl font-bold">{user.name}</div>
          {isSeller && <div className="text-gray-500">{user.store_name}</div>}
          <div className="text-xs uppercase tracking-wide text-[#7650ff] font-semibold mt-1">
            {user.role}
          </div>
        </div>

        {/* All Orders / Messages */}
        <div className="flex gap-3 w-full">
          <button
            onClick={() => navigate("/orders")}
            className="flex-1 py-2 rounded-xl border-2 border-[#7650ff] text-[#7650ff] font-semibold hover:bg-[#7650ff] hover:text-white transition cursor-pointer"
          >
            All Orders
          </button>
          <button
            onClick={() => navigate("/messages")}
            className="flex-1 py-2 rounded-xl border-2 border-[#7650ff] text-[#7650ff] font-semibold hover:bg-[#7650ff] hover:text-white transition cursor-pointer"
          >
            Messages
          </button>
        </div>

        {/* role-specific buttons */}
        <div className="flex flex-col gap-2 w-full">
          {ROLE_LINKS[user.role].map((link) => (
            <button
              key={link.key}
              onClick={() => navigate(link.to)}
              className="flex justify-between items-center px-4 py-3 rounded-xl border hover:bg-gray-100 transition cursor-pointer text-left"
            >
              <span>{link.label}</span>
              {counts[link.key] > 0 && (
                <span className="min-w-6 h-6 px-2 rounded-full bg-[#7650ff] text-white text-sm flex items-center justify-center">
                  {counts[link.key]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ================= RIGHT: FORM ================= */}
      <div className="flex-1 rounded-2xl border-2 p-8">

        <div className="flex gap-2 border-b mb-8">
          <button onClick={() => setTab("profile")} className={tabClass("profile")}>
            Profile
          </button>
          <button onClick={() => setTab("settings")} className={tabClass("settings")}>
            Settings
          </button>
        </div>

        {/* ---------- profile tab ---------- */}
        {tab === "profile" && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">My Profile</h2>

              {!editing && (
                <button
                  onClick={startEdit}
                  className="px-5 py-2 rounded-xl border-2 border-[#7650ff] text-[#7650ff] font-semibold hover:bg-[#7650ff] hover:text-white transition cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>

            {message.text && (
              <div className={`mb-4 text-sm ${message.type === "error" ? "text-red-500" : "text-green-600"}`}>
                {message.text}
              </div>
            )}

            {!editing ? (
              <div className="grid grid-cols-[180px_1fr] gap-y-5">
                {fields.map((f) => (
                  <div key={f.key} className="contents">
                    <div className="font-semibold">{f.label}</div>
                    <div>{user[f.key] || "—"}</div>
                  </div>
                ))}
              </div>
            ) : (
              <form onSubmit={handleSave} className="flex flex-col gap-5">
                {fields.map((f) => (
                  <div key={f.key} className="grid grid-cols-[180px_1fr] items-center">
                    <label className="font-semibold" htmlFor={f.key}>{f.label}</label>
                    <input
                      id={f.key}
                      type={f.type}
                      value={form[f.key] || ""}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      required={f.key !== "phone"}
                      className={inputClass}
                    />
                  </div>
                ))}

                <div className="flex gap-3 justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setMessage({ type: "", text: "" });
                    }}
                    className="px-5 py-2 rounded-xl border-2 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-[#7650ff] text-white font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ---------- settings tab ---------- */}
        {tab === "settings" && (
          <div>
            <h2 className="text-2xl font-bold mb-6">Settings</h2>

            <button
              onClick={handleLogout}
              className="px-6 py-3 rounded-xl border-2 border-red-500 text-red-500 font-semibold hover:bg-red-500 hover:text-white transition cursor-pointer"
            >
              Log Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Profile;
