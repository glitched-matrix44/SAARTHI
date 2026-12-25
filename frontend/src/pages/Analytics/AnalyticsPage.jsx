import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Skeleton from '../../components/common/Skeleton';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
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
  LineChart,
  Line,
  Legend
} from 'recharts';
import {
  Layers,
  TrendingUp,
  Target,
  Award,
  BarChart3,
  PieChart as PieIcon,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  XCircle,
  BookOpen,
  PlayCircle
} from 'lucide-react';

const DIST_COLORS = ['#64748b', '#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444'];

const AnalyticsPage = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSkillModal, setSelectedSkillModal] = useState(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/analytics/overview');
      setData(res?.data?.data ?? null);
    } catch (err) {
      console.error('Analytics load error:', err);
      setError(err?.response?.data?.message || 'Unable to load analytics from the backend. Please retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-64" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-10 text-center space-y-3">
        <XCircle className="w-10 h-10 text-rose-400 mx-auto" />
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Could not load analytics</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {error || 'No analytics response received.'}
        </p>
        <Button size="sm" onClick={fetchAnalytics}>
          <RefreshCw className="w-4 h-4 mr-1.5" />
          Retry
        </Button>
      </Card>
    );
  }

  const kpis = data.kpis || {};
  const funnelStages = Array.isArray(data.funnelStages) ? data.funnelStages : [];
  const stageConversions = data.stageConversions || {};
  const highestDropOff = data.highestDropOffStage || null;
  const currentDistribution = Array.isArray(data.currentDistribution) ? data.currentDistribution : [];
  const monthlyTrends = Array.isArray(data.monthlyTrends) ? data.monthlyTrends : [];
  const insights = data.performanceInsights || { observations: [] };
  const groupedStrong = data.skills?.groupedStrongMatches || {};
  const groupedMissing = data.skills?.groupedMissingSkills || {};
  const strongCount = data.skills?.strongMatches?.length || 0;
  const missingCount = data.skills?.missingHighDemandSkills?.length || 0;
  const upskillingQueue = Array.isArray(data.priorityUpskillingQueue) ? data.priorityUpskillingQueue : [];
  const readiness = data.readiness || {};
  const readinessHistory = Array.isArray(readiness.history) ? readiness.history : [];

  const nonZeroDist = currentDistribution.filter((d) => d.count > 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Application funnel, skill gaps, and readiness metrics.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={fetchAnalytics}>
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Refresh
        </Button>
      </div>

      {/* Zero-Data Onboarding Banner */}
      {(kpis.totalTracked ?? 0) === 0 && (kpis.matchesAnalyzed ?? 0) === 0 && !readiness.hasResume && (
        <Card className="border-l-4 border-l-primary-500 bg-primary-50/40 dark:bg-primary-950/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                Welcome to Career Intelligence
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                Start by uploading a resume, logging an application, or running a job match. All 8 sections populate strictly from your real data.
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button size="sm" variant="outline" onClick={() => navigate('/resume')}>Upload Resume</Button>
              <Button size="sm" onClick={() => navigate('/jobs')}>Add Job</Button>
            </div>
          </div>
        </Card>
      )}

      {/* ─── SECTION 1: Career Overview KPIs ─── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-slate-500">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] uppercase font-bold text-slate-400">Total Tracked Applications</span>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                {kpis.totalTracked ?? 0}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
                {kpis.activeCount ?? 0} Active · {kpis.closedCount ?? 0} Closed
              </span>
            </div>
            <Layers className="w-5 h-5 text-slate-300 dark:text-slate-600" />
          </div>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] uppercase font-bold text-slate-400">Interview Rate</span>
              <div className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                {(kpis.everApplied ?? 0) > 0 ? `${kpis.interviewRate ?? 0}%` : 'N/A'}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
                {kpis.interviewRateDelta !== null && kpis.interviewRateDelta !== undefined
                  ? `${kpis.interviewRateDelta >= 0 ? '+' : ''}${kpis.interviewRateDelta}% vs. prev month`
                  : (kpis.everApplied ?? 0) > 0
                    ? 'First active month'
                    : 'No submitted applications yet'}
              </span>
            </div>
            <TrendingUp className="w-5 h-5 text-amber-300 dark:text-amber-700" />
          </div>
        </Card>

        <Card className="border-l-4 border-l-indigo-500">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] uppercase font-bold text-slate-400">Average Job Match Score</span>
              <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
                {kpis.avgMatchScore !== null && kpis.avgMatchScore !== undefined ? `${kpis.avgMatchScore}%` : 'N/A'}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
                {kpis.avgMatchScore !== null && kpis.avgMatchScore !== undefined
                  ? `Avg ${kpis.avgMatchScore}% • Latest ${kpis.latestMatchScore}%`
                  : 'Run Job Matching to score'}
              </span>
            </div>
            <Target className="w-5 h-5 text-indigo-300 dark:text-indigo-700" />
          </div>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] uppercase font-bold text-slate-400">Career Readiness Score</span>
              <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {kpis.overallReadiness ?? 0}<span className="text-base font-bold text-slate-400">/100</span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
                {kpis.readinessDelta !== null && kpis.readinessDelta !== undefined
                  ? `${kpis.readinessDelta >= 0 ? '+' : ''}${kpis.readinessDelta} pts vs. prior snapshot`
                  : 'Baseline snapshot recorded'}
              </span>
            </div>
            <Award className="w-5 h-5 text-emerald-300 dark:text-emerald-700" />
          </div>
        </Card>
      </section>

      {/* ─── SECTION 2: Application Funnel & Drop-Off Analysis ─── */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Application Funnel &amp; Drop-Off Analysis
            </h2>
            <p className="text-[11px] text-slate-400">
              Applied → Assessment: {stageConversions.appliedToAssessment ?? 0}% · Assessment → Interview: {stageConversions.assessmentToInterview ?? 0}% · Interview → Offer: {stageConversions.interviewToOffer ?? 0}%
            </p>
          </div>
          {highestDropOff && highestDropOff.dropOffPct > 0 && (
            <Badge variant="danger">
              Highest Drop-Off: {highestDropOff.from} → {highestDropOff.to} ({highestDropOff.dropOffPct}%)
            </Badge>
          )}
        </div>

        {(kpis.totalTracked ?? 0) === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400 space-y-2">
            <p>No applications tracked yet to build a conversion funnel.</p>
            <Button size="sm" variant="outline" onClick={() => navigate('/jobs')}>Add First Application</Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10px] uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800">
                  <th className="text-left pb-2">Stage</th>
                  <th className="text-center pb-2">Reached</th>
                  <th className="text-center pb-2">Conversion %</th>
                  <th className="text-center pb-2">Drop-Off %</th>
                  <th className="text-right pb-2">Avg Time in Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {funnelStages.map((s) => (
                  <tr key={s.stage}>
                    <td className="py-2.5 font-semibold text-slate-800 dark:text-slate-200">{s.stage}</td>
                    <td className="py-2.5 text-center">{s.count}</td>
                    <td className="py-2.5 text-center font-semibold text-emerald-600 dark:text-emerald-400">
                      {s.conversionFromPrev}%
                    </td>
                    <td className="py-2.5 text-center text-rose-500">
                      {s.dropOffPct > 0 ? `${s.dropOffPct}%` : '—'}
                    </td>
                    <td className="py-2.5 text-right text-slate-500">
                      {s.avgDays !== null ? `${s.avgDays} days` : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ─── SECTION 3 & 4: Current Distribution + Monthly Trends ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">Current Application Distribution</h2>
              <p className="text-[11px] text-slate-400">Live MongoDB status breakdown</p>
            </div>
            <PieIcon className="w-4 h-4 text-primary-500" />
          </div>
          <div className="h-60">
            {nonZeroDist.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No applications tracked yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroDist}
                    dataKey="count"
                    nameKey="stage"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {nonZeroDist.map((entry, idx) => (
                      <Cell key={entry.stage} fill={entry.fill || DIST_COLORS[idx % DIST_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">Monthly Application Trends</h2>
              <p className="text-[11px] text-slate-400">Submissions, interviews &amp; offers by actual recorded month</p>
            </div>
            <BarChart3 className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="h-60">
            {monthlyTrends.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No dated applications recorded yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrends}>
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={24} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="applications" fill="#6366f1" radius={[4, 4, 0, 0]} name="Applied" />
                  <Bar dataKey="interviews" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Interviews" />
                  <Bar dataKey="offers" fill="#10b981" radius={[4, 4, 0, 0]} name="Offers" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* ─── SECTION 5: Application Performance Insights ─── */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Application Performance Insights
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Badge variant="primary">
              Interview Conversion: {insights.totalSubmitted > 0 ? `${insights.interviewConversionRate}%` : 'N/A'}
            </Badge>
            <Badge variant="danger">
              Rejection Rate: {insights.totalSubmitted > 0 ? `${insights.rejectionRate}%` : 'N/A'}
            </Badge>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(insights.observations || []).map((obs, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                obs.type === 'action'
                  ? 'bg-primary-50/50 dark:bg-primary-950/20 border-primary-200 dark:border-primary-800'
                  : obs.type === 'insufficient'
                    ? 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
                    : 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200/60 dark:border-amber-900/40'
              }`}
            >
              <div className="font-bold text-slate-900 dark:text-slate-100">{obs.title}</div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{obs.text}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* ─── SECTION 6: Strong Matches & Missing High-Demand Skills (Normalized & Categorized) ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Strong Matches ({strongCount})
            </h2>
            <span className="text-[10px] text-slate-400">Normalized &amp; deduplicated</span>
          </div>
          {strongCount === 0 ? (
            <div className="text-center py-6 text-xs text-slate-400 space-y-2">
              <p>Run Job Matching to detect your recurring strengths.</p>
              <Button size="sm" variant="outline" onClick={() => navigate('/matching')}>Go to Job Matching</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {Object.entries(groupedStrong).map(([category, items]) => (
                <div key={category}>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">{category}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((item) => (
                      <span
                        key={item.skill}
                        title={`${item.evidence} · Requested in ${item.count} JD(s)`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium"
                      >
                        {item.skill}
                        <span className="opacity-70">({item.count} JD{item.count === 1 ? '' : 's'})</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              Missing High-Demand Skills ({missingCount})
            </h2>
            <span className="text-[10px] text-slate-400">Click any skill for learning resources</span>
          </div>
          {missingCount === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No missing high-demand skill gaps detected yet.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(groupedMissing).map(([category, items]) => (
                <div key={category}>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">{category}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((item) => (
                      <button
                        key={item.skill}
                        type="button"
                        onClick={() => setSelectedSkillModal(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-medium transition-colors"
                      >
                        {item.skill}
                        <span className="opacity-75">({item.count}/{item.totalJDs})</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* ─── SECTION 7: Priority Upskilling Queue ─── */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-500" />
            Priority Upskilling Queue
          </h2>
          <span className="text-[10px] text-slate-400">Ranked by target JD demand &amp; interview gaps</span>
        </div>
        {upskillingQueue.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            Run Job Matching or a Mock Interview to generate your ranked upskilling queue.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {upskillingQueue.map((item) => (
              <div
                key={`${item.rank}-${item.skill}`}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 flex flex-col justify-between gap-2 text-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      <span className="text-primary-600 mr-1">#{item.rank}</span>
                      {item.skill}
                    </span>
                    <Badge variant="warning">{item.category}</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{item.rationale}</p>
                </div>
                {item.resource?.url && (
                  item.resource.url.startsWith('/') ? (
                    <button
                      type="button"
                      onClick={() => navigate(item.resource.url)}
                      className="text-[11px] font-semibold text-primary-600 dark:text-primary-400 hover:underline inline-flex items-center gap-1"
                    >
                      <PlayCircle className="w-3 h-3" /> {item.resource.title}
                    </button>
                  ) : (
                    <a
                      href={item.resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-primary-600 dark:text-primary-400 hover:underline inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" /> {item.resource.title}
                    </a>
                  )
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ─── SECTION 8: Career Readiness Breakdown & Time-Series Tracker ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100 mb-4">
            Career Readiness Breakdown
          </h2>
          <div className="space-y-4">
            {[
              { label: 'Resume Strength', score: readiness.resumeStrength ?? 0, weight: '35%', active: readiness.hasResume, color: 'bg-indigo-500' },
              { label: 'Job Compatibility', score: readiness.jobCompatibility ?? 0, weight: '30%', active: readiness.hasMatches, color: 'bg-blue-500' },
              { label: 'Interview Performance', score: readiness.interviewPerformance ?? 0, weight: '20%', active: readiness.hasMocks, color: 'bg-amber-500' },
              { label: 'Pipeline & Project Depth', score: readiness.pipelineDepth ?? 0, weight: '15%', active: true, color: 'bg-emerald-500' }
            ].map((bar) => (
              <div key={bar.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {bar.label} <span className="text-[10px] text-slate-400">({bar.weight})</span>
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {bar.active ? `${bar.score}/100` : '0/100 (No data)'}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${bar.color} transition-all`}
                    style={{ width: `${Math.min(100, Math.max(0, bar.score))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                Readiness Score History
              </h2>
              <p className="text-[11px] text-slate-400">Stored daily snapshots from MongoDB</p>
            </div>
          </div>
          <div className="h-56">
            {readinessHistory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No historical snapshots recorded yet
              </div>
            ) : readinessHistory.length < 3 ? (
              <div className="h-full flex flex-col justify-center space-y-3 px-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {readinessHistory.length} snapshot{readinessHistory.length === 1 ? '' : 's'} recorded (a trend line chart displays once 3+ dates are saved):
                </p>
                {readinessHistory.map((snap) => (
                  <div key={snap.dateKey} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{snap.dateKey}</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {snap.overallReadiness}/100 (Resume {snap.resumeStrength} · Match {snap.jobCompatibility} · Mock {snap.interviewPerformance})
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary-600"
                        style={{ width: `${Math.min(100, Math.max(0, snap.overallReadiness))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={readinessHistory}>
                  <XAxis dataKey="dateKey" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} width={28} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="overallReadiness" stroke="#10b981" strokeWidth={2.5} name="Overall" dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="resumeStrength" stroke="#6366f1" strokeWidth={1.8} name="Resume" dot={{ r: 2 }} />
                  <Line type="monotone" dataKey="jobCompatibility" stroke="#3b82f6" strokeWidth={1.8} name="Match" dot={{ r: 2 }} />
                  <Line type="monotone" dataKey="interviewPerformance" stroke="#f59e0b" strokeWidth={1.8} name="Interview" dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Missing Skill Learning Resource Modal */}
      <Modal
        isOpen={Boolean(selectedSkillModal)}
        onClose={() => setSelectedSkillModal(null)}
        title={selectedSkillModal ? `Learn ${selectedSkillModal.skill}` : ''}
        size="sm"
      >
        {selectedSkillModal && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <Badge variant="danger">{selectedSkillModal.category}</Badge>
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Requested in {selectedSkillModal.count} of {selectedSkillModal.totalJDs} JDs ({selectedSkillModal.demandPct}%)
              </span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              Close this gap by studying the curated documentation below and practicing targeted interview questions.
            </p>
            <div className="flex flex-col gap-2">
              {selectedSkillModal.resource?.url && (
                <a
                  href={selectedSkillModal.resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {selectedSkillModal.resource.title}
                </a>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedSkillModal(null);
                  navigate('/interviews/prep');
                }}
              >
                <PlayCircle className="w-3.5 h-3.5 mr-1.5" />
                Practice in Interview Prep
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AnalyticsPage;
