import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { KeyRound, ArrowLeft } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [tokenGenerated, setTokenGenerated] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useNotification();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      if (res.data.data?.resetToken) {
        setTokenGenerated(res.data.data.resetToken);
      }
      showToast('Reset instructions generated', 'success');
    } catch (err) {
      showToast('Could not process request', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-1">Reset Password</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Enter your email to receive password recovery instructions
        </p>
      </div>

      {!tokenGenerated ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@example.com"
          />
          <Button type="submit" className="w-full" isLoading={isLoading}>
            <KeyRound className="w-4 h-4 mr-2" />
            Send Reset Instructions
          </Button>
        </form>
      ) : (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 space-y-2">
          <p className="font-semibold">Reset Token Generated:</p>
          <code className="block p-2 bg-emerald-100/60 dark:bg-emerald-900/60 rounded font-mono break-all">
            {tokenGenerated}
          </code>
          <p>
            Use this token on the{' '}
            <Link to="/reset-password" className="underline font-bold">
              Password Reset Page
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
