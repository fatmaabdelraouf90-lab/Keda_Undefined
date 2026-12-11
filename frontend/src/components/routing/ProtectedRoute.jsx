import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const role = user?.role?.toUpperCase();
  const allowed = allowedRoles?.map((r) => r.toUpperCase());

  if (allowed && !allowed.includes(role)) {
    return <Navigate to={role ? `/${role.toLowerCase()}` : '/login'} replace />;
  }

  return <Outlet />;
}