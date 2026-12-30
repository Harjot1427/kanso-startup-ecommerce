import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import { PageLoader } from './Skeletons';

export const ProtectedRoute = ({ children }) => {
  const { user, initializing } = useAuthStore();
  const location = useLocation();

  if (initializing) return <PageLoader />;
  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  return children;
};

export const AdminRoute = ({ children }) => {
  const { user, initializing } = useAuthStore();
  const location = useLocation();

  if (initializing) return <PageLoader />;
  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return children;
};
