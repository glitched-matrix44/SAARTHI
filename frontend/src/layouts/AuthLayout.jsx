import React from 'react';
import { Outlet } from 'react-router-dom';
import ThemeToggle from '../components/common/ThemeToggle';
import ToastContainer from '../components/common/Toast';

const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center px-4">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
          <span>SAARTHI</span>
          <span className="w-2 h-2 rounded-full bg-primary-600" aria-hidden="true" />
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Smart Application, Audit, Resume &amp; Talent Hiring Interface
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white dark:bg-slate-800 py-7 px-6 border border-[#E2E8F0] dark:border-slate-700 rounded-md sm:px-8">
          <Outlet />
        </div>
      </div>

      <ToastContainer />
    </div>
  );
};

export default AuthLayout;
