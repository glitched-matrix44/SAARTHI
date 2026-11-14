import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Skeleton from '../../components/common/Skeleton';
import Badge from '../../components/common/Badge';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  PieChart as PieIcon,
  Lightbulb,
  Award,
  Layers
} from 'lucide-react';

const COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

const AnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await api.get('/analytics/overview');
        setData(res.data.data);
      } catch (err) {
        console.error('Analytics load error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-32" count={3} />
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  const funnelData = data?.funnelData || [];
  const sourceData = data?.sourceBreakdown || [];
  const missingSkills = data?.missingSkills || [];
  const recommendations = data?.recommendations || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Career Intelligence & Pipeline Analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Multi-dimensional metrics calculated using MongoDB aggregation pipelines from your real applications.
        </p>
      </div>

      {/* Top Conversion Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-primary-500">
          <span className="text-xs uppercase font-bold text-slate-400">Total Applications Tracked</span>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
            {data?.totalApplications || 0}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Active and archived pipeline</span>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <span className="text-xs uppercase font-bold text-slate-400">Interview Conversion Rate</span>
          <div className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
            {data?.conversionRates?.interviewRate || 0}%
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">From submissions to interview rounds</span>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <span className="text-xs uppercase font-bold text-slate-400">Offer Conversion Rate</span>
          <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            {data?.conversionRates?.offerRate || 0}%
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">From interview rounds to offer</span>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Application Funnel Chart */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Application Funnel Distribution
            </h3>
            <Layers className="w-4 h-4 text-primary-500" />
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData}>
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    borderRadius: '0.75rem',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Application Source Breakdown */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Application Source Breakdown
            </h3>
            <PieIcon className="w-4 h-4 text-indigo-500" />
          </div>

          <div className="h-64">
            {sourceData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No source data recorded
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourceData}
                    dataKey="count"
                    nameKey="source"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {sourceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Frequently Missing Skills & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
            <BarChart3 className="w-4 h-4 text-rose-500" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Most Frequently Missing Skills Across Target Jobs
            </h3>
          </div>

          <div className="space-y-2">
            {missingSkills.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                Run semantic matching on jobs to compile aggregate skill gap analytics.
              </p>
            ) : (
              missingSkills.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{item.skill}</span>
                  <Badge variant="danger">Required in {item.count} jobs</Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Personalized Career Recommendations
            </h3>
          </div>

          <div className="space-y-3">
            {recommendations.map((rec, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
                <span className="text-amber-500 font-bold">&bull;</span>
                <span>{rec}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsPage;
