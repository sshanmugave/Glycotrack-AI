// ============================================
// GlycoTrack AI - Collapsible Sidebar Navigation
// ============================================

import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Droplets,
  UtensilsCrossed,
  Pill,
  Activity,
  StickyNote,
  Sparkles,
  FileText,
  Settings,
  LogOut,
  X,
  Calendar,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { t } from '../utils/helpers';

const PATIENT_NAV_GROUPS = [
  {
    group: 'Overview',
    items: [
      { path: '/', labelKey: 'dashboard', fallback: 'Dashboard', icon: LayoutDashboard },
      { path: '/insights', labelKey: 'insights', fallback: 'Insights', icon: Sparkles },
    ],
  },
  {
    group: 'Tracking',
    items: [
      { path: '/glucose', labelKey: 'glucose', fallback: 'Glucose Tracking', icon: Droplets },
      { path: '/meals', labelKey: 'meals', fallback: 'Meal Tracking', icon: UtensilsCrossed },
      { path: '/medications', labelKey: 'medications', fallback: 'Medications', icon: Pill },
      { path: '/activity', labelKey: 'activity', fallback: 'Physical Activity', icon: Activity },
    ],
  },
  {
    group: 'Care & Records',
    items: [
      { path: '/appointments', labelKey: 'appointments', fallback: 'Appointments', icon: Calendar },
      { path: '/notes', labelKey: 'healthNotes', fallback: 'Health Notes', icon: StickyNote },
      { path: '/reports', labelKey: 'reports', fallback: 'Reports', icon: FileText },
    ],
  },
  {
    group: 'Account',
    items: [
      { path: '/settings', labelKey: 'settings', fallback: 'Settings', icon: Settings },
    ],
  },
];

const DOCTOR_NAV_GROUPS = [
  {
    group: 'Overview',
    items: [
      { path: '/doctor', labelKey: 'doctorDashboard', fallback: 'Doctor Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    group: 'Clinical Care',
    items: [
      { path: '/doctor/appointments', labelKey: 'appointments', fallback: 'Appointments', icon: Calendar },
      { path: '/doctor/notifications', labelKey: 'notifications', fallback: 'Notifications', icon: Bell },
    ],
  },
  {
    group: 'Account',
    items: [
      { path: '/settings', labelKey: 'settings', fallback: 'Settings', icon: Settings },
    ],
  },
];

const ADMIN_NAV_GROUPS = [
  {
    group: 'Administration',
    items: [
      { path: '/admin', labelKey: 'userManagement', fallback: 'User Provisioning', icon: UserCog },
    ],
  },
  {
    group: 'Account',
    items: [
      { path: '/settings', labelKey: 'settings', fallback: 'Settings', icon: Settings },
    ],
  },
];

export default function Sidebar({ isOpen, onClose, collapsed, onToggleCollapse }) {
  const { logout, user } = useAuth();
  const lang = user?.language || 'en';
  const navGroups =
    user?.role === 'admin'
      ? ADMIN_NAV_GROUPS
      : user?.role === 'doctor'
      ? DOCTOR_NAV_GROUPS
      : PATIENT_NAV_GROUPS;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/90 bg-white transition-all duration-200 lg:relative lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-64 lg:w-[72px]' : 'w-64'}`}
      >
        {/* Brand Header */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-slate-100 px-4 ${
            collapsed ? 'lg:justify-center lg:px-2' : 'justify-between'
          }`}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white shadow-xs">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className={collapsed ? 'lg:hidden' : ''}>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold tracking-tight text-slate-900">
                  GlycoTrack
                </span>
                <span className="rounded bg-mint-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-700 ring-1 ring-inset ring-primary-200/70">
                  AI
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Diabetes Care</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {navGroups.map((section) => (
            <div key={section.group}>
              {!collapsed && (
                <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {section.group}
                </p>
              )}
              <ul className="space-y-0.5">
                {section.items.map(({ path, labelKey, fallback, icon: Icon }) => {
                  const label = t(labelKey, lang) || fallback;
                  return (
                    <li key={path}>
                      <NavLink
                        to={path}
                        onClick={onClose}
                        title={collapsed ? label : undefined}
                        end={path === '/' || path === '/doctor' || path === '/admin'}
                        className={({ isActive }) =>
                          `group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors duration-150 ${
                            collapsed ? 'lg:justify-center lg:px-0' : ''
                          } ${
                            isActive
                              ? 'bg-primary-50 font-medium text-primary-700'
                              : 'font-normal text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>
                          {label}
                        </span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Actions */}
        <div className="border-t border-slate-100 p-3 space-y-1">
          {collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="hidden w-full items-center justify-center rounded-lg py-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:flex"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            title={collapsed ? t('logout', lang) : undefined}
            className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700 ${
              collapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className={collapsed ? 'lg:hidden' : ''}>{t('logout', lang)}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
