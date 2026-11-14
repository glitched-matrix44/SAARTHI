import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Target,
  Sparkles,
  HelpCircle,
  Video,
  BarChart3,
  Bell,
  FolderLock,
  Settings,
  X
} from 'lucide-react';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Job Tracker', path: '/jobs', icon: Briefcase },
  { name: 'Resume Audit', path: '/resume', icon: FileText },
  { name: 'Job Matching', path: '/matching', icon: Target },
  { name: 'Interview Prep', path: '/interviews/prep', icon: HelpCircle },
  { name: 'Mock Interview', path: '/interviews/mock', icon: Video },
  { name: 'Analytics', path: '/analytics', icon: BarChart3 },
  { name: 'Notifications', path: '/notifications', icon: Bell },
  { name: 'Documents', path: '/documents', icon: FolderLock },
  { name: 'Settings', path: '/settings', icon: Settings },
];

const Sidebar = ({ isOpen, onClose }) => {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary-600 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-primary-500/20">
              Q
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 dark:from-primary-400 dark:to-indigo-400 bg-clip-text text-transparent">
                ApplyIQ
              </span>
              <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-400">
                Career Intelligence
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation links */}
        <div className="flex-1 overflow-y-auto py-5 px-3.5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => onClose && onClose()}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/70 dark:text-primary-300 font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </div>

        {/* Pro Banner */}
        <div className="p-4 m-3.5 rounded-2xl bg-gradient-to-br from-primary-900 to-slate-900 text-white relative overflow-hidden border border-primary-500/20">
          <div className="relative z-10">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-primary-300 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Tailoring Active</span>
            </div>
            <p className="text-xs text-slate-300">
              Personalized ATS matching & mock interviews enabled.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
