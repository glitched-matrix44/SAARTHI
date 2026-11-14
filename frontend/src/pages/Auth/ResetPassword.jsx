import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Lock } from 'lucide-react';

const ResetPassword = () => {
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useNotification();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters long', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      showToast('Password reset successfully! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid or expired token', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-1">Set New Password</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Enter your recovery token and new password
        </p>
      </div>

      <Input
        label="Reset Token"
        type="text"
        required
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="Enter token"
      />

      <Input
        label="New Password"
        type="password"
        required
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        placeholder="••••••••"
      />

      <Button type="submit" className="w-full" isLoading={isLoading}>
        <Lock className="w-4 h-4 mr-2" />
        Update Password
      </Button>

      <div className="text-center text-xs text-slate-500 dark:text-slate-400 pt-2">
        <Link to="/login" className="text-primary-600 dark:text-primary-400 font-semibold hover:underline">
          Return to Sign In
        </Link>
      </div>
    </form>
  );
};

export default ResetPassword;
