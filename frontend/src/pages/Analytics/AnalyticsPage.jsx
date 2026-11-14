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
  Cell,
  Legend
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  PieChart as PieIcon,
  Lightbulb,
  Award,
  Layers,
  Users,
  Target,
  Briefcase,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight
} from 'lucide-react';

const COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

const StatCard = ({ label, value, sub, colorClass, icon: Icon, denomLabel }) => (
  <Card className={`border-l-4 ${colorClass}`}>
    <div className="flex items-start justify-between">
      <div className="flex-1 min-w-0">
        <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wide">{label}</span>
        <div className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 leading-none">
          {value}
        </div>
        {sub && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">{sub}</span>
        )}
        {denomLabel && (
          <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 block">{denomLabel}</span>
        )}
      </div>
      {Icon && (
        <div className="ml-3 flex-shrink-0">
          <Icon className="w-5 h-5 text-slate-300 dark:text-slate-600" />
        </div>
      )}
    </div>
  </Card>
);

const ConversionCard = ({ label, rate, numerator, denominator, colorClass, icon: Icon }) => (
  <Card>
    <div className="flex items-center gap-2 mb-2">
      {Icon && <Icon className="w-4 h-4 text-slate-400" />}
      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{label}</span>
    </div>
    <div className={`text-2xl font-extrabold ${colorClass}`}>{rate}%</div>
    <div className="mt-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5">
      <div
        className={`h-1.5 rounded-full transition-all ${colorClass.includes('emerald') ? 'bg-emerald-500' : colorClass.includes('amber') ? 'bg-amber-500' : colorClass.includes('rose') ? 'bg-rose-500' : 'bg-indigo-500'}`}
        style={{ width: `${Math.min(rate, 100)}%` }}
      />
    </div>
    <div className="text-[10px] text-slate-400 mt-1.5">
      {numerator} of {denominator} applications
    </div>
  </Card>
);

const CustomFunnelTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800 text-slate-100 rounded-xl px-3 py-2 text-xs shadow-lg border border-slate-700">
        <p className="font-bold">{payload[0].payload.stage || payload[0].payload.milestone}</p>
        <p className="text-slate-300">{payload[0].value} applications</p>
      </div>
    );
  }
  return null;
};

const AnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await api.get('/analytics/overview');
        setData(res.data.data);
      } catch (err) {
        console.error('Analytics load error:', err);
        setError('Failed to load analytics. Ensure the backend is running and you have submitted applications.');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-28" />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
        <Skeleton className="h-56" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <XCircle className="w-10 h-10 text-rose-400 mx-auto mb-3" />
          <p className="text-sm text-slate-500 dark:text-slate-400">{error}</p>
        </div>
      </div>
    );
  }

  const lm = data?.lifetimeMetrics || {};
  const cr = data?.conversionRates || {};
  const currentFunnelData = data?.currentFunnelData || [];
  const lifetimeFunnelData = data?.lifetimeFunnelData || [];
  const sourceBreakdown = data?.sourceBreakdown || [];
  const companyStats = data?.companyStats || [];
  const roleStats = data?.roleStats || [];
  const monthlyTrends = (data?.monthlyTrends || []).map(m => ({
    ...m,
    month: m._id ? m._id.slice(0, 7) : 'Unknown'
  }));
  const missingSkills = data?.missingSkills || [];
  const recommendations = data?.recommendations || [];
  const totalTracked = lm.totalTracked || data?.totalApplications || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Career Intelligence &amp; Pipeline Analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Lifetime metrics and stage-to-stage conversion rates calculated from your real application history via MongoDB aggregation pipelines.
        </p>
      </div>

      {/* Row 1 – Lifetime Milestone Stats */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Lifetime Milestone Counts</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <StatCard label="Total Tracked" value={lm.totalTracked ?? 0} icon={Layers} colorClass="border-l-slate-400" sub="All applications" />
          <StatCard label="Ever Applied" value={lm.everApplied ?? 0} icon={Briefcase} colorClass="border-l-blue-400" sub="Submitted" />
          <StatCard label="Assessment" value={lm.everAssessed ?? 0} icon={Target} colorClass="border-l-purple-400" sub="Reached stage" />
          <StatCard label="Interviewed" value={lm.everInterviewed ?? 0} icon={Users} colorClass="border-l-amber-400" sub="Reached stage" />
          <StatCard label="Offered" value={lm.everOffered ?? 0} icon={Award} colorClass="border-l-emerald-400" sub="Received offer" />
          <StatCard label="Rejected" value={lm.everRejected ?? 0} icon={XCircle} colorClass="border-l-rose-400" sub="Lifetime count" />
          <StatCard label="Withdrawn" value={lm.everWithdrawn ?? 0} icon={Clock} colorClass="border-l-orange-400" sub="Lifetime count" />
        </div>
      </div>

      {/* Row 2 – Stage-to-Stage Conversion Rates */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Stage-to-Stage Conversion Rates</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <ConversionCard
            label="Application → Interview"
            rate={cr.submittedToInterviewRate ?? 0}
            numerator={lm.everInterviewed ?? 0}
            denominator={lm.everApplied ?? 0}
            colorClass="text-amber-600 dark:text-amber-400"
            icon={TrendingUp}
          />
          <ConversionCard
            label="Assessment → Interview"
            rate={cr.assessmentToInterviewRate ?? 0}
            numerator={lm.everInterviewed ?? 0}
            denominator={lm.everAssessed ?? 0}
            colorClass="text-indigo-600 dark:text-indigo-400"
            icon={ArrowRight}
          />
          <ConversionCard
            label="Interview → Offer"
            rate={cr.interviewToOfferRate ?? 0}
            numerator={lm.everOffered ?? 0}
            denominator={lm.everInterviewed ?? 0}
            colorClass="text-emerald-600 dark:text-emerald-400"
            icon={CheckCircle}
          />
          <ConversionCard
            label="Overall Offer Rate"
            rate={cr.offerRate ?? 0}
            numerator={lm.everOffered ?? 0}
            denominator={totalTracked}
            colorClass="text-emerald-600 dark:text-emerald-400"
            icon={Award}
          />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-2 gap-3 mt-3">
          <ConversionCard
            label="Lifetime Rejection Rate"
            rate={cr.rejectionRate ?? 0}
            numerator={lm.everRejected ?? 0}
            denominator={totalTracked}
            colorClass="text-rose-600 dark:text-rose-400"
            icon={TrendingDown}
          />
          <ConversionCard
            label="Withdrawal Rate"
            rate={cr.withdrawalRate ?? 0}
            numerator={lm.everWithdrawn ?? 0}
            denominator={totalTracked}
            colorClass="text-orange-600 dark:text-orange-400"
            icon={XCircle}
          />
        </div>
      </div>

      {/* Row 3 – Funnel Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Current Status Distribution */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Current Status Distribution</h3>
              <p className="text-[11px] text-slate-400">Where applications stand right now</p>
            </div>
            <Layers className="w-4 h-4 text-primary-500" />
          </div>
          <div className="h-56">
            {currentFunnelData.every(d => d.count === 0) ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">No active applications</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={currentFunnelData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                  <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={28} />
                  <Tooltip content={<CustomFunnelTooltip />} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {currentFunnelData.map((entry, index) => (
                      <Cell key={`cf-${index}`} fill={entry.fill || COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Lifetime Milestone Funnel */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Lifetime Milestone Reach</h3>
              <p className="text-[11px] text-slate-400">Historical pipeline – includes past statuses</p>
            </div>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="h-56">
            {lifetimeFunnelData.every(d => d.count === 0) ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={lifetimeFunnelData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                  <XAxis dataKey="milestone" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={28} />
                  <Tooltip content={<CustomFunnelTooltip />} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {lifetimeFunnelData.map((entry, index) => (
                      <Cell key={`lf-${index}`} fill={entry.fill || COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Row 4 – Monthly Trends */}
      {monthlyTrends.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Monthly Application Volume</h3>
              <p className="text-[11px] text-slate-400">Applications tracked per calendar month</p>
            </div>
            <BarChart3 className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrends} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={28} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    border: '1px solid #334155'
                  }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[5, 5, 0, 0]} name="Applications" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Row 5 – Source Breakdown + Application Source pie */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Application Source Breakdown</h3>
              <p className="text-[11px] text-slate-400">Where you're applying from</p>
            </div>
            <PieIcon className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="h-56">
            {sourceBreakdown.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No source data — set a source when adding applications
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourceBreakdown}
                    dataKey="count"
                    nameKey="source"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {sourceBreakdown.map((entry, index) => (
                      <Cell key={`src-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Missing Skills */}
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
      </div>

      {/* Row 6 – Company + Role Performance Tables */}
      {(companyStats.length > 0 || roleStats.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Company Stats Table */}
          {companyStats.length > 0 && (
            <Card>
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
                <Briefcase className="w-4 h-4 text-blue-500" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Company-wise Performance (Top 10)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-slate-400 uppercase text-[10px] tracking-wide">
                      <th className="text-left pb-2 font-semibold">Company</th>
                      <th className="text-center pb-2 font-semibold">Applied</th>
                      <th className="text-center pb-2 font-semibold">Interviews</th>
                      <th className="text-center pb-2 font-semibold">Offers</th>
                      <th className="text-right pb-2 font-semibold">Interview %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {companyStats.map((c, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                        <td className="py-2 font-semibold text-slate-800 dark:text-slate-200 max-w-[120px] truncate">{c.company || 'Unknown'}</td>
                        <td className="py-2 text-center text-slate-600 dark:text-slate-400">{c.total}</td>
                        <td className="py-2 text-center text-amber-600 dark:text-amber-400 font-medium">{c.interviews}</td>
                        <td className="py-2 text-center text-emerald-600 dark:text-emerald-400 font-medium">{c.offers}</td>
                        <td className="py-2 text-right">
                          <span className={`font-bold ${c.interviewRate >= 50 ? 'text-emerald-600' : c.interviewRate >= 25 ? 'text-amber-600' : 'text-slate-500'}`}>
                            {c.interviewRate}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Role Stats Table */}
          {roleStats.length > 0 && (
            <Card>
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
                <Target className="w-4 h-4 text-purple-500" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Role-wise Performance (Top 10)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-slate-400 uppercase text-[10px] tracking-wide">
                      <th className="text-left pb-2 font-semibold">Role / Title</th>
                      <th className="text-center pb-2 font-semibold">Applied</th>
                      <th className="text-center pb-2 font-semibold">Interviews</th>
                      <th className="text-right pb-2 font-semibold">Offers</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {roleStats.map((r, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                        <td className="py-2 font-semibold text-slate-800 dark:text-slate-200 max-w-[150px] truncate">{r.role || 'Unknown'}</td>
                        <td className="py-2 text-center text-slate-600 dark:text-slate-400">{r.total}</td>
                        <td className="py-2 text-center text-amber-600 dark:text-amber-400 font-medium">{r.interviews}</td>
                        <td className="py-2 text-right text-emerald-600 dark:text-emerald-400 font-bold">{r.offers}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Row 7 – Personalized Recommendations */}
      <Card>
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
          <Lightbulb className="w-4 h-4 text-amber-500" />
          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            Personalized Career Recommendations
          </h3>
          <span className="ml-auto text-[10px] text-slate-400 font-medium">Generated from your real application data</span>
        </div>
        <div className="space-y-3">
          {recommendations.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              Add more applications to generate personalized recommendations.
            </p>
          ) : (
            recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5"
              >
                <span className="text-amber-500 font-bold mt-0.5">•</span>
                <span>{rec}</span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};

export default AnalyticsPage;
