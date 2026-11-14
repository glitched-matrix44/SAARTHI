import React, { useState, useEffect } from 'react';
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
  Plus
} from 'lucide-react';
import { formatDate } from '../../utils/formatDate';

const NotificationsPage = () => {
  const { notifications, markAsRead, markAllAsRead, refreshNotifications } = useNotification();
  const [reminders, setReminders] = useState([]);
  const [emailStatus, setEmailStatus] = useState(null);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDueDate, setReminderDueDate] = useState('');
  const [reminderType, setReminderType] = useState('follow-up');
  const [loading, setLoading] = useState(true);
  const { showToast } = useNotification();

  const fetchData = async () => {
    try {
      const [remRes, intRes] = await Promise.all([
        api.get('/notifications/reminders'),
        api.get('/integrations/status')
      ]);
      setReminders(remRes.data.data || []);
      setEmailStatus(intRes.data.data);
    } catch (err) {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateReminder = async (e) => {
    e.preventDefault();
    if (!reminderTitle || !reminderDueDate) return;

    try {
      await api.post('/notifications/reminders', {
        title: reminderTitle,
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

  const handleEmailDecision = async (emailId, decision) => {
    try {
      await api.post('/integrations/gmail/decision', { emailId, decision });
      showToast(`Update ${decision === 'accept' ? 'approved & applied' : 'dismissed'}`, 'success');
      fetchData();
    } catch (err) {
      showToast('Failed to process approval', 'error');
    }
  };

  const handleScanInbox = async () => {
    try {
      const res = await api.post('/integrations/gmail/scan');
      showToast('Inbox scan completed for job emails', 'info');
      fetchData();
      refreshNotifications();
    } catch (err) {
      showToast('Failed to scan inbox', 'error');
    }
  };

  const pendingEmailProposals = (emailStatus?.detectedEmails || []).filter(
    (e) => e.userActionTaken === 'pending'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Notifications & Smart Reminders
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            BullMQ background alert schedule, follow-up deadlines, and email intelligence approvals.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleScanInbox}>
            <Mail className="w-4 h-4 mr-1.5" />
            Scan Gmail Inbox
          </Button>
          <Button size="sm" onClick={() => setIsReminderModalOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Set Reminder
          </Button>
        </div>
      </div>

      {/* Human-in-the-Loop Email Status Approval Banner (Module 10) */}
      {pendingEmailProposals.length > 0 && (
        <Card className="border-l-4 border-l-blue-500 bg-blue-50/40 dark:bg-blue-950/20">
          <div className="flex items-center gap-2 mb-2 text-blue-700 dark:text-blue-300 font-bold text-sm">
            <Mail className="w-4 h-4" />
            Gmail Application Status Updates Detected (Human-in-the-Loop Approval Required)
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
            ApplyIQ detected candidate emails from hiring teams. Please confirm whether to update the status in your tracker:
          </p>

          <div className="space-y-2.5">
            {pendingEmailProposals.map((item) => (
              <div
                key={item.emailId}
                className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900 dark:text-slate-100 block">
                    {item.subject}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    From: {item.from} &bull; Proposes moving <strong className="text-primary-600">{item.detectedCompany}</strong> to <strong className="text-emerald-600">{item.suggestedStatus}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2">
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
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">No notifications</p>
            ) : (
              notifications.map((n) => (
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
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Scheduled Reminders List */}
        <Card>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Scheduled Reminders & Follow-Ups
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
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">
                      {r.title}
                    </span>
                    <span className="text-slate-400 text-[11px]">
                      Due: {formatDate(r.dueDate)} &bull; Type: {r.type}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDeleteReminder(r._id)}
                    className="text-slate-400 hover:text-rose-500 p-1"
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
            required
            value={reminderTitle}
            onChange={(e) => setReminderTitle(e.target.value)}
            placeholder="e.g. Follow up on Stripe Application"
          />

          <Input
            label="Due Date & Time *"
            type="datetime-local"
            required
            value={reminderDueDate}
            onChange={(e) => setReminderDueDate(e.target.value)}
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
