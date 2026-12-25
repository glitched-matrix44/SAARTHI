import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import Skeleton from '../../components/common/Skeleton';
import { useNotification } from '../../context/NotificationContext';
import {
  Plus,
  Search,
  Filter,
  Columns,
  List,
  Building2,
  MapPin,
  DollarSign,
  Trash2,
  Edit,
  ExternalLink,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  XCircle,
  Loader2,
  ShieldCheck,
  ShieldAlert
} from 'lucide-react';
import { APPLICATION_STATUSES, APPLICATION_SOURCES, EMPLOYMENT_TYPES } from '../../constants';
import { formatDate } from '../../utils/formatDate';

const JobsPage = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' or 'list'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const { showToast } = useNotification();

  // Job Posting URL verification state
  const [urlError, setUrlError] = useState('');
  const [isVerifyingUrl, setIsVerifyingUrl] = useState(false);
  const [urlVerification, setUrlVerification] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    company: '',
    title: '',
    description: '',
    jobUrl: '',
    salaryMin: '',
    salaryMax: '',
    location: 'Remote',
    employmentType: 'full-time',
    applicationSource: 'LinkedIn',
    status: 'Saved',
    notes: '',
  });

  const validateUrlFormat = (str) => {
    if (!str || !str.trim()) return { valid: true, error: null };
    const trimmed = str.trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      return { valid: false, error: 'URL must begin with http:// or https://' };
    }
    try {
      const url = new URL(trimmed);
      if (url.username || url.password) {
        return { valid: false, error: 'URLs with embedded credentials are not allowed' };
      }
      if (!url.hostname || !url.hostname.includes('.') || url.hostname.endsWith('.')) {
        return { valid: false, error: 'Please enter a valid domain (e.g. https://example.com/job/123)' };
      }
      return { valid: true, error: null };
    } catch (err) {
      return { valid: false, error: 'Invalid URL format' };
    }
  };

  const handleUrlChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, jobUrl: val });
    const check = validateUrlFormat(val);
    setUrlError(check.error || '');
    if (!val.trim()) {
      setUrlVerification(null);
    }
  };

  const handleVerifyUrl = async () => {
    if (!formData.jobUrl || !formData.jobUrl.trim()) return;
    const check = validateUrlFormat(formData.jobUrl);
    if (!check.valid) {
      setUrlError(check.error);
      return;
    }
    setUrlError('');
    setIsVerifyingUrl(true);
    try {
      const res = await api.post('/jobs/verify-url', { url: formData.jobUrl.trim() });
      setUrlVerification(res.data.data);
      if (res.data.data.status === 'verified_job') {
        showToast('Job posting URL verified active!', 'success');
      } else if (res.data.data.status === 'expired_or_removed') {
        showToast('Warning: This job posting appears closed or expired', 'warning');
      } else if (res.data.data.status === 'unrelated_page') {
        showToast('Notice: Reachable website, but no job description detected', 'info');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to verify URL reachability';
      setUrlVerification({
        status: err.response?.data?.data?.status || 'unreachable',
        message: msg
      });
      showToast(msg, 'error');
    } finally {
      setIsVerifyingUrl(false);
    }
  };

  const fetchJobs = async () => {
    try {
      const res = await api.get('/jobs', {
        params: { search, status: statusFilter }
      });
      setJobs(res.data.data || []);
    } catch (err) {
      showToast('Error loading jobs', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [search, statusFilter]);

  const handleOpenAddModal = () => {
    setEditingJob(null);
    setUrlError('');
    setUrlVerification(null);
    setIsVerifyingUrl(false);
    setFormData({
      company: '',
      title: '',
      description: '',
      jobUrl: '',
      salaryMin: '',
      salaryMax: '',
      location: 'Remote',
      employmentType: 'full-time',
      applicationSource: 'LinkedIn',
      status: 'Saved',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (job) => {
    setEditingJob(job);
    setUrlError('');
    setUrlVerification(job.urlVerification || null);
    setIsVerifyingUrl(false);
    setFormData({
      company: job.company,
      title: job.title,
      description: job.description || '',
      jobUrl: job.jobUrl || '',
      salaryMin: job.salaryMin || '',
      salaryMax: job.salaryMax || '',
      location: job.location || 'Remote',
      employmentType: job.employmentType || 'full-time',
      applicationSource: job.applicationSource || 'LinkedIn',
      status: job.status,
      notes: job.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (formData.jobUrl && formData.jobUrl.trim()) {
      const check = validateUrlFormat(formData.jobUrl);
      if (!check.valid) {
        setUrlError(check.error);
        showToast(check.error, 'error');
        return;
      }
    }

    try {
      if (editingJob) {
        await api.put(`/jobs/${editingJob._id}`, formData);
        showToast('Job application updated', 'success');
      } else {
        await api.post('/jobs', formData);
        showToast('Job application added to tracker', 'success');
      }
      setIsModalOpen(false);
      fetchJobs();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save job application', 'error');
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm('Are you sure you want to delete this job application?')) return;
    try {
      await api.delete(`/jobs/${jobId}`);
      showToast('Job application removed', 'success');
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
    } catch (err) {
      showToast('Error deleting job', 'error');
    }
  };

  const handleStatusChange = async (jobId, newStatus) => {
    try {
      await api.patch(`/jobs/${jobId}/status`, { status: newStatus });
      setJobs((prev) =>
        prev.map((j) => (j._id === jobId ? { ...j, status: newStatus } : j))
      );
      showToast(`Moved to ${newStatus}`, 'info');
    } catch (err) {
      showToast('Error updating status', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Job Tracker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage your job applications.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* View mode toggle */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              Kanban
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Table
            </button>
          </div>

          <Button onClick={handleOpenAddModal} size="sm">
            <Plus className="w-4 h-4 mr-1.5" />
            Add Application
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search company, job title, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none"
        >
          <option value="all">All Statuses</option>
          {APPLICATION_STATUSES.map((st) => (
            <option key={st.id} value={st.id}>{st.label}</option>
          ))}
        </select>
      </div>

      {/* Main Content Area: Kanban or List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-96" count={4} />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No job applications found"
          description="Track your first position to begin monitoring interview conversions and resume matches."
          action={<Button onClick={handleOpenAddModal}>Add Your First Job</Button>}
        />
      ) : viewMode === 'kanban' ? (
        /* KANBAN BOARD VIEW — horizontally scrollable with distinct column color themes */
        <div className="flex gap-4 overflow-x-auto pb-4 items-start">
          {APPLICATION_STATUSES.map((statusObj) => {
            const columnJobs = jobs.filter((j) => j.status === statusObj.id);
            const colThemes = {
              Saved: {
                wrap: 'bg-slate-50 border-slate-200 dark:bg-zinc-900/70 dark:border-zinc-800',
                header: 'text-slate-700 dark:text-zinc-200',
                badge: 'bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
              },
              Applied: {
                wrap: 'bg-sky-50/70 border-sky-200 dark:bg-sky-950/20 dark:border-sky-900/50',
                header: 'text-sky-800 dark:text-sky-300',
                badge: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200'
              },
              Assessment: {
                wrap: 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/50',
                header: 'text-amber-800 dark:text-amber-300',
                badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
              },
              Interviewing: {
                wrap: 'bg-violet-50/70 border-violet-200 dark:bg-violet-950/20 dark:border-violet-900/50',
                header: 'text-violet-800 dark:text-violet-300',
                badge: 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200'
              },
              Offered: {
                wrap: 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/50',
                header: 'text-emerald-800 dark:text-emerald-300',
                badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
              },
              Rejected: {
                wrap: 'bg-rose-50/70 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/50',
                header: 'text-rose-800 dark:text-rose-300',
                badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
              },
              Withdrawn: {
                wrap: 'bg-stone-50 border-stone-200 dark:bg-stone-900/40 dark:border-stone-800',
                header: 'text-stone-700 dark:text-stone-300',
                badge: 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300'
              }
            };
            const theme = colThemes[statusObj.id] || colThemes.Saved;
            return (
              <div
                key={statusObj.id}
                className={`flex flex-col rounded-md border p-3 min-w-[275px] w-[275px] shrink-0 ${theme.wrap}`}
              >
                {/* Column header */}
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-black/5 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold ${theme.header}`}>
                      {statusObj.label}
                    </span>
                    <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${theme.badge}`}>
                      {columnJobs.length}
                    </span>
                  </div>
                </div>

                {/* Job Cards in Column */}
                <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[72vh] pr-1">
                  {columnJobs.map((job) => (
                    <Card
                      key={job._id}
                      hover
                      className="p-3.5 shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col justify-between cursor-pointer"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1 mb-1">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                            {job.title}
                          </h4>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEditModal(job);
                              }}
                              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteJob(job._id);
                              }}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                          <Building2 className="w-3 h-3 flex-shrink-0" />
                          <span className="font-medium truncate">{job.company}</span>
                        </div>

                        {job.location && (
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 mb-1.5">
                            <MapPin className="w-3 h-3 flex-shrink-0" />
                            <span>{job.location}</span>
                          </div>
                        )}

                        {job.jobUrl && (
                          <div className="flex items-center gap-1.5 text-[10px] mb-2">
                            <a
                              href={job.jobUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1 font-medium truncate max-w-[130px]"
                            >
                              <ExternalLink className="w-3 h-3 flex-shrink-0" />
                              <span>Posting Link</span>
                            </a>
                            {job.urlVerification?.status === 'verified_job' && (
                              <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400 font-bold" title="Verified active job posting">
                                <CheckCircle2 className="w-3 h-3" />
                              </span>
                            )}
                            {job.urlVerification?.status === 'expired_or_removed' && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300" title="Job posting may be expired">
                                Expired
                              </span>
                            )}
                            {job.urlVerification?.status === 'unrelated_page' && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300" title="Reachable website">
                                Site
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-1.5 mt-1">
                        <select
                          value={job.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleStatusChange(job._id, e.target.value)}
                          className="w-full text-[10px] bg-slate-100 dark:bg-slate-800 rounded px-1.5 py-1 border border-transparent dark:border-slate-700 focus:ring-0 text-slate-700 dark:text-slate-300"
                        >
                          {APPLICATION_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>{s.label}</option>
                          ))}
                        </select>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap">
                          {formatDate(job.appliedDate)}
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE LIST VIEW */
        <Card className="overflow-x-auto p-0 border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-4">Company & Title</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Applied Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {jobs.map((job) => (
                <tr key={job._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                    <div className="flex items-center gap-1.5">
                      <span>{job.title}</span>
                      {job.jobUrl && (
                        <a
                          href={job.jobUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-600 dark:text-primary-400 hover:text-primary-700"
                          title="Open original job posting"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {job.urlVerification?.status === 'verified_job' && (
                        <span title="Verified active job posting">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500 inline" />
                        </span>
                      )}
                      {job.urlVerification?.status === 'expired_or_removed' && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300" title="Job posting may be expired">
                          Expired
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-normal text-slate-400">{job.company}</span>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={job.status}
                      onChange={(e) => handleStatusChange(job._id, e.target.value)}
                      className="text-xs bg-slate-100 dark:bg-slate-800 rounded-lg px-2 py-1 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                    >
                      {APPLICATION_STATUSES.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{job.location}</td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{job.applicationSource}</td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{formatDate(job.appliedDate)}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      onClick={() => handleOpenEditModal(job)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                    >
                      <Edit className="w-4 h-4 inline" />
                    </button>
                    <button
                      onClick={() => handleDeleteJob(job._id)}
                      className="text-slate-400 hover:text-rose-500 p-1"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Add / Edit Job Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingJob ? 'Edit Application' : 'Track New Job Application'}
        size="lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Company Name *"
              required
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
              placeholder="e.g. Google, Stripe, Linear"
            />
            <Input
              label="Job Title *"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Senior Software Engineer"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Source
              </label>
              <select
                value={formData.applicationSource}
                onChange={(e) => setFormData({ ...formData, applicationSource: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              >
                {APPLICATION_SOURCES.map((src) => (
                  <option key={src} value={src}>{src}</option>
                ))}
              </select>
            </div>

            <Input
              label="Location"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="e.g. Remote, San Francisco"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Job Posting URL
              </label>
              {formData.jobUrl && !urlError && (
                <button
                  type="button"
                  onClick={handleVerifyUrl}
                  disabled={isVerifyingUrl}
                  className="text-[11px] text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1 font-semibold disabled:opacity-50"
                >
                  {isVerifyingUrl ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" /> Verifying reachability...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3 h-3" /> Verify Link
                    </>
                  )}
                </button>
              )}
            </div>

            <Input
              value={formData.jobUrl}
              onChange={handleUrlChange}
              placeholder="https://careers.company.com/job/12345"
              error={urlError}
              helperText={!urlError && !urlVerification ? "Must start with http:// or https:// and link to an active job posting" : ""}
            />

            {/* URL Verification Result Badge & Warning — only shown when Verify Link ran and returned a meaningful status */}
            {urlVerification && urlVerification.status && urlVerification.status !== 'not_verified' && (
              <div
                className={`mt-2 p-2.5 rounded-md text-xs flex items-start gap-2 border ${
                  urlVerification.status === 'verified_job'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : urlVerification.status === 'expired_or_removed'
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                    : urlVerification.status === 'unrelated_page'
                    ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 border-blue-200 dark:border-blue-800'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                }`}
              >
                {urlVerification.status === 'verified_job' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                ) : urlVerification.status === 'expired_or_removed' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                ) : urlVerification.status === 'unrelated_page' ? (
                  <AlertCircle className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1 leading-tight">
                  <span className="font-semibold block">{urlVerification.message}</span>
                  {urlVerification.matchedIndicators?.length > 0 && (
                    <span className="text-[10px] opacity-80 block mt-1">
                      Matched job criteria: {urlVerification.matchedIndicators.join(', ')}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Job Description (Used for AI Matching)
            </label>
            <textarea
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
              placeholder="Paste job description requirements and qualifications here..."
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-700">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editingJob ? 'Save Changes' : 'Add to Pipeline'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default JobsPage;
