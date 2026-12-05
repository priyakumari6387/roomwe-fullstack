import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute, { PublicOnlyRoute } from './components/ProtectedRoute';
import Home          from './pages/Home';
import Login         from './pages/Login';
import Register      from './pages/Register';
import Dashboard     from './pages/Dashboard';
import FindRoommates from './pages/FindRoommates';
import Hostels       from './pages/Hostels';
import HostelDetails from './pages/HostelDetails';
import Profile       from './pages/Profile';
import Matches       from './pages/Matches';
import Chat          from './pages/Chat';
import Notifications from './pages/Notifications';
import Settings      from './pages/Settings';
import InfoPage      from './pages/InfoPage';
import OwnerDashboard from './pages/OwnerDashboard';

const Private = ({ children, roles }) => <ProtectedRoute roles={roles}>{children}</ProtectedRoute>;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/"         element={<Home />} />
          <Route path="/login"    element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
          <Route path="/register" element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />
          <Route path="/signup"   element={<Navigate to="/register" replace />} />

          {/* Info & legal pages */}
          <Route path="/about"   element={<InfoPage pageKey="about" />} />
          <Route path="/careers" element={<InfoPage pageKey="careers" />} />
          <Route path="/blog"    element={<InfoPage pageKey="blog" />} />
          <Route path="/press"   element={<InfoPage pageKey="press" />} />
          <Route path="/help"    element={<InfoPage pageKey="help" />} />
          <Route path="/safety"  element={<InfoPage pageKey="safety" />} />
          <Route path="/contact" element={<InfoPage pageKey="contact" />} />
          <Route path="/privacy" element={<InfoPage pageKey="privacy" />} />
          <Route path="/terms"   element={<InfoPage pageKey="terms" />} />
          <Route path="/cookies" element={<InfoPage pageKey="cookies" />} />

          {/* Hostel details are public (discoverable from the landing page) */}
          <Route path="/hostels/:id" element={<HostelDetails />} />

          {/* Authenticated routes */}
          <Route path="/dashboard"     element={<Private roles={['STUDENT']}><Dashboard /></Private>} />
          <Route path="/roommates"     element={<Private roles={['STUDENT']}><FindRoommates /></Private>} />
          <Route path="/hostels"       element={<Private><Hostels /></Private>} />
          <Route path="/profile"       element={<Private roles={['STUDENT']}><Profile /></Private>} />
          <Route path="/matches"       element={<Private roles={['STUDENT']}><Matches /></Private>} />
          <Route path="/chat"          element={<Private roles={['STUDENT']}><Chat /></Private>} />
          <Route path="/owner"         element={<Private roles={['HOSTEL_OWNER', 'ADMIN']}><OwnerDashboard /></Private>} />
          <Route path="/notifications" element={<Private><Notifications /></Private>} />
          <Route path="/settings"      element={<Private><Settings /></Private>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
