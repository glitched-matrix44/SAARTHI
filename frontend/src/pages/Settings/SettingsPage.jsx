import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotification } from '../../context/NotificationContext';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils/formatDate';
import {
  User,
  Briefcase,
  Sliders,
  Bell,
  Mail,
  Calendar,
  Sun,
  Moon,
  Shield,
  Database,
  HelpCircle,
  Save,
  RefreshCw,
  Download,
  Trash2,
  LogOut,
  Plus,
  X
} from 'lucide-react';

const SettingsPage = () => {
  const { user, updateUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useNotification();

  // 1. Personal Profile
  const [name, setName] = useState('');
  const [headline, setHeadline] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [targetSalary, setTargetSalary] = useState('');

  // 2. Job Search Preferences
  const [preferredLocations, setPreferredLocations] = useState([]);
  const [locationInput, setLocationInput] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [jobType, setJobType] = useState('Full-Time');
  const [workMode, setWorkMode] = useState('Any');
  const [experienceLevel, setExperienceLevel] = useState('Fresher / Entry-Level');

  // 3. Resume & AI Preferences
  const [auditStrictness, setAuditStrictness] = useState('Strict ATS');
  const [tailoredTone, setTailoredTone] = useState('Quantified Impact / Metrics-First');
  const [matchingWeight, setMatchingWeight] = useState('Balanced');
  const [mockCoachMode, setMockCoachMode] = useState('Standard Rubric');

  // 4. Notification Preferences
  const [gmailAutoScanAlerts, setGmailAutoScanAlerts] = useState(true);
  const [requireApprovalBeforeUpdate, setRequireApprovalBeforeUpdate] = useState(true);
  const [deadlineReminders, setDeadlineReminders] = useState(true);
  const [weeklyReadinessDigest, setWeeklyReadinessDigest] = useState(true);

  // 5. Integration Health
  const [integrationStatus, setIntegrationStatus] = useState(null);
  const [syncingGmail, setSyncingGmail] = useState(false);
  const [integrationError, setIntegrationError] = useState(null);

  // 7. Security
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  // Saving state
  const [savingSection, setSavingSection] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);

  const loadIntegrationStatus = async () => {
    try {
      const res = await api.get('/integrations/status');
      setIntegrationStatus(res.data?.data || null);
      setIntegrationError(null);
    } catch (err) {
      setIntegrationError(err?.response?.data?.message || 'Could not load integration status');
    }
  };

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setHeadline(user.headline || '');
      setTargetRole(user.targetRole || '');
      setTargetSalary(user.targetSalary > 0 ? String(user.targetSalary) : '');

      const jp = user.jobPreferences || {};
      setPreferredLocations(Array.isArray(jp.preferredLocations) ? jp.preferredLocations : []);
      setMinSalary(jp.minSalary > 0 ? String(jp.minSalary) : '');
      setJobType(jp.jobType || 'Full-Time');
      setWorkMode(jp.workMode || 'Any');
      setExperienceLevel(jp.experienceLevel || 'Fresher / Entry-Level');

      const ap = user.aiPreferences || {};
      setAuditStrictness(ap.auditStrictness || 'Strict ATS');
      setTailoredTone(ap.tailoredTone || 'Quantified Impact / Metrics-First');
      setMatchingWeight(ap.matchingWeight || 'Balanced');
      setMockCoachMode(ap.mockCoachMode || 'Standard Rubric');

      const np = user.notificationPreferences || {};
      setGmailAutoScanAlerts(np.gmailAutoScanAlerts !== false);
      setRequireApprovalBeforeUpdate(np.requireApprovalBeforeUpdate !== false);
      setDeadlineReminders(np.deadlineReminders !== false);
      setWeeklyReadinessDigest(np.weeklyReadinessDigest !== false);
    }
    loadIntegrationStatus();
  }, [user]);

  const savePayload = async (sectionKey, payload, successMsg) => {
    setSavingSection(sectionKey);
    try {
      const res = await api.put('/users/profile', payload);
      updateUser(res.data.data);
      showToast(successMsg, 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to save settings', 'error');
    } finally {
      setSavingSection(null);
    }
  };

  const handleAddLocation = () => {
    const clean = locationInput.trim();
    if (!clean) return;
    if (!preferredLocations.some((l) => l.toLowerCase() === clean.toLowerCase())) {
      setPreferredLocations((prev) => [...prev, clean]);
    }
    setLocationInput('');
  };

  const handleConnectGoogle = async () => {
    try {
      const res = await api.get('/integrations/google/auth-url');
      if (res.data?.data?.authUrl) {
        window.location.href = res.data.data.authUrl;
      }
    } catch (err) {
      const msg = err?.response?.data?.message || 'Google OAuth credentials are not configured on the server';
      setIntegrationError(msg);
      showToast(msg, 'error');
    }
  };

  const handleDisconnectGoogle = async () => {
    if (!window.confirm('Disconnect your Google account from SAARTHI?')) return;
    try {
      await api.post('/integrations/google/disconnect');
      showToast('Google account disconnected', 'info');
      loadIntegrationStatus();
    } catch (err) {
      showToast('Failed to disconnect Google account', 'error');
    }
  };

  const handleTestSyncGmail = async () => {
    setSyncingGmail(true);
    setIntegrationError(null);
    try {
      const res = await api.post('/integrations/gmail/scan');
      showToast(res.data?.message || 'Gmail sync completed', 'success');
      loadIntegrationStatus();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Sync failed';
      setIntegrationError(msg);
      showToast(msg, 'error');
    } finally {
      setSyncingGmail(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters', 'error');
      return;
    }
    setChangingPassword(true);
    try {
      await api.post('/users/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated successfully', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to update password', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSignOutAll = async () => {
    try {
      await api.post('/users/signout-all');
      showToast('Signed out from all devices', 'info');
      logout();
    } catch (err) {
      showToast('Failed to sign out devices', 'error');
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const res = await api.get('/users/export-data', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `saarthi-career-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Career data exported', 'success');
    } catch (err) {
      showToast('Failed to export career data', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleClearScanHistory = async () => {
    if (!window.confirm('Clear all Gmail scan records and email alerts?')) return;
    setClearingHistory(true);
    try {
      await api.delete('/users/clear-scan-history');
      showToast('Scan history cleared', 'success');
      loadIntegrationStatus();
    } catch (err) {
      showToast('Failed to clear scan history', 'error');
    } finally {
      setClearingHistory(false);
    }
  };

  const selectClass =
    'w-full px-3 py-2 rounded-md text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100';

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Profile details and preferences.
        </p>
      </div>

      {/* 1. Personal Profile & Career Targets */}
      <Card>
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-700 mb-4">
          <User className="w-4 h-4 text-primary-600" />
          <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
            1. Personal Profile &amp; Career Targets
          </h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            savePayload(
              'profile',
              {
                name,
                headline,
                targetRole,
                targetSalary: targetSalary !== '' && Number(targetSalary) > 0 ? Number(targetSalary) : 0
              },
              'Profile saved'
            );
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Account Email" disabled value={user?.email || ''} helperText="Primary authentication email" />
          </div>
          <Input
            label="Professional Headline"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="e.g. Computer Science Graduate | React & Node.js"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Target Job Title"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Software Engineer"
            />
            <Input
              label="Target Base Salary"
              type="number"
              min="0"
              value={targetSalary}
              onChange={(e) => setTargetSalary(e.target.value)}
              placeholder="600000"
            />
          </div>
          <div className="flex justify-end pt-2 border-t border-[#E5E7EB] dark:border-slate-700">
            <Button type="submit" size="sm" isLoading={savingSection === 'profile'}>
              <Save className="w-3.5 h-3.5" />
              Save Preferences
            </Button>
          </div>
        </form>
      </Card>

      {/* 2. Job Search Preferences */}
      <Card>
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-700 mb-4">
          <Briefcase className="w-4 h-4 text-primary-600" />
          <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
            2. Job Search Preferences
          </h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Preferred Locations
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddLocation();
                  }
                }}
                placeholder="e.g. Bengaluru, Remote, Kolkata"
                className={selectClass}
              />
              <Button type="button" variant="outline" size="sm" onClick={handleAddLocation}>
                <Plus className="w-3.5 h-3.5" />
                Add
              </Button>
            </div>
            {preferredLocations.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {preferredLocations.map((loc) => (
                  <span
                    key={loc}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-xs text-slate-700 dark:text-slate-200"
                  >
                    {loc}
                    <button
                      type="button"
                      onClick={() => setPreferredLocations((prev) => prev.filter((l) => l !== loc))}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Input
              label="Minimum Salary"
              type="number"
              min="0"
              value={minSalary}
              onChange={(e) => setMinSalary(e.target.value)}
              placeholder="500000"
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Job Type</label>
              <select value={jobType} onChange={(e) => setJobType(e.target.value)} className={selectClass}>
                <option value="Full-Time">Full-Time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Work Mode</label>
              <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className={selectClass}>
                <option value="Any">Any</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-Site">On-Site</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Experience Level</label>
              <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)} className={selectClass}>
                <option value="Fresher / Entry-Level">Fresher / Entry-Level</option>
                <option value="1-3 Years">1-3 Years</option>
                <option value="Mid-Senior">Mid-Senior</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-[#E5E7EB] dark:border-slate-700">
            <Button
              size="sm"
              isLoading={savingSection === 'jobPrefs'}
              onClick={() =>
                savePayload(
                  'jobPrefs',
                  {
                    jobPreferences: {
                      preferredLocations,
                      minSalary: minSalary !== '' && Number(minSalary) > 0 ? Number(minSalary) : 0,
                      jobType,
                      workMode,
                      experienceLevel
                    }
                  },
                  'Job search preferences saved'
                )
              }
            >
              <Save className="w-3.5 h-3.5" />
              Save Job Preferences
            </Button>
          </div>
        </div>
      </Card>

      {/* 3. Resume & AI Preferences */}
      <Card>
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-700 mb-4">
          <Sliders className="w-4 h-4 text-primary-600" />
          <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
            3. Resume &amp; AI Preferences
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Resume Audit Strictness</label>
            <select value={auditStrictness} onChange={(e) => setAuditStrictness(e.target.value)} className={selectClass}>
              <option value="Lenient">Lenient</option>
              <option value="Balanced">Balanced</option>
              <option value="Strict ATS">Strict ATS</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Tailored Resume Tone</label>
            <select value={tailoredTone} onChange={(e) => setTailoredTone(e.target.value)} className={selectClass}>
              <option value="Quantified Impact / Metrics-First">Quantified Impact / Metrics-First</option>
              <option value="Technical Depth">Technical Depth</option>
              <option value="Concise Fresher">Concise Fresher</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Job Matching Priority Weight</label>
            <select value={matchingWeight} onChange={(e) => setMatchingWeight(e.target.value)} className={selectClass}>
              <option value="Skills-First">Skills-First</option>
              <option value="Balanced">Balanced</option>
              <option value="Experience-First">Experience-First</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Mock Interview AI Coach Mode</label>
            <select value={mockCoachMode} onChange={(e) => setMockCoachMode(e.target.value)} className={selectClass}>
              <option value="Supportive Hints">Supportive Hints</option>
              <option value="Standard Rubric">Standard Rubric</option>
              <option value="Strict Bar-Raiser">Strict Bar-Raiser</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-4 mt-4 border-t border-[#E5E7EB] dark:border-slate-700">
          <Button
            size="sm"
            isLoading={savingSection === 'aiPrefs'}
            onClick={() =>
              savePayload(
                'aiPrefs',
                { aiPreferences: { auditStrictness, tailoredTone, matchingWeight, mockCoachMode } },
                'AI preferences saved'
              )
            }
          >
            <Save className="w-3.5 h-3.5" />
            Save AI Preferences
          </Button>
        </div>
      </Card>

      {/* 4. Notification Preferences */}
      <Card>
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-700 mb-4">
          <Bell className="w-4 h-4 text-primary-600" />
          <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
            4. Notification Preferences
          </h2>
        </div>

        <div className="space-y-3 text-xs">
          {[
            { label: 'Gmail Auto-Scan Alerts', value: gmailAutoScanAlerts, setter: setGmailAutoScanAlerts },
            { label: 'Require Approval Before Updating Application Status', value: requireApprovalBeforeUpdate, setter: setRequireApprovalBeforeUpdate },
            { label: 'Deadline & Follow-Up Reminders', value: deadlineReminders, setter: setDeadlineReminders },
            { label: 'Weekly Readiness Digest', value: weeklyReadinessDigest, setter: setWeeklyReadinessDigest }
          ].map((item) => (
            <label key={item.label} className="flex items-center justify-between py-1.5 cursor-pointer">
              <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
              <input
                type="checkbox"
                checked={item.value}
                onChange={(e) => item.setter(e.target.checked)}
                className="h-4 w-4 accent-primary-600 rounded"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end pt-3 mt-3 border-t border-[#E5E7EB] dark:border-slate-700">
          <Button
            size="sm"
            isLoading={savingSection === 'notifPrefs'}
            onClick={() =>
              savePayload(
                'notifPrefs',
                {
                  notificationPreferences: {
                    gmailAutoScanAlerts,
                    requireApprovalBeforeUpdate,
                    deadlineReminders,
                    weeklyReadinessDigest
                  }
                },
                'Notification preferences saved'
              )
            }
          >
            <Save className="w-3.5 h-3.5" />
            Save Notification Preferences
          </Button>
        </div>
      </Card>

      {/* 5. External Integrations & Integration Health Dashboard */}
      <Card>
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-700 mb-4">
          <Mail className="w-4 h-4 text-primary-600" />
          <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
            5. External Integrations &amp; Integration Health Dashboard
          </h2>
        </div>

        <div className="space-y-3 text-xs">
          {/* Gmail Health Row */}
          <div className="p-4 rounded-md border border-[#E5E7EB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-900 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Mail className="w-4 h-4 text-slate-500" />
                <span className="font-semibold text-slate-900 dark:text-slate-100">Gmail Integration</span>
                <Badge variant={integrationStatus?.googleConnected ? 'success' : 'default'}>
                  {integrationStatus?.googleConnected ? 'Connected' : 'Disconnected'}
                </Badge>
                <Badge variant={integrationError ? 'danger' : integrationStatus?.googleConnected ? 'info' : 'default'}>
                  Sync: {syncingGmail ? 'Syncing' : integrationError ? 'Error' : integrationStatus?.googleConnected ? 'Healthy' : 'Idle'}
                </Badge>
              </div>

              <div className="flex items-center gap-2">
                {integrationStatus?.googleConnected ? (
                  <>
                    <Button size="sm" variant="outline" isLoading={syncingGmail} onClick={handleTestSyncGmail}>
                      <RefreshCw className="w-3 h-3" />
                      Test / Sync Now
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleDisconnectGoogle}>
                      Disconnect
                    </Button>
                  </>
                ) : (
                  <Button size="sm" onClick={handleConnectGoogle}>
                    Connect Gmail
                  </Button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Account: {integrationStatus?.googleEmail || 'Not linked'}</span>
              <span>Last Sync: {integrationStatus?.lastSyncedAt ? formatDate(integrationStatus.lastSyncedAt) : 'Never'}</span>
              <span className="flex items-center gap-1">
                Scopes:
                <code className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-[10px]">
                  gmail.readonly
                </code>
                <code className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-[10px]">
                  userinfo.email
                </code>
              </span>
            </div>

            {integrationError && (
              <div className="p-2 rounded bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2 text-[11px]">
                <span>{integrationError}</span>
                <button type="button" onClick={handleConnectGoogle} className="underline font-semibold shrink-0">
                  Reconnect
                </button>
              </div>
            )}
          </div>

          {/* Google Calendar Health Row */}
          <div className="p-4 rounded-md border border-[#E5E7EB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-500" />
                <span className="font-semibold text-slate-900 dark:text-slate-100">Google Calendar</span>
                <Badge variant="default">
                  {integrationStatus?.upcomingEvents?.length > 0 ? 'Active (Local Events)' : 'Disconnected'}
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Upcoming events stored: {integrationStatus?.upcomingEvents?.length || 0} · Scope: <code>calendar.events</code> (optional)
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={loadIntegrationStatus}>
              <RefreshCw className="w-3 h-3" />
              Refresh Status
            </Button>
          </div>
        </div>
      </Card>

      {/* 6. Appearance & Theme */}
      <Card>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
              6. Appearance &amp; Theme
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Switch between Light Mode and Dark Mode.
            </p>
          </div>

          <button
            onClick={toggleTheme}
            className="flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-slate-600" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </Card>

      {/* 7. Security & Account Management */}
      <Card>
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-700 mb-4">
          <Shield className="w-4 h-4 text-primary-600" />
          <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
            7. Security &amp; Account Management
          </h2>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Current Password"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
            />
            <Input
              label="New Password"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={handleSignOutAll}>
              <LogOut className="w-3.5 h-3.5" />
              Sign Out of All Devices
            </Button>
            <Button type="submit" size="sm" isLoading={changingPassword}>
              Change Password
            </Button>
          </div>
        </form>
      </Card>

      {/* 8. Privacy & Data Management */}
      <Card>
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-700 mb-4">
          <Database className="w-4 h-4 text-primary-600" />
          <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
            8. Privacy &amp; Data Management
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" isLoading={exporting} onClick={handleExportData}>
            <Download className="w-3.5 h-3.5" />
            Export All Career Data (JSON)
          </Button>
          <Button variant="outline" size="sm" isLoading={clearingHistory} onClick={handleClearScanHistory}>
            <Trash2 className="w-3.5 h-3.5" />
            Clear Gmail Scan History
          </Button>
        </div>
      </Card>

      {/* 9. Help, Support & About */}
      <Card>
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5E7EB] dark:border-slate-700 mb-3">
          <HelpCircle className="w-4 h-4 text-primary-600" />
          <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
            9. Help, Support &amp; About
          </h2>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2">
          <p>
            <strong className="text-slate-900 dark:text-slate-100">SAARTHI v1.0.0</strong> — Smart Application, Audit, Resume &amp; Talent Hiring Interface. Your career co-pilot from application to offer.
          </p>
          <p>
            <strong>Scoring Methodology:</strong> Resume Audit, Job Matching, and Mock Interview scores start from 0 with no artificial floors. Open the &ldquo;View Scoring Formula &amp; Breakdown&rdquo; drawer on any result page to inspect exact weights.
          </p>
          <p>
            <strong>Troubleshooting:</strong> If Gmail OAuth or Password Reset emails are unavailable, check <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>, <code>SMTP_USER</code>, and <code>SMTP_PASS</code> in <code>backend/.env</code> and restart the backend.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default SettingsPage;
