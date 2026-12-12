import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function RoleHomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? `/${user.role.toLowerCase()}` : '/login'} replace />;
}