import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AppLayout from '../layouts/AppLayout';
import AuthLayout from '../layouts/AuthLayout';

// Auth Pages
import Login from '../pages/Auth/Login';
import Register from '../pages/Auth/Register';
import ForgotPassword from '../pages/Auth/ForgotPassword';
import ResetPassword from '../pages/Auth/ResetPassword';

// Dashboard & Core Pages
import DashboardPage from '../pages/Dashboard/DashboardPage';
import JobsPage from '../pages/Jobs/JobsPage';
import ResumePage from '../pages/Resume/ResumePage';
import MatchingPage from '../pages/Matching/MatchingPage';
import InterviewPrepPage from '../pages/Interviews/InterviewPrepPage';
import MockInterviewPage from '../pages/Interviews/MockInterviewPage';
import AnalyticsPage from '../pages/Analytics/AnalyticsPage';
import NotificationsPage from '../pages/Notifications/NotificationsPage';
import DocumentsPage from '../pages/Documents/DocumentsPage';
import SettingsPage from '../pages/Settings/SettingsPage';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      {/* Authenticated Protected SaaS Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/resume" element={<ResumePage />} />
          <Route path="/matching" element={<MatchingPage />} />
          <Route path="/interviews/prep" element={<InterviewPrepPage />} />
          <Route path="/interviews/mock" element={<MockInterviewPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      {/* Catch-all redirect */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default AppRoutes;
