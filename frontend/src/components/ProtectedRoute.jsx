import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function FullPageSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>
  );
}

/** Redirects to /login when there is no authenticated user, or to the user's home if role is restricted. */
export default function ProtectedRoute({ children, roles }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user?.role)) {
    return <Navigate to={user?.role === 'HOSTEL_OWNER' ? '/owner' : '/dashboard'} replace />;
  }
  return children;
}

/** Sends already logged-in users away from /login and /register. */
export function PublicOnlyRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return <FullPageSpinner />;
  if (isAuthenticated) {
    return <Navigate to={user?.role === 'HOSTEL_OWNER' ? '/owner' : '/dashboard'} replace />;
  }
  return children;
}
