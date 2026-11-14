import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotification } from '../../context/NotificationContext';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import {
  User,
  Settings as SettingsIcon,
  Sun,
  Moon,
  Mail,
  Shield,
  Save,
  CheckCircle2
} from 'lucide-react';

const SettingsPage = () => {
  const { user, updateUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useNotification();

  const [name, setName] = useState('');
  const [headline, setHeadline] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [targetSalary, setTargetSalary] = useState('');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [integrationStatus, setIntegrationStatus] = useState(null);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setHeadline(user.headline || '');
      setTargetRole(user.targetRole || '');
      setTargetSalary(user.targetSalary || '');
      setEmailNotifications(user.emailNotifications !== false);
    }

    const fetchIntegration = async () => {
      try {
        const res = await api.get('/integrations/status');
        setIntegrationStatus(res.data.data);
      } catch (err) {
        // silent
      }
    };
    fetchIntegration();
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await api.put('/users/profile', {
        name,
        headline,
        targetRole,
        targetSalary: Number(targetSalary),
        emailNotifications
      });
      updateUser(res.data.data);
      showToast('Profile and career preferences updated!', 'success');
    } catch (err) {
      showToast('Error updating profile', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleGoogle = async () => {
    try {
      const res = await api.post('/integrations/toggle-connect');
      setIntegrationStatus((prev) => ({
        ...prev,
        googleConnected: res.data.data.googleConnected
      }));
      showToast(
        res.data.data.googleConnected
          ? 'Google integration connected successfully!'
          : 'Google integration disconnected',
        'info'
      );
    } catch (err) {
      showToast('Failed to toggle connection', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Account & Career Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your career profile, target benchmarks, and external email integrations.
        </p>
      </div>

      <div className="space-y-6">
        {/* Profile Information */}
        <Card>
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
            <User className="w-4 h-4 text-primary-500" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Personal Profile & Career Targets
            </h3>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                label="Account Email"
                disabled
                value={user?.email || ''}
                helperText="Primary authentication email"
              />
            </div>

            <Input
              label="Professional Headline"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Senior Full Stack Engineer | React & Node.js Specialist"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Target Job Title"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Staff Software Engineer"
              />
              <Input
                label="Target Base Salary ($)"
                type="number"
                value={targetSalary}
                onChange={(e) => setTargetSalary(e.target.value)}
                placeholder="160000"
              />
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button type="submit" isLoading={isSaving}>
                <Save className="w-4 h-4 mr-2" />
                Save Preferences
              </Button>
            </div>
          </form>
        </Card>

        {/* Theme & Display Mode */}
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Appearance & Theme
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Toggle between light and dark visual aesthetics.
              </p>
            </div>

            <button
              onClick={toggleTheme}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-colors"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>Switch to Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-600" />
                  <span>Switch to Dark Mode</span>
                </>
              )}
            </button>
          </div>
        </Card>

        {/* External Google Integrations */}
        <Card>
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
            <Mail className="w-4 h-4 text-primary-500" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              External Integrations (Gmail & Google Calendar)
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                  Google Workspace Connector
                </span>
                <Badge variant={integrationStatus?.googleConnected ? 'success' : 'default'}>
                  {integrationStatus?.googleConnected ? 'Connected' : 'Disconnected'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
                Enables automated scanning of hiring emails (requires approval before status changes) and two-way interview calendar sync.
              </p>
            </div>

            <Button
              variant={integrationStatus?.googleConnected ? 'outline' : 'primary'}
              size="sm"
              onClick={handleToggleGoogle}
            >
              {integrationStatus?.googleConnected ? 'Disconnect Account' : 'Connect Google Account'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default SettingsPage;
