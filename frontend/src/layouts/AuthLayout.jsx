import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import ThemeToggle from '../components/common/ThemeToggle';
import ToastContainer from '../components/common/Toast';
import { Sparkles } from 'lucide-react';

const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary-600 to-indigo-500 text-white font-extrabold text-2xl shadow-lg shadow-primary-500/30 mb-3">
          Q
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          ApplyIQ
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          AI-Powered Job Search & Career Intelligence Platform
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white dark:bg-slate-800 py-8 px-6 shadow-xl border border-slate-200/80 dark:border-slate-700/80 rounded-2xl sm:px-10">
          <Outlet />
        </div>
      </div>

      <ToastContainer />
    </div>
  );
};

export default AuthLayout;
