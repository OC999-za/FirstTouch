import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/useAuth";

/**
 * Route guard — checks authentication and role access.
 */
export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { currentUser } = useAuth();

  // Fallback to localStorage if context hasn't updated yet
  const user =
    currentUser || JSON.parse(localStorage.getItem("firsttouch_user"));

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Normalize role to lowercase for comparison
  const userRole = user.role?.toLowerCase();
  const normalizedAllowedRoles = allowedRoles.map((role) => role.toLowerCase());

  if (
    normalizedAllowedRoles.length > 0 &&
    !normalizedAllowedRoles.includes(userRole)
  ) {
    console.log(`Access denied: ${userRole} not in ${normalizedAllowedRoles}`);
    return <Navigate to="/login" replace />;
  }

  return children;
}
