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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Career Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time pipeline overview, interview conversions, and upcoming milestones.
          </p>
        </div>
        <Link
          to="/jobs"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-sm transition-all"
        >
          <Briefcase className="w-4 h-4" />
          Add Job Application
        </Link>
      </div>

      {/* Primary Metric Counter Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <Card className="p-4 border-l-4 border-l-primary-500">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total</span>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{counts.total || 0}</div>
          <span className="text-[11px] text-slate-400">In pipeline</span>
        </Card>

        <Card className="p-4 border-l-4 border-l-blue-500">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Applied</span>
          <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1">{counts.applied || 0}</div>
          <span className="text-[11px] text-slate-400">Submitted</span>
        </Card>

        <Card className="p-4 border-l-4 border-l-purple-500">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Assessment</span>
          <div className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 mt-1">{counts.assessment || 0}</div>
          <span className="text-[11px] text-slate-400">Take-home/Quiz</span>
        </Card>

        <Card className="p-4 border-l-4 border-l-amber-500">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Interviews</span>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">{counts.interviewing || 0}</div>
          <span className="text-[11px] text-slate-400">Active rounds</span>
        </Card>

        <Card className="p-4 border-l-4 border-l-emerald-500">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Offers</span>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{counts.offered || 0}</div>
          <span className="text-[11px] text-slate-400">Received</span>
        </Card>

        <Card className="p-4 border-l-4 border-l-rose-500">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Rejected</span>
          <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">{counts.rejected || 0}</div>
          <span className="text-[11px] text-slate-400">Past roles</span>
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
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends}>
                  <defs>
                    <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      color: '#f8fafc',
                      borderRadius: '0.75rem',
                      border: 'none',
                      fontSize: '12px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorApps)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Intelligence Conversion Meters */}
        <Card className="flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100 mb-1">
              Funnel Conversion Intelligence
            </h3>
            <p className="text-xs text-slate-400 mb-6">Calculated from your verified pipeline activity</p>

            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-2">
                  <span className="text-slate-600 dark:text-slate-300">Interview Rate</span>
                  <span className="text-primary-600 dark:text-primary-400">{conversion.interviewRate}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary-500 to-indigo-500 transition-all duration-500"
                    style={{ width: `${Math.min(100, conversion.interviewRate)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">Industry benchmark: 10% - 20%</span>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-2">
                  <span className="text-slate-600 dark:text-slate-300">Offer Rate</span>
                  <span className="text-emerald-600 dark:text-emerald-400">{conversion.offerRate}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, conversion.offerRate)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">Industry benchmark: 20% - 35%</span>
              </div>
            </div>
          </div>

          <div className="p-3.5 mt-6 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-0.5">Career Tip</span>
            <span className="text-slate-500 dark:text-slate-400">
              Tailoring resume keywords for your top 3 target companies can increase your interview conversion by up to 40%.
            </span>
          </div>
        </Card>
      </div>

      {/* Bottom Section: Upcoming Interviews & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Interviews */}
        <Card>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700/60 mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary-500" />
              <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                Upcoming Interviews
              </h3>
            </div>
            <Link to="/interviews/mock" className="text-xs text-primary-600 dark:text-primary-400 hover:underline">
              Practice Mock Interview &rarr;
            </Link>
          </div>

          <div className="space-y-3">
            {!stats?.upcomingInterviews || stats.upcomingInterviews.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No upcoming interviews scheduled</p>
            ) : (
              stats.upcomingInterviews.map((iv) => (
                <div
                  key={iv._id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">{iv.title}</h4>
                    <span className="text-[11px] text-slate-400">
                      {iv.jobId?.company} &bull; {iv.jobId?.title}
                    </span>
                  </div>
                  <Badge variant="primary">{formatDate(iv.startTime)}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Recent Activities */}
        <Card>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700/60 mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                Recent Activity
              </h3>
            </div>
            <span className="text-[11px] text-slate-400">Live Audit Trail</span>
          </div>

          <div className="space-y-3">
            {!stats?.recentActivities || stats.recentActivities.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No recent activity logged</p>
            ) : (
              stats.recentActivities.slice(0, 5).map((act) => (
                <div key={act._id} className="flex items-start justify-between text-xs py-1.5 border-b border-slate-50 dark:border-slate-800/40 last:border-none">
                  <div>
                    <p className="font-medium text-slate-800 dark:text-slate-200">{act.description}</p>
                    <span className="text-[10px] text-slate-400">{act.action}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">{formatRelativeTime(act.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DashboardPage;
