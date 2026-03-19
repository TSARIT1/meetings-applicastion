import React from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import MeetingRoom from './pages/MeetingRoom';
import AdminConsole from './pages/AdminConsole';
import LandingPage from './pages/LandingPage';

const ProtectedRoute = ({ children }) => {
  const user = localStorage.getItem('user');
  return user ? children : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children }) => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  return user?.role === 'SUPER_ADMIN' ? children : <Navigate to="/dashboard" replace />;
};

const HomeRoute = () => {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  if (!user) {
    return <LandingPage />;
  }
  return <Navigate to={user.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard'} replace />;
};

const LoginRoute = () => {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  if (!user) {
    return <Login />;
  }
  return <Navigate to={user.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard'} replace />;
};

const App = () => (
  <Router>
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route
        path="/dashboard"
        element={(
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        )}
      />
      <Route
        path="/meeting/:meetingCode"
        element={<MeetingRoom />}
      />
      <Route
        path="/admin"
        element={(
          <ProtectedRoute>
            <AdminRoute>
              <AdminConsole />
            </AdminRoute>
          </ProtectedRoute>
        )}
      />
      <Route path="/" element={<HomeRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Router>
);

export default App;
