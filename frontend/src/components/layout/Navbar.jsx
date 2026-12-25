import React, { useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import ThemeToggle from '../common/ThemeToggle';
import { Menu, Bell, User, LogOut, CheckCheck, Check, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead, refreshNotifications, showToast } = useNotification();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const navigate = useNavigate();

  const handleNotificationDecision = async (e, emailId, decision) => {
    e.stopPropagation();
    try {
      await api.post('/integrations/gmail/decision', { emailId, decision });
      showToast(decision === 'accept' ? 'Application status updated' : 'Notification dismissed', 'success');
      refreshNotifications();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to process action', 'error');
    }
  };

  return (
    <header className="sticky top-0 z-30 h-14 bg-white dark:bg-slate-900 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-1.5 rounded-md text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />

        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfileMenu(false);
            }}
            className="relative p-2 rounded-md text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-md bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 p-4 z-50">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-700 mb-2">
                <span className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                  Notifications ({unreadCount} new)
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto space-y-1.5">
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No notifications</p>
                ) : (
                  notifications.slice(0, 6).map((n) => {
                    const needsApproval =
                      n.type === 'email_detected' &&
                      n.metadata?.emailId &&
                      n.metadata?.actionStatus !== 'accepted' &&
                      n.metadata?.actionStatus !== 'dismissed';

                    return (
                      <div
                        key={n._id}
                        onClick={() => markAsRead(n._id)}
                        className={`p-2 rounded-md text-xs cursor-pointer ${
                          n.read
                            ? 'text-slate-600 dark:text-slate-400'
                            : 'bg-primary-50 dark:bg-primary-950/40 text-slate-900 dark:text-slate-100 font-medium'
                        }`}
                      >
                        <div className="font-semibold mb-0.5">{n.title}</div>
                        <div className="text-slate-500 dark:text-slate-400">{n.message}</div>
                        {needsApproval && (
                          <div className="flex items-center gap-1.5 mt-2">
                            <button
                              type="button"
                              onClick={(e) => handleNotificationDecision(e, n.metadata.emailId, 'accept')}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary-600 hover:bg-primary-700 text-white text-[11px] font-medium"
                            >
                              <Check className="w-3 h-3" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleNotificationDecision(e, n.metadata.emailId, 'dismiss')}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-[11px] font-medium"
                            >
                              <X className="w-3 h-3" />
                              Dismiss
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/60 text-primary-700 dark:text-primary-300 font-semibold flex items-center justify-center text-xs">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <span className="hidden sm:block text-xs font-medium text-slate-800 dark:text-slate-200">
              {user?.name || 'User'}
            </span>
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-44 rounded-md bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 py-1 z-50">
              <button
                onClick={() => {
                  setShowProfileMenu(false);
                  navigate('/settings');
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
              >
                <User className="w-3.5 h-3.5" />
                Settings
              </button>
              <button
                onClick={logout}
                className="w-full text-left px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 border-t border-slate-100 dark:border-slate-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
