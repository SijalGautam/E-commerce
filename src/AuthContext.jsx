import { createContext, useCallback, useContext, useEffect, useState } from "react";

const API = "http://localhost:5000";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  // true while we check a saved token, so protected pages don't flash "logged out"
  const [loading, setLoading] = useState(() => !!localStorage.getItem("token"));

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    console.log("logout called")
  }, []);

  // restore the session on page load
  useEffect(() => {
    const saved = localStorage.getItem("token");
    if (!saved) return;

    fetch(`${API}/auth/me`, { headers: { Authorization: `Bearer ${saved}` } })
      .then((res) => {
        if (!res.ok) throw new Error("Session invalid");
        return res.json();
      })
      .then((data) => setUser(data.user))
      .catch(logout)
      .finally(() => setLoading(false));
  }, [logout]);

  const sendAuth = async (path, body) => {
    const res = await fetch(`${API}/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Something went wrong");

    localStorage.setItem("token", data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const login = (role, email, password) => sendAuth("login", { role, email, password });
  const register = (fields) => sendAuth("register", fields);

  // fetch that adds the token and logs out if the server says it's expired

  //AuthContext.jsx needs two changes. First, authFetch currently forces Content-Type: application/json, which would break the file upload (the browser must set the multipart boundary itself). Second, the context has to expose setUser, so the Profile page can update the user after edits.
  
  const authFetch = useCallback(
  async (url, options = {}) => {
    const headers = { ...options.headers, Authorization: `Bearer ${token}` };
    // let the browser set Content-Type for file uploads
    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) logout();
    return res;
  },
  [token, logout]
);

  return (
    <AuthContext.Provider value={{ user, setUser, token, loading, login, register, logout, authFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);