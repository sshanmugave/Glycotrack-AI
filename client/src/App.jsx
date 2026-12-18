// ============================================
// GlycoTrack AI - Main App Component
// Route definitions & role-based route guards
// ============================================

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LoadingSpinner from './components/LoadingSpinner';

// Public pages
import Login from './pages/Login';
import Register from './pages/Register';

// Patient pages
import Dashboard from './pages/Dashboard';
import GlucoseTracking from './pages/GlucoseTracking';
import MealLogging from './pages/MealLogging';
import MedicationReminder from './pages/MedicationReminder';
import ActivityTracking from './pages/ActivityTracking';
import HealthNotes from './pages/HealthNotes';
import AIInsights from './pages/AIInsights';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import BookAppointment from './pages/BookAppointment';

// Doctor / Telemedicine pages
import DoctorDashboard from './pages/DoctorDashboard';
import DoctorPatientView from './pages/DoctorPatientView';
import DoctorAppointments from './pages/DoctorAppointments';
import DoctorNotifications from './pages/DoctorNotifications';
import VideoCall from './pages/VideoCall';

// Admin page
import AdminDashboard from './pages/AdminDashboard';

function getHomeRoute(role) {
  if (role === 'admin') return '/admin';
  if (role === 'doctor') return '/doctor';
  return '/';
}

/**
 * Role-aware Protected Route wrapper:
 * - Redirects unauthenticated users to /login
 * - Redirects authenticated users visiting unauthorized role pages to their home route
 */
function RoleRoute({ allowedRoles, children }) {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingSpinner size="lg" text="Loading GlycoTrack AI..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={getHomeRoute(user?.role)} replace />;
  }

  return children;
}

/**
 * Public Route wrapper — redirects to role home if already authenticated.
 */
function PublicRoute({ children }) {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={getHomeRoute(user?.role)} replace />;
  }

  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* Patient-only routes */}
      <Route
        path="/"
        element={
          <RoleRoute allowedRoles={['patient']}>
            <Dashboard />
          </RoleRoute>
        }
      />
      <Route
        path="/glucose"
        element={
          <RoleRoute allowedRoles={['patient']}>
            <GlucoseTracking />
          </RoleRoute>
        }
      />
      <Route
        path="/meals"
        element={
          <RoleRoute allowedRoles={['patient']}>
            <MealLogging />
          </RoleRoute>
        }
      />
      <Route
        path="/medications"
        element={
          <RoleRoute allowedRoles={['patient']}>
            <MedicationReminder />
          </RoleRoute>
        }
      />
      <Route
        path="/activity"
        element={
          <RoleRoute allowedRoles={['patient']}>
            <ActivityTracking />
          </RoleRoute>
        }
      />
      <Route
        path="/notes"
        element={
          <RoleRoute allowedRoles={['patient']}>
            <HealthNotes />
          </RoleRoute>
        }
      />
      <Route
        path="/insights"
        element={
          <RoleRoute allowedRoles={['patient']}>
            <AIInsights />
          </RoleRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <RoleRoute allowedRoles={['patient']}>
            <Reports />
          </RoleRoute>
        }
      />
      <Route
        path="/appointments"
        element={
          <RoleRoute allowedRoles={['patient']}>
            <BookAppointment />
          </RoleRoute>
        }
      />

      {/* Doctor-only routes */}
      <Route
        path="/doctor"
        element={
          <RoleRoute allowedRoles={['doctor']}>
            <DoctorDashboard />
          </RoleRoute>
        }
      />
      <Route
        path="/doctor/patient/:patientId"
        element={
          <RoleRoute allowedRoles={['doctor']}>
            <DoctorPatientView />
          </RoleRoute>
        }
      />
      <Route
        path="/doctor/appointments"
        element={
          <RoleRoute allowedRoles={['doctor']}>
            <DoctorAppointments />
          </RoleRoute>
        }
      />
      <Route
        path="/doctor/notifications"
        element={
          <RoleRoute allowedRoles={['doctor']}>
            <DoctorNotifications />
          </RoleRoute>
        }
      />

      {/* Admin-only route */}
      <Route
        path="/admin"
        element={
          <RoleRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </RoleRoute>
        }
      />

      {/* Shared authenticated routes */}
      <Route
        path="/settings"
        element={
          <RoleRoute allowedRoles={['patient', 'doctor', 'admin']}>
            <Settings />
          </RoleRoute>
        }
      />
      <Route
        path="/video-call/:appointmentId"
        element={
          <RoleRoute allowedRoles={['patient', 'doctor']}>
            <VideoCall />
          </RoleRoute>
        }
      />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
