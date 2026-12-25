import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import {
  Briefcase,
  Calendar,
  Clock,
  TrendingUp,
  Award,
  CheckCircle,
  AlertCircle,
  FileText,
  ArrowUpRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { formatDate, formatRelativeTime } from '../../utils/formatDate';
import { Link } from 'react-router-dom';

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [statsRes, trendsRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/trends')
        ]);
        setStats(statsRes.data.data);
        setTrends(trendsRes.data.data?.weeklyTrends || []);
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28" count={4} />
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  const counts = stats?.counts || {};
  const conversion = stats?.conversionRates || { interviewRate: 0, offerRate: 0 };

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Overview of your job applications and resume stats.
          </p>
        </div>
        <Link
          to="/jobs"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium transition-colors"
        >
          <Briefcase className="w-4 h-4" />
          Add Job Application
        </Link>
      </div>

      {/* Primary Metric Counter Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{counts.total || 0}</div>
          <span className="text-xs text-slate-400">In pipeline</span>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Applied</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{counts.applied || 0}</div>
          <span className="text-xs text-slate-400">Submitted</span>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Assessment</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{counts.assessment || 0}</div>
          <span className="text-xs text-slate-400">Take-home/Quiz</span>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Interviews</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{counts.interviewing || 0}</div>
          <span className="text-xs text-slate-400">Active rounds</span>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Offers</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{counts.offered || 0}</div>
          <span className="text-xs text-slate-400">Received</span>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Rejected</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{counts.rejected || 0}</div>
          <span className="text-xs text-slate-400">Past roles</span>
        </Card>
      </div>

      {/* Conversion KPI & Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Area Chart */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100">
                Application Velocity (7 Days)
              </h3>
              <p className="text-xs text-slate-400">Daily submissions over the last week</p>
            </div>
            <TrendingUp className="w-5 h-5 text-primary-500" />
          </div>

          <div className="h-64 w-full">
            {trends.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No submissions logged in the last 7 days.
              </div>
            ) : trends.length < 3 ? (
              <div className="h-full flex flex-col justify-center space-y-3 px-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Summary of recorded activity ({trends.length} active day{trends.length === 1 ? '' : 's'} — a trend chart appears once 3+ days are logged):
                </p>
                {trends.map((t) => {
                  const maxCount = Math.max(1, ...trends.map((x) => x.count || 0));
                  const pct = Math.round(((t.count || 0) / maxCount) * 100);
                  return (
                    <div key={t._id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{t._id}</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {t.count} application{t.count === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                        <div className="h-full rounded-full bg-primary-600" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends}>
                  <defs>
                    <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      color: '#f8fafc',
                      borderRadius: '0.375rem',
                      border: 'none',
                      fontSize: '12px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#2563eb"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorApps)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Pipeline Conversion */}
        <Card className="flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100 mb-5">
              Pipeline Conversion
            </h3>

            <div className="space-y-5">
              <div>
                <div className="flex justify-between text-xs font-medium mb-2">
                  <span className="text-slate-600 dark:text-slate-300">Interview Rate</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{conversion.interviewRate}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-primary-600 transition-all duration-300"
                    style={{ width: `${Math.min(100, conversion.interviewRate)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium mb-2">
                  <span className="text-slate-600 dark:text-slate-300">Offer Rate</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{conversion.offerRate}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${Math.min(100, conversion.offerRate)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom Section: Upcoming Interviews (full-width) */}
      <Card>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700/60 mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary-600" />
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
              Upcoming Interviews
            </h3>
          </div>
          <Link to="/interviews/mock" className="text-xs text-primary-600 dark:text-primary-400 hover:underline">
            Practice Mock Interview &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {!stats?.upcomingInterviews || stats.upcomingInterviews.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center col-span-full">No upcoming interviews scheduled</p>
          ) : (
            stats.upcomingInterviews.map((iv) => (
              <div
                key={iv._id}
                className="p-3 rounded-md bg-slate-50 dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-2"
              >
                <div className="overflow-hidden">
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{iv.title}</h4>
                  <span className="text-[11px] text-slate-400 block truncate">
                    {iv.jobId?.company} &bull; {iv.jobId?.title}
                  </span>
                </div>
                <Badge variant="primary" className="shrink-0">{formatDate(iv.startTime)}</Badge>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};

export default DashboardPage;
