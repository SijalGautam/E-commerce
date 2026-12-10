import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

function Auth({ mode }) {
  const isLogin = mode === "login";
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/home" ;


  const [role, setRole] = useState("customer");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", store_name: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      console.log("submit login");
      if (isLogin) await login(role, form.email, form.password);
      else await register({ role, ...form });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const input = "w-full border-2 rounded-xl px-4 py-3 outline-none focus:border-[#7650ff]";

  return (
    <div className="mx-auto mt-48 mb-20 w-[440px] border-2 rounded-2xl p-8">
      <h1 className="text-3xl font-bold mb-6">{isLogin ? "Log in" : "Create account"}</h1>

      {/* role toggle */}
      <div className="flex border-2 border-[#7650ff] rounded-xl overflow-hidden mb-6">
        {["customer", "seller"].map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={`flex-1 py-2 font-semibold capitalize cursor-pointer ${
              role === r ? "bg-[#7650ff] text-white" : "text-[#7650ff]"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {!isLogin && (
          <input className={input} placeholder="Full name" value={form.name} onChange={set("name")} required />
        )}

        {!isLogin && role === "seller" && (
          <input className={input} placeholder="Store name" value={form.store_name} onChange={set("store_name")} required />
        )}

        <input className={input} type="email" placeholder="Email" value={form.email} onChange={set("email")} required />

        {!isLogin && (
          <input className={input} placeholder="Phone (optional)" value={form.phone} onChange={set("phone")} />
        )}

        <input
          className={input}
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={set("password")}
          minLength={isLogin ? undefined : 8}
          required
        />

        {error && <div className="text-red-500 text-sm">{error}</div>}

        <button
          type="submit"
          disabled={submitting}
          className="h-12 rounded-xl bg-[#7650ff] text-white font-bold cursor-pointer disabled:opacity-50"
        >
          {submitting ? "Please wait..." : isLogin ? "Log in" : "Sign up"}
        </button>
      </form>

      <div className="mt-6 text-sm text-center text-gray-600">
        {isLogin ? (
          <>No account? <Link to="/register" state={location.state} className="text-[#7650ff] underline">Sign up</Link></>
        ) : (
          <>Already registered? <Link to="/login" state={location.state} className="text-[#7650ff] underline">Log in</Link></>
        )}
      </div>
    </div>
  );
}

export default Auth;