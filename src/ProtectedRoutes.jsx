import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="mt-40 text-center">Loading...</div>;

  // not logged in -> login page, and come back here afterwards
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  // logged in, wrong role
  if (roles && !roles.includes(user.role)) return <Navigate to="/home" replace />;

  return children;
}

export default ProtectedRoute;