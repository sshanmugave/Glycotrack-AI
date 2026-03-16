// ============================================
// GlycoTrack AI - Doctor Notifications Page
// View and manage alerts
// ============================================

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { notificationService } from '../services/notificationService';
import { formatDate, formatTime } from '../utils/helpers';

export default function DoctorNotifications() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const res = await notificationService.getDoctorNotifications();
      setNotifications(res.data);
    } catch {
      toast.error('Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch {
      toast.error('Failed to update notification.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-full items-center justify-center">
          <LoadingSpinner size="lg" text="Loading notifications..." />
        </div>
      </DashboardLayout>
    );
  }

  const unread = notifications.filter((n) => !n.read);
  const read = notifications.filter((n) => n.read);

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/doctor')}
            className="rounded-xl bg-gray-100 p-2 text-gray-600 hover:bg-gray-200 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
            <p className="text-sm text-gray-500">{unread.length} unread alerts</p>
          </div>
        </div>

        {/* Unread Notifications */}
        {unread.length > 0 && (
          <div className="rounded-2xl bg-red-50 p-6 ring-1 ring-red-100">
            <h2 className="mb-4 text-base font-semibold text-red-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Unread Alerts ({unread.length})
            </h2>
            <div className="space-y-3">
              {unread.map((n) => (
                <div key={n.id} className="flex items-start justify-between gap-3 rounded-xl bg-white p-4 ring-1 ring-red-100 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-full ${
                      n.type === 'critical-high' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'
                    }`}>
                      {n.type === 'critical-high' ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{n.message}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        {formatDate(n.createdAt)} at {formatTime(n.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate(`/doctor/patient/${n.patientId}`)}
                      className="rounded-lg bg-blue-100 p-1.5 text-blue-600 hover:bg-blue-200 transition-colors"
                      title="View Patient"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleMarkRead(n.id)}
                      className="rounded-lg bg-green-100 p-1.5 text-green-600 hover:bg-green-200 transition-colors"
                      title="Mark as Read"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Read / History */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100">
          <h2 className="mb-4 text-base font-semibold text-gray-900 flex items-center gap-2">
            <Bell className="h-5 w-5 text-gray-400" />
            {read.length > 0 ? `History (${read.length})` : 'All Notifications'}
          </h2>
          {notifications.length === 0 ? (
            <div className="py-12 text-center">
              <Bell className="mx-auto h-12 w-12 text-gray-200" />
              <p className="mt-3 text-sm text-gray-400">No notifications yet.</p>
              <p className="text-xs text-gray-300">Critical glucose alerts from your patients will appear here.</p>
            </div>
          ) : read.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No read notifications.</p>
          ) : (
            <div className="space-y-2">
              {read.map((n) => (
                <div key={n.id} className="flex items-start gap-3 rounded-xl bg-gray-50 p-3 opacity-75">
                  <div className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full ${
                    n.type === 'critical-high' ? 'bg-red-50 text-red-400' : 'bg-yellow-50 text-yellow-400'
                  }`}>
                    {n.type === 'critical-high' ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">{n.message}</p>
                    <p className="mt-0.5 text-xs text-gray-400">{formatDate(n.createdAt)} at {formatTime(n.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
