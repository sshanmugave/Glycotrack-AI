// ============================================
// GlycoTrack AI - Top Navigation Bar
// ============================================

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Menu,
  Bell,
  Search,
  Calendar,
  Pill,
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Settings,
  LogOut,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { notificationService } from '../services/notificationService';
import { medicationService } from '../services/medicationService';
import { appointmentService } from '../services/appointmentService';
import { toLocalDateString } from '../utils/helpers';
import Dropdown from './ui/Dropdown';
import Badge from './ui/Badge';

const PATIENT_SHORTCUTS = [
  { label: 'Dashboard', path: '/', keywords: 'home summary overview stats' },
  { label: 'Glucose Tracking', path: '/glucose', keywords: 'blood sugar readings log' },
  { label: 'Meal Tracking', path: '/meals', keywords: 'food carbs diet breakfast lunch dinner' },
  { label: 'Medications', path: '/medications', keywords: 'pills dosage schedule adherence' },
  { label: 'Physical Activity', path: '/activity', keywords: 'exercise walk workout minutes' },
  { label: 'Health Notes', path: '/notes', keywords: 'journal personal notes symptoms' },
  { label: 'Educational Insights', path: '/insights', keywords: 'trends patterns summary' },
  { label: 'Reports', path: '/reports', keywords: 'pdf export summary' },
  { label: 'Appointments', path: '/appointments', keywords: 'doctor booking schedule' },
  { label: 'Settings & Profile', path: '/settings', keywords: 'account target range language' },
];

const DOCTOR_SHORTCUTS = [
  { label: 'Doctor Dashboard', path: '/doctor', keywords: 'patients requests overview' },
  { label: 'Appointments', path: '/doctor/appointments', keywords: 'schedule video call' },
  { label: 'Notifications', path: '/doctor/notifications', keywords: 'alerts glucose critical' },
  { label: 'Settings & Profile', path: '/settings', keywords: 'account hospital specialization' },
];

const ADMIN_SHORTCUTS = [
  {
    label: 'User Provisioning',
    path: '/admin',
    keywords: 'admin users create patient doctor accounts',
  },
  { label: 'Settings & Profile', path: '/settings', keywords: 'account profile preferences' },
];

export default function Navbar({ onMenuClick, title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifItems, setNotifItems] = useState([]);
  const [badgeCount, setBadgeCount] = useState(0);

  const searchRef = useRef(null);

  const shortcuts =
    user?.role === 'admin'
      ? ADMIN_SHORTCUTS
      : user?.role === 'doctor'
      ? DOCTOR_SHORTCUTS
      : PATIENT_SHORTCUTS;
  const filteredShortcuts = query.trim()
    ? shortcuts.filter((item) =>
        `${item.label} ${item.keywords}`.toLowerCase().includes(query.trim().toLowerCase())
      )
    : [];

  useEffect(() => {
    let active = true;

    async function loadBellSummary() {
      if (!user) return;
      if (user.role === 'admin') {
        if (active) {
          setBadgeCount(0);
          setNotifItems([]);
        }
        return;
      }
      try {
        if (user.role === 'doctor') {
          const { data } = await notificationService.getUnreadCount();
          if (!active) return;
          const total = (data.unreadNotifications || 0) + (data.pendingRequests || 0);
          setBadgeCount(total);
          const items = [];
          if (data.unreadNotifications > 0) {
            items.push({
              id: 'doc-alerts',
              text: `${data.unreadNotifications} unread glucose alert(s)`,
              path: '/doctor/notifications',
              icon: AlertTriangle,
              color: 'text-red-600 bg-red-50',
            });
          }
          if (data.pendingRequests > 0) {
            items.push({
              id: 'doc-requests',
              text: `${data.pendingRequests} pending patient request(s)`,
              path: '/doctor',
              icon: Calendar,
              color: 'text-amber-600 bg-amber-50',
            });
          }
          setNotifItems(items);
        } else {
          const [medsRes, apptsRes] = await Promise.all([
            medicationService.getAll(),
            appointmentService.getPatientAppointments(),
          ]);
          if (!active) return;
          const todayStr = toLocalDateString(new Date());
          const pendingMeds = (medsRes.data || []).filter(
            (m) => m.date === todayStr && !m.taken
          );
          const upcomingAppts = (apptsRes.data || []).filter(
            (a) => a.status === 'scheduled' && a.date >= todayStr
          );

          const items = [];
          if (pendingMeds.length > 0) {
            items.push({
              id: 'pat-meds',
              text: `${pendingMeds.length} medication(s) scheduled today`,
              path: '/medications',
              icon: Pill,
              color: 'text-primary-700 bg-primary-50',
            });
          }
          if (upcomingAppts.length > 0) {
            items.push({
              id: 'pat-appts',
              text: `${upcomingAppts.length} upcoming appointment(s)`,
              path: '/appointments',
              icon: Calendar,
              color: 'text-emerald-700 bg-emerald-50',
            });
          }
          setBadgeCount(pendingMeds.length + upcomingAppts.length);
          setNotifItems(items);
        }
      } catch {
        // Ignore silent bell summary error
      }
    }

    loadBellSummary();
    return () => {
      active = false;
    };
  }, [user, location.pathname]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleNavigateShortcut = (path) => {
    setQuery('');
    setSearchFocused(false);
    navigate(path);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (filteredShortcuts.length > 0) {
      handleNavigateShortcut(filteredShortcuts[0].path);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
      {/* Left: Mobile Menu + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-slate-400 sm:inline">GlycoTrack</span>
          <span className="hidden text-slate-300 sm:inline">/</span>
          <span className="truncate font-semibold text-slate-900">{title}</span>
          {user?.isDemo && <Badge variant="teal">Demo Mode</Badge>}
        </div>
      </div>

      {/* Right: Search, Bell, Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick jump search */}
        <div ref={searchRef} className="relative hidden md:block">
          <form
            onSubmit={handleSearchSubmit}
            className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 transition-colors focus-within:border-primary-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary-600/15"
          >
            <Search className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Jump to page..."
              aria-label="Quick navigation search"
              className="w-40 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"
            />
          </form>

          {searchFocused && query.trim() && (
            <div className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-popover animate-fade-in">
              {filteredShortcuts.length === 0 ? (
                <p className="px-3 py-2 text-xs text-slate-400">No matching pages found.</p>
              ) : (
                filteredShortcuts.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleNavigateShortcut(item.path)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-primary-50 hover:text-primary-700"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Notifications Dropdown */}
        <Dropdown
          widthClass="w-72"
          trigger={
            <button
              type="button"
              aria-label="Notifications and reminders"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <Bell className="h-4 w-4" />
              {badgeCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary-600 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                  {badgeCount > 9 ? '9+' : badgeCount}
                </span>
              )}
            </button>
          }
        >
          {(close) => (
            <div className="p-1.5">
              <div className="mb-1.5 flex items-center justify-between px-2 py-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {user?.role === 'doctor'
                    ? 'Clinical Alerts'
                    : user?.role === 'admin'
                    ? 'System Status'
                    : 'Reminders'}
                </span>
                {badgeCount > 0 && <Badge variant="teal">{badgeCount}</Badge>}
              </div>
              {notifItems.length === 0 ? (
                <p className="px-2 py-4 text-center text-xs text-slate-500">
                  You are all caught up.
                </p>
              ) : (
                <div className="space-y-1">
                  {notifItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          close();
                          navigate(item.path);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span className={`rounded-md p-1.5 ${item.color}`}>
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="flex-1">{item.text}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Dropdown>

        {/* User Profile Dropdown */}
        <Dropdown
          widthClass="w-60"
          trigger={
            <button
              type="button"
              aria-label="User profile menu"
              className="flex h-9 items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-2 text-left transition-colors hover:bg-slate-50"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-50 text-xs font-semibold text-primary-700">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <span className="hidden max-w-[110px] truncate text-xs font-medium text-slate-700 sm:inline">
                {user?.name}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </button>
          }
        >
          {(close) => (
            <div className="p-1">
              <div className="border-b border-slate-100 px-2.5 py-2">
                <p className="truncate text-xs font-semibold text-slate-900">{user?.name}</p>
                <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
                <div className="mt-1.5">
                  <Badge variant="teal" className="capitalize">
                    {user?.role}
                  </Badge>
                </div>
              </div>
              <div className="mt-1 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    close();
                    navigate('/settings');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100/70"
                >
                  <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                  Profile & Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    navigate('/settings');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100/70"
                >
                  <Settings className="h-3.5 w-3.5 text-slate-400" />
                  Preferences
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    logout();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </Dropdown>
      </div>
    </header>
  );
}
