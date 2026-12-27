import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import { useNotification } from '../../context/NotificationContext';
import {
  Bell,
  Clock,
  Calendar,
  Mail,
  CheckCheck,
  Trash2,
  Check,
  X,
  Plus,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  AlertCircle
} from 'lucide-react';
import { formatDate } from '../../utils/formatDate';

const NotificationsPage = () => {
  const { notifications, markAsRead, markAllAsRead, refreshNotifications, showToast } = useNotification();
  const [searchParams, setSearchParams] = useSearchParams();
  const [reminders, setReminders] = useState([]);
  const [integrationStatus, setIntegrationStatus] = useState(null);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDueDate, setReminderDueDate] = useState('');
  const [reminderType, setReminderType] = useState('follow-up');
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const fetchData = async () => {
    try {
      const [remRes, intRes] = await Promise.all([
        api.get('/notifications/reminders'),
        api.get('/integrations/status')
      ]);
      setReminders(remRes.data.data || []);
      setIntegrationStatus(intRes.data.data);
    } catch (err) {
      console.error('Data fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Check query params for OAuth redirect results
    const connected = searchParams.get('gmail_connected');
    const email = searchParams.get('email');
    const error = searchParams.get('gmail_error');

    if (connected === 'true') {
      showToast(`Successfully connected Gmail${email ? ` (${email})` : ''}`, 'success');
      searchParams.delete('gmail_connected');
      searchParams.delete('email');
      setSearchParams(searchParams, { replace: true });
    } else if (error) {
      showToast(`Gmail connection error: ${error}`, 'error');
      searchParams.delete('gmail_error');
      setSearchParams(searchParams, { replace: true });
    }
  }, []);

  const isGmailConfigured = Boolean(
    integrationStatus?.configured ?? integrationStatus?.credentialsConfigured
  );
  const canConnectGmail = !loading && isGmailConfigured;
  const connectDisabledTooltip = !isGmailConfigured
    ? 'Gmail sync is currently unavailable on this server'
    : undefined;

  const handleConnectGmail = async () => {
    if (!isGmailConfigured) return;
    setConnecting(true);
    try {
      const res = await api.get('/integrations/google/auth-url');
      if (res.data.data?.authUrl) {
        window.location.href = res.data.data.authUrl;
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not initiate Google authorization';
      showToast(msg, 'error');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectGmail = async () => {
    if (!window.confirm('Disconnect your Gmail account from SAARTHI?')) return;
    try {
      await api.post('/integrations/google/disconnect');
      showToast('Gmail account disconnected', 'info');
      fetchData();
    } catch (err) {
      showToast('Failed to disconnect Gmail', 'error');
    }
  };

  const handleScanInbox = async () => {
    if (!integrationStatus?.googleConnected) {
      showToast('Please connect your Google account first', 'warning');
      return;
    }
    setScanning(true);
    try {
      const res = await api.post('/integrations/gmail/scan');
      showToast(res.data.message || 'Inbox scan complete', 'success');
      fetchData();
      refreshNotifications();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to scan inbox';
      showToast(msg, 'error');
    } finally {
      setScanning(false);
    }
  };

  const handleEmailDecision = async (emailId, decision) => {
    try {
      await api.post('/integrations/gmail/decision', { emailId, decision });
      showToast(`Update ${decision === 'accept' ? 'approved & applied' : 'dismissed'}`, 'success');
      fetchData();
    } catch (err) {
      showToast('Failed to process approval', 'error');
    }
  };

  const handleCreateReminder = async (e) => {
    e.preventDefault();
    const cleanedTitle = reminderTitle.trim();
    if (!cleanedTitle || !reminderDueDate) return;

    try {
      await api.post('/notifications/reminders', {
        title: cleanedTitle,
        dueDate: reminderDueDate,
        type: reminderType
      });
      showToast('Smart reminder scheduled successfully', 'success');
      setIsReminderModalOpen(false);
      setReminderTitle('');
      setReminderDueDate('');
      fetchData();
    } catch (err) {
      showToast('Failed to schedule reminder', 'error');
    }
  };

  const handleDeleteReminder = async (id) => {
    try {
      await api.delete(`/notifications/reminders/${id}`);
      setReminders((prev) => prev.filter((r) => r._id !== id));
      showToast('Reminder deleted', 'success');
    } catch (err) {
      showToast('Error deleting reminder', 'error');
    }
  };

  const pendingEmailProposals = (integrationStatus?.detectedEmails || []).filter(
    (e) => e.userActionTaken === 'pending'
  );

  // Deduplicate notifications client-side as well (covers any older duplicate records already in DB)
  const uniqueNotifications = [];
  const seenNotifKeys = new Set();
  for (const n of notifications) {
    const key = n.eventKey || `${n.type}|${n.title}|${n.message}`;
    if (seenNotifKeys.has(key)) continue;
    seenNotifKeys.add(key);
    uniqueNotifications.push(n);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Notifications
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Gmail updates and application reminders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {integrationStatus?.googleConnected ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleScanInbox}
              disabled={scanning}
            >
              <RefreshCw className={`w-4 h-4 mr-1.5 ${scanning ? 'animate-spin' : ''}`} />
              {scanning ? 'Scanning Inbox...' : 'Scan Gmail Inbox'}
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={handleConnectGmail}
              disabled={connecting || !canConnectGmail}
              title={connectDisabledTooltip}
            >
              <Mail className="w-4 h-4 mr-1.5" />
              {connecting ? 'Redirecting...' : 'Connect Gmail'}
            </Button>
          )}

          <Button size="sm" onClick={() => setIsReminderModalOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Set Reminder
          </Button>
        </div>
      </div>

      {/* Gmail Integration Status Banner */}
      <Card className="border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`p-2 rounded-xl mt-0.5 ${integrationStatus?.googleConnected ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Gmail Integration (Read-Only)
                </span>
                {integrationStatus?.googleConnected ? (
                  <Badge variant="success">Connected</Badge>
                ) : (
                  <Badge variant="neutral">Not Connected</Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {integrationStatus?.googleConnected
                  ? `Authorized as ${integrationStatus.googleEmail || 'Google User'}. Last scanned: ${integrationStatus.lastSyncedAt ? formatDate(integrationStatus.lastSyncedAt) : 'Never'}.`
                  : !loading && !isGmailConfigured
                    ? 'Gmail sync is currently unavailable on this server. You can still track applications and set manual reminders below.'
                    : 'Connect your Gmail account using official Google OAuth to detect interview invitations, assessments, and status updates directly from hiring teams.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {integrationStatus?.googleConnected ? (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleScanInbox}
                  disabled={scanning}
                >
                  <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${scanning ? 'animate-spin' : ''}`} />
                  Scan Now
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDisconnectGmail}
                >
                  Disconnect
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="primary"
                onClick={handleConnectGmail}
                disabled={connecting || !canConnectGmail}
                title={connectDisabledTooltip}
              >
                <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                Connect Google Account
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Human-in-the-Loop Email Status Approval Banner (Module 10) */}
      {pendingEmailProposals.length > 0 && (
        <Card className="border-l-4 border-l-blue-500 bg-blue-50/40 dark:bg-blue-950/20">
          <div className="flex items-center gap-2 mb-2 text-blue-700 dark:text-blue-300 font-semibold text-sm">
            <Mail className="w-4 h-4" />
            Application Updates from Gmail
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
            SAARTHI identified authentic hiring communications. Review the suggested status change before updating your tracker:
          </p>

          <div className="space-y-2.5">
            {pendingEmailProposals.map((item) => (
              <div
                key={item.emailId}
                className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {item.subject}
                    </span>
                    {item.emailLabel && (
                      <Badge variant={item.suggestedStatus === 'Offered' ? 'success' : item.suggestedStatus === 'Rejected' ? 'danger' : 'info'}>
                        {item.emailLabel}
                      </Badge>
                    )}
                  </div>
                  <span className="text-slate-500 dark:text-slate-400">
                    From: {item.from} &bull; Company: <strong className="text-primary-600">{item.detectedCompany}</strong>
                    {' '}➔ Suggested Status: <strong className="text-emerald-600">{item.suggestedStatus}</strong>
                  </span>
                  {item.snippet && (
                    <p className="text-[11px] text-slate-400 mt-1 italic line-clamp-1">
                      "{item.snippet}"
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => handleEmailDecision(item.emailId, 'accept')}
                  >
                    <Check className="w-3.5 h-3.5 mr-1" />
                    Approve Update
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEmailDecision(item.emailId, 'dismiss')}
                  >
                    <X className="w-3.5 h-3.5 mr-1" />
                    Dismiss
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Grid: Notifications and Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* In-App Notifications List */}
        <Card>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary-500" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                In-App Notifications
              </h3>
            </div>
            <button
              onClick={markAllAsRead}
              className="text-xs text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1 font-semibold"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          </div>

          <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
            {uniqueNotifications.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">No notifications</p>
            ) : (
              uniqueNotifications.map((n) => {
                const isApprovalPending =
                  n.type === 'email_detected' &&
                  n.metadata?.emailId &&
                  n.metadata?.actionStatus !== 'accepted' &&
                  n.metadata?.actionStatus !== 'dismissed';

                return (
                  <div
                    key={n._id}
                    onClick={() => markAsRead(n._id)}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                      n.read
                        ? 'border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        : 'border-primary-200 dark:border-primary-800 bg-primary-50/50 dark:bg-primary-950/30 text-slate-900 dark:text-slate-100 font-medium'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold">{n.title}</span>
                      <span className="text-[10px] text-slate-400">{formatDate(n.createdAt)}</span>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400">{n.message}</p>

                    {isApprovalPending && (
                      <div
                        className="flex items-center gap-2 mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-700/60"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleEmailDecision(n.metadata.emailId, 'accept')}
                        >
                          <Check className="w-3 h-3 mr-1" />
                          Approve Status Update
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEmailDecision(n.metadata.emailId, 'dismiss')}
                        >
                          <X className="w-3 h-3 mr-1" />
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Scheduled Reminders List */}
        <Card>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Scheduled Reminders &amp; Deadlines
              </h3>
            </div>
            <span className="text-xs text-slate-400">{reminders.length} Active</span>
          </div>

          <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
            {reminders.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">No scheduled reminders active</p>
            ) : (
              reminders.map((r) => (
                <div
                  key={r._id}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block break-words">
                      {r.title}
                    </span>
                    <span className="text-slate-400 text-[11px]">
                      Due: {formatDate(r.dueDate)} &bull; Type: {r.type}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDeleteReminder(r._id)}
                    className="text-slate-400 hover:text-rose-500 p-1 shrink-0"
                    aria-label="Delete reminder"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Set Reminder Modal */}
      <Modal
        isOpen={isReminderModalOpen}
        onClose={() => setIsReminderModalOpen(false)}
        title="Schedule New Smart Reminder"
        size="md"
      >
        <form onSubmit={handleCreateReminder} className="space-y-4">
          <Input
            label="Reminder Title *"
            name="reminderTitle"
            autoComplete="off"
            spellCheck="true"
            required
            value={reminderTitle}
            onChange={(e) => setReminderTitle(e.target.value)}
            placeholder="e.g. Follow up on Stripe Application"
            className="min-h-[38px] leading-normal"
          />

          <Input
            label="Due Date & Time *"
            name="reminderDueDate"
            type="datetime-local"
            required
            value={reminderDueDate}
            onChange={(e) => setReminderDueDate(e.target.value)}
            className="min-h-[38px] leading-normal"
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Reminder Type
            </label>
            <select
              value={reminderType}
              onChange={(e) => setReminderType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            >
              <option value="follow-up">Follow-Up Email</option>
              <option value="interview">Interview Preparation</option>
              <option value="assessment">Take-home / Coding Assessment Deadline</option>
              <option value="offer-deadline">Offer Decision Expiration</option>
              <option value="custom">Custom Milestone</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsReminderModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Schedule Alert</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default NotificationsPage;
