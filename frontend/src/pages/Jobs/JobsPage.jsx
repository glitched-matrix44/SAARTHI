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
  Calendar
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Job Application Tracker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track, organize, and manage your applications across all stages.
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
        /* KANBAN BOARD VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3.5 overflow-x-auto pb-4">
          {APPLICATION_STATUSES.map((statusObj) => {
            const columnJobs = jobs.filter((j) => j.status === statusObj.id);
            return (
              <div
                key={statusObj.id}
                className="flex flex-col rounded-2xl bg-slate-100/70 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800/80 p-3 min-w-[240px]"
              >
                {/* Column header */}
                <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-200/60 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {statusObj.label}
                    </span>
                    <span className="text-[11px] font-bold px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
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
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 mb-2">
                            <MapPin className="w-3 h-3 flex-shrink-0" />
                            <span>{job.location}</span>
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between mt-1">
                        <select
                          value={job.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleStatusChange(job._id, e.target.value)}
                          className="text-[10px] bg-slate-100 dark:bg-slate-800 rounded px-1.5 py-0.5 border-none focus:ring-0 text-slate-600 dark:text-slate-300"
                        >
                          {APPLICATION_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>{s.label}</option>
                          ))}
                        </select>
                        <span className="text-[10px] text-slate-400">{formatDate(job.appliedDate)}</span>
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
                    <div>{job.title}</div>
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

          <Input
            label="Job Posting URL"
            value={formData.jobUrl}
            onChange={(e) => setFormData({ ...formData, jobUrl: e.target.value })}
            placeholder="https://..."
          />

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
