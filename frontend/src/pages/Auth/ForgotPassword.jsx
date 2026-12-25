import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { KeyRound, ArrowLeft, Mail } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useNotification();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSubmitted(true);
      setMessage(
        res.data?.message ||
        'If an account exists with that email, password reset instructions have been sent to your Gmail.'
      );
      showToast('Check your email for reset instructions', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not process request', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">Reset Password</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Enter your email and we will send you a password reset link.
        </p>
      </div>

      {!submitted ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Button type="submit" className="w-full" isLoading={isLoading}>
            <KeyRound className="w-4 h-4" />
            Send Reset Link
          </Button>
        </form>
      ) : (
        <div className="p-4 rounded-md bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-slate-700 dark:text-slate-200 space-y-2.5">
          <div className="flex items-center gap-2 font-semibold text-blue-700 dark:text-blue-300">
            <Mail className="w-4 h-4" />
            <span>Check your Gmail inbox</span>
          </div>
          <p>{message}</p>
          <p className="text-slate-500 dark:text-slate-400">
            Check your spam folder if you do not see it within a minute. Once you have your link or token, continue on the{' '}
            <Link to="/reset-password" className="text-primary-600 dark:text-primary-400 underline font-medium">
              Reset Password page
            </Link>.
          </p>
        </div>
      )}

      <div className="text-center pt-2">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to sign in
        </Link>
      </div>
    </div>
  );
};

export default ForgotPassword;
