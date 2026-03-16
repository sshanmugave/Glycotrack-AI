// ============================================
// GlycoTrack AI - Main App Component
// Route definitions & protected route guard
// ============================================

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LoadingSpinner from './components/LoadingSpinner';

// Pages — existing
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import GlucoseTracking from './pages/GlucoseTracking';
import MealLogging from './pages/MealLogging';
import MedicationReminder from './pages/MedicationReminder';
import ActivityTracking from './pages/ActivityTracking';
import AIInsights from './pages/AIInsights';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

// Pages — telemedicine (new)
import DoctorDashboard from './pages/DoctorDashboard';
import DoctorPatientView from './pages/DoctorPatientView';
import DoctorAppointments from './pages/DoctorAppointments';
import DoctorNotifications from './pages/DoctorNotifications';
import BookAppointment from './pages/BookAppointment';
import VideoCall from './pages/VideoCall';

/**
 * Protected Route wrapper — redirects to /login if not authenticated.
 */
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingSpinner size="lg" text="Loading GlycoTrack AI..." />
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

/**
 * Public Route wrapper — redirects to / if already authenticated.
 */
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

/**
 * Smart home route — redirects doctors to /doctor, patients to /
 */
function HomeRoute() {
  const { user } = useAuth();
  if (user?.role === 'doctor') return <DoctorDashboard />;
  return <Dashboard />;
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

      {/* Protected routes — existing patient pages */}
      <Route path="/" element={<ProtectedRoute><HomeRoute /></ProtectedRoute>} />
      <Route path="/glucose" element={<ProtectedRoute><GlucoseTracking /></ProtectedRoute>} />
      <Route path="/meals" element={<ProtectedRoute><MealLogging /></ProtectedRoute>} />
      <Route path="/medications" element={<ProtectedRoute><MedicationReminder /></ProtectedRoute>} />
      <Route path="/activity" element={<ProtectedRoute><ActivityTracking /></ProtectedRoute>} />
      <Route path="/insights" element={<ProtectedRoute><AIInsights /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />

      {/* Protected routes — telemedicine (new) */}
      <Route path="/doctor" element={<ProtectedRoute><DoctorDashboard /></ProtectedRoute>} />
      <Route path="/doctor/patient/:patientId" element={<ProtectedRoute><DoctorPatientView /></ProtectedRoute>} />
      <Route path="/doctor/appointments" element={<ProtectedRoute><DoctorAppointments /></ProtectedRoute>} />
      <Route path="/doctor/notifications" element={<ProtectedRoute><DoctorNotifications /></ProtectedRoute>} />
      <Route path="/appointments" element={<ProtectedRoute><BookAppointment /></ProtectedRoute>} />
      <Route path="/video-call/:appointmentId" element={<ProtectedRoute><VideoCall /></ProtectedRoute>} />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
