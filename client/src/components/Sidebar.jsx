// ============================================
// GlycoTrack AI - Sidebar Navigation
// ============================================

import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Droplets,
  UtensilsCrossed,
  Pill,
  Activity,
  Brain,
  FileText,
  Settings,
  LogOut,
  Heart,
  X,
  Users,
  Calendar,
  Bell,
  Stethoscope,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { t } from '../utils/helpers';

// Patient navigation items
const patientNavItems = [
  { path: '/', label: 'dashboard', icon: LayoutDashboard },
  { path: '/glucose', label: 'glucose', icon: Droplets },
  { path: '/meals', label: 'meals', icon: UtensilsCrossed },
  { path: '/medications', label: 'medications', icon: Pill },
  { path: '/activity', label: 'activity', icon: Activity },
  { path: '/insights', label: 'insights', icon: Brain },
  { path: '/reports', label: 'reports', icon: FileText },
  { path: '/appointments', label: 'appointments', icon: Calendar },
  { path: '/settings', label: 'settings', icon: Settings },
];

// Doctor navigation items
const doctorNavItems = [
  { path: '/doctor', label: 'dashboard', icon: LayoutDashboard },
  { path: '/doctor/appointments', label: 'appointments', icon: Calendar },
  { path: '/doctor/notifications', label: 'notifications', icon: Bell },
  { path: '/settings', label: 'settings', icon: Settings },
];

export default function Sidebar({ isOpen, onClose }) {
  const { logout, user } = useAuth();
  const lang = user?.language || 'en';
  const navItems = user?.role === 'doctor' ? doctorNavItems : patientNavItems;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-white shadow-xl transition-transform duration-300 lg:relative lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo / Brand */}
        <div className="flex h-16 items-center justify-between border-b border-gray-100 px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary">
              <Heart className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">GlycoTrack</h1>
              <p className="text-[10px] font-medium tracking-wider text-healthcare">AI POWERED</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {navItems.map(({ path, label, icon: Icon }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-primary-50 text-primary-700 shadow-sm'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`
                  }
                  end={path === '/' || path === '/doctor'}
                >
                  <Icon className="h-5 w-5" />
                  <span>{t(label, lang)}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* User info & Logout */}
        <div className="border-t border-gray-100 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-gray-50 px-3 py-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-900">{user?.name}</p>
              <p className="truncate text-xs text-gray-500">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
          >
            <LogOut className="h-5 w-5" />
            <span>{t('logout', lang)}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
