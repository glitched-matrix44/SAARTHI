import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import ScoringBreakdownDrawer from '../../components/common/ScoringBreakdownDrawer';
import { useNotification } from '../../context/NotificationContext';
import {
  Video,
  Send,
  Sparkles,
  Award,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Clock,
  ArrowRight,
  XCircle,
  Info,
  BookOpen,
  TrendingUp
} from 'lucide-react';
import { formatDate } from '../../utils/formatDate';

const ScoreBar = ({ label, value, maxValue = 100, color = 'primary' }) => {
  const pct = Math.round((value / maxValue) * 100);
  const barColor = pct >= 70 ? 'bg-emerald-500' : pct >= 45 ? 'bg-amber-500' : 'bg-rose-500';
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span>{label}</span>
        <span className="font-semibold text-slate-700 dark:text-slate-200">{value}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
        <div className={`h-full rounded-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const AnswerStatusBadge = ({ isAttempted, isMeaningful, isRelevant }) => {
  if (!isAttempted) return <Badge variant="default">Unanswered</Badge>;
  if (!isMeaningful) return <Badge variant="danger">Meaningless</Badge>;
  if (!isRelevant) return <Badge variant="warning">Irrelevant</Badge>;
  return <Badge variant="success">Evaluated</Badge>;
};

const MockInterviewPage = () => {
  const location = useLocation();
  const locationState = location.state || {};

  const [company, setCompany] = useState(locationState.company || '');
  const [role, setRole] = useState(locationState.role || 'Full Stack Software Engineer');
  const [interviewType, setInterviewType] = useState('Mixed');
  const [difficulty, setDifficulty] = useState(locationState.difficulty || 'Medium');
  const [activeInterview, setActiveInterview] = useState(null);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [history, setHistory] = useState([]);
  const [savedPreps, setSavedPreps] = useState([]);
  const [autoStartFromPrep] = useState(!!locationState.prepSessionId);
  const autoStartRanRef = useRef(false);
  const { showToast } = useNotification();

  const fetchHistory = async () => {
    try {
      const res = await api.get('/ai/mock-interviews');
      setHistory(res.data?.data || []);
    } catch (err) {
      // ignore
    }
  };

  const fetchSavedPreps = async () => {
    try {
      const res = await api.get('/ai/interviews/saved');
      setSavedPreps(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      // ignore
    }
  };

  useEffect(() => {
    fetchHistory();
    fetchSavedPreps();
    // Guard with ref so React StrictMode never double-launches or double-toasts
    if (locationState.prepSessionId && !autoStartRanRef.current) {
      autoStartRanRef.current = true;
      startFromPrepSession(locationState.prepSessionId);
    }
  }, []);

  const startFromPrepSession = async (prepId) => {
    setIsStarting(true);
    try {
      const res = await api.post('/ai/mock-interviews/start-from-prep', {
        prepId,
        difficulty: locationState.difficulty || 'Medium'
      });
      setActiveInterview(res.data.data);
      setCurrentAnswer('');
      showToast('Mock interview initialized from your prep session!', 'success');
    } catch (err) {
      showToast('Failed to start mock interview from prep', 'error');
    } finally {
      setIsStarting(false);
    }
  };

  const handleStartInterview = async (e) => {
    e.preventDefault();
    setIsStarting(true);
    try {
      const res = await api.post('/ai/mock-interviews/start', {
        company: company.trim(),
        role: role.trim(),
        interviewType,
        difficulty,
        totalQuestions: 4
      });
      setActiveInterview(res.data.data);
      setCurrentAnswer('');
      showToast('Mock interview initialized. Good luck!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to start mock interview', 'error');
    } finally {
      setIsStarting(false);
    }
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!activeInterview) return;

    // Allow empty answer submission — the backend evaluates it as "unanswered"
    setIsSubmitting(true);
    try {
      const res = await api.post(`/ai/mock-interviews/${activeInterview._id}/answer`, {
        answer: currentAnswer
      });
      setActiveInterview(res.data.data);
      setCurrentAnswer('');
      if (res.data.data.status === 'completed') {
        showToast('Mock interview completed! Comprehensive report generated.', 'success');
        fetchHistory();
      } else {
        const evalEntry = res.data.data.transcript[res.data.data.currentQuestionIndex - 2];
        if (evalEntry && !evalEntry.isMeaningful) {
          showToast('Response rejected as meaningless. 0 marks awarded. Next question loaded.', 'warning');
        } else if (evalEntry && !evalEntry.isAttempted) {
          showToast('No answer submitted. Marked as unanswered. Next question loaded.', 'warning');
        } else {
          showToast('Answer evaluated. Next question loaded.', 'info');
        }
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to evaluate answer', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkipQuestion = async () => {
    setIsSubmitting(true);
    try {
      const res = await api.post(`/ai/mock-interviews/${activeInterview._id}/answer`, {
        answer: ''
      });
      setActiveInterview(res.data.data);
      setCurrentAnswer('');
      showToast('Question skipped. Marked as unanswered.', 'info');
      if (res.data.data.status === 'completed') {
        fetchHistory();
      }
    } catch (err) {
      showToast('Failed to skip question', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentTranscript = activeInterview?.transcript || [];
  const currentIdx = activeInterview?.currentQuestionIndex || 1;
  const currentQuestionEntry = currentTranscript[currentIdx - 1];

  if (isStarting && autoStartFromPrep) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Skeleton className="w-16 h-16 rounded-full" />
        <p className="text-sm text-slate-500">Loading your practice interview from prep session...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Mock Interview
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Practice answering interview questions with automated feedback.
        </p>
      </div>

      {!activeInterview ? (
        /* Configuration Screen */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            {savedPreps.length > 0 && (
              <div className="mb-6 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    Quick Launch from Saved Prep Banks
                  </h4>
                  <span className="text-[10px] text-slate-400">Tests your exact saved questions</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {savedPreps.slice(0, 6).map((prep) => (
                    <button
                      key={prep._id}
                      type="button"
                      disabled={isStarting}
                      onClick={() => startFromPrepSession(prep._id)}
                      className="text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-primary-950/30 transition-all flex items-center justify-between gap-2"
                    >
                      <div className="overflow-hidden">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block truncate">
                          {prep.jobTitle}{prep.company && prep.company !== 'General' ? ` @ ${prep.company}` : ''}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {prep.difficulty || 'Medium'} · {prep.questions?.length || 0} Qs
                        </span>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 mb-1">
              Configure Your Practice Interview
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Questions are sourced from the same curated Company-Role resource library as Interview Prep.
            </p>

            <form onSubmit={handleStartInterview} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Company (Optional)"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Infosys, TCS, Amazon"
                />
                <Input
                  label="Target Job Role *"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. System Engineer, SDE I"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Interview Type
                  </label>
                  <select
                    value={interviewType}
                    onChange={(e) => setInterviewType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  >
                    <option value="Mixed">Mixed (Technical + Behavioral)</option>
                    <option value="Technical">Technical Deep Dive</option>
                    <option value="Behavioral">Behavioral (STAR Focus)</option>
                    <option value="System Design">System Architecture</option>
                    <option value="HR">HR & Cultural Fit</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Difficulty Level
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  >
                    <option value="Easy">Easy / Entry-Level</option>
                    <option value="Medium">Medium / Mid-Level</option>
                    <option value="Hard">Hard / Senior</option>
                  </select>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-2">
                <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>Scoring is strictly rubric-based. Meaningless inputs like "123" receive 0 marks. Empty answers are marked as unanswered.</span>
              </div>

              <Button type="submit" className="w-full" isLoading={isStarting}>
                <Video className="w-4 h-4 mr-2" />
                Begin Mock Interview Session
              </Button>
            </form>
          </Card>

          {/* Past Mock Interviews */}
          <Card>
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Past Mock Sessions
            </h3>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {history.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No past mock interviews completed</p>
              ) : (
                history.map((h) => (
                  <div
                    key={h._id}
                    onClick={() => setActiveInterview(h)}
                    className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate max-w-[150px]">
                        {h.role}
                        {h.company && <span className="text-slate-400 font-normal"> @ {h.company}</span>}
                      </span>
                      <span className="text-[10px] text-slate-400">{formatDate(h.createdAt)}</span>
                    </div>
                    <Badge variant={h.status === 'completed' ? 'primary' : 'warning'}>
                      {h.status === 'completed' ? `${h.finalReport?.overallScore || 0}%` : 'In Progress'}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      ) : activeInterview.status === 'completed' ? (
        /* Final Interview Comprehensive Report */
        <div className="space-y-6">
          <Card className="p-6 bg-gradient-to-r from-emerald-900 to-teal-900 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <Badge variant="success" className="mb-2">Interview Completed</Badge>
                <h2 className="text-2xl font-bold">
                  {activeInterview.company
                    ? `${activeInterview.role} @ ${activeInterview.company}`
                    : `${activeInterview.role} (General Practice)`}{' '}
                  — Performance Report
                </h2>
                <p className="text-xs text-slate-200 mt-1">
                  Strictly rubric-graded across relevance, accuracy, completeness, clarity, and structure.
                </p>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className={`w-24 h-24 rounded-full border-4 flex items-center justify-center font-black text-3xl ${
                  activeInterview.finalReport?.overallScore >= 70
                    ? 'border-emerald-400 text-emerald-200'
                    : activeInterview.finalReport?.overallScore >= 45
                    ? 'border-amber-400 text-amber-200'
                    : 'border-rose-400 text-rose-200'
                }`}>
                  {activeInterview.finalReport?.overallScore ?? 0}%
                </div>
                <span className="text-xs text-slate-300">Overall Score</span>
              </div>
            </div>
          </Card>

          {/* Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Total Questions', value: activeInterview.totalQuestions, color: 'text-slate-700' },
              { label: 'Answered', value: activeInterview.finalReport?.totalAttempted ?? 0, color: 'text-emerald-600' },
              { label: 'Unanswered', value: activeInterview.finalReport?.unansweredCount ?? 0, color: 'text-amber-600' },
              { label: 'Meaningless', value: activeInterview.finalReport?.meaninglessCount ?? 0, color: 'text-rose-600' }
            ].map((stat) => (
              <Card key={stat.label} className="text-center py-4">
                <div className={`text-2xl font-black ${stat.color} dark:opacity-90`}>{stat.value}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{stat.label}</div>
              </Card>
            ))}
          </div>

          {/* Per-Question Scores */}
          {activeInterview.finalReport?.questionScores?.length > 0 && (
            <Card>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-primary-500" />
                Question-by-Question Score Breakdown
              </h4>
              <div className="space-y-3">
                {activeInterview.finalReport.questionScores.map((qs, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs">
                    <span className="shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center font-bold text-[10px]"
                      style={{
                        borderColor: qs.score >= 70 ? '#10b981' : qs.score >= 45 ? '#f59e0b' : '#ef4444',
                        color: qs.score >= 70 ? '#10b981' : qs.score >= 45 ? '#f59e0b' : '#ef4444'
                      }}>
                      Q{qs.questionNumber}
                    </span>
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-500 dark:text-slate-400">{qs.category}</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{qs.score}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${qs.score >= 70 ? 'bg-emerald-500' : qs.score >= 45 ? 'bg-amber-500' : 'bg-rose-500'}`}
                          style={{ width: `${qs.score}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Card>
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Key Strengths Demonstrated
              </h4>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {(activeInterview.finalReport?.strengths || []).map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold">•</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-3 flex items-center gap-1.5">
                <XCircle className="w-4 h-4" />
                Critical Knowledge Gaps
              </h4>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {(activeInterview.finalReport?.missingConcepts || activeInterview.finalReport?.weaknesses || []).map((w, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {/* Scoring Formula & Breakdown Drawer */}
          <ScoringBreakdownDrawer
            title="View Scoring Formula & Breakdown"
            formula="Overall = 40% Technical Accuracy + 30% Depth & Completeness + 20% Clarity & Structure + 10% Trade-offs & Edge Cases"
            items={[
              { label: 'Answered Questions', value: Math.round(((activeInterview.finalReport?.totalAttempted ?? 0) / Math.max(1, activeInterview.totalQuestions || 1)) * 100), detail: `${activeInterview.finalReport?.totalAttempted ?? 0} of ${activeInterview.totalQuestions} questions had meaningful responses.` },
              { label: 'Overall Average Score', value: activeInterview.finalReport?.overallScore ?? 0, detail: 'Transparent mean of every individual question score (unanswered and gibberish count as 0%).' }
            ]}
            notes={[
              'Empty, numeric ("123"), or "I don\'t know" answers receive 0 / 100.',
              'Superficial 1-sentence replies (< 15 words) are capped at 15 / 100.',
              'Scores of 80+ require strong concept coverage plus explicit trade-offs or edge cases.'
            ]}
          />

          {/* Recommendations */}
          {activeInterview.finalReport?.recommendations?.length > 0 && (
            <Card>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-3 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                Improvement Recommendations
              </h4>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {activeInterview.finalReport.recommendations.map((r, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-amber-500 font-bold">{idx + 1}.</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* Transcript Review */}
          <Card>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-4 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              Full Transcript Review
            </h4>
            <div className="space-y-5">
              {activeInterview.transcript.map((t, idx) => (
                <div key={idx} className="space-y-2 pb-4 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-500">Q{t.questionNumber}.</span>
                    <Badge variant="primary">{t.category || 'Technical'}</Badge>
                    <AnswerStatusBadge
                      isAttempted={t.isAttempted}
                      isMeaningful={t.isMeaningful}
                      isRelevant={t.isRelevant}
                    />
                    <span className="ml-auto font-bold text-slate-700 dark:text-slate-200">{t.scores?.overall ?? 0}%</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-snug">{t.question}</p>
                  {t.userAnswer && (
                    <div className="text-xs bg-slate-50 dark:bg-slate-900/60 rounded-xl p-2.5 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Your Answer:</span>
                      {t.userAnswer}
                    </div>
                  )}
                  {t.feedback && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 italic">{t.feedback}</p>
                  )}
                  {t.missingConcepts?.length > 0 && (
                    <div className="text-[10px] text-rose-600 dark:text-rose-400">
                      Missing: {t.missingConcepts.join(' · ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <div className="flex justify-end">
            <Button onClick={() => setActiveInterview(null)}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Practice Another Mock Session
            </Button>
          </div>
        </div>
      ) : (
        /* Active Interactive Interview */
        <div className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <Badge variant="primary">
                Question {currentIdx} of {activeInterview.totalQuestions}
              </Badge>
              <Badge variant="default">
                {activeInterview.company
                  ? `${activeInterview.company} · ${activeInterview.role}`
                  : `${activeInterview.role} (General Practice)`}
              </Badge>
              {currentQuestionEntry?.category && (
                <Badge variant="warning">{currentQuestionEntry.category}</Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={handleSkipQuestion} disabled={isSubmitting}>
                Skip Question
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setActiveInterview(null)}>
                Exit Session
              </Button>
            </div>
          </div>

          {/* Transcript History */}
          <div className="space-y-4">
            {currentTranscript.map((t, idx) => (
              <div key={idx} className="space-y-3">
                {/* AI Question Bubble */}
                <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 shadow-sm max-w-2xl">
                  <div className="flex items-center gap-2 mb-1.5 text-primary-600 dark:text-primary-400 font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Interviewer · Q{t.questionNumber}</span>
                    {t.category && (
                      <span className="text-[10px] ml-1 opacity-70">({t.category})</span>
                    )}
                  </div>
                  <p className="text-sm font-semibold leading-relaxed">{t.question}</p>
                </div>

                {/* Candidate Answer Bubble (if submitted) */}
                {t.userAnswer && (
                  <div className="p-4 rounded-2xl bg-primary-600 text-white text-xs ml-auto max-w-2xl shadow-sm">
                    <div className="font-bold mb-1 opacity-90">Your Response:</div>
                    <p className="leading-relaxed">{t.userAnswer}</p>
                  </div>
                )}

                {/* Real-time Feedback Card — only show AFTER user actually submits or skips */}
                {(t.feedback || t.isAttempted || t.submittedAt) && (
                  <div className="p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          Response Score:
                        </span>
                        <span className={`font-black text-base ${
                          (t.scores?.overall ?? 0) >= 70 ? 'text-emerald-600' :
                          (t.scores?.overall ?? 0) >= 45 ? 'text-amber-600' :
                          'text-rose-600'
                        }`}>
                          {t.scores?.overall ?? 0}%
                        </span>
                      </div>
                      <AnswerStatusBadge
                        isAttempted={t.isAttempted}
                        isMeaningful={t.isMeaningful}
                        isRelevant={t.isRelevant}
                      />
                    </div>

                    {/* Score breakdown */}
                    {t.isAttempted && t.isMeaningful && (
                      <div className="grid grid-cols-2 gap-2">
                        <ScoreBar label="Relevance" value={t.scores?.relevance ?? 0} />
                        <ScoreBar label="Technical Accuracy" value={t.scores?.technicalAccuracy ?? 0} />
                        <ScoreBar label="Completeness" value={t.scores?.completeness ?? 0} />
                        <ScoreBar label="Clarity" value={t.scores?.clarity ?? 0} />
                      </div>
                    )}

                    <p className="text-slate-600 dark:text-slate-300">{t.feedback}</p>

                    {t.strengths?.length > 0 && (
                      <div className="text-emerald-700 dark:text-emerald-400">
                        <span className="font-semibold">✓ Strengths: </span>
                        {t.strengths.join(' · ')}
                      </div>
                    )}
                    {t.missingConcepts?.length > 0 && (
                      <div className="text-rose-600 dark:text-rose-400">
                        <span className="font-semibold">✗ Missing: </span>
                        {t.missingConcepts.join(' · ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Answer Input Area */}
          {activeInterview.status === 'in-progress' && currentQuestionEntry && !currentQuestionEntry.feedback && (
            <Card className="p-4">
              <form onSubmit={handleSubmitAnswer} className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Your Answer for Question {currentIdx}:
                  {currentQuestionEntry?.category && (
                    <span className="ml-2 text-primary-500">({currentQuestionEntry.category})</span>
                  )}
                </label>
                <textarea
                  rows={5}
                  value={currentAnswer}
                  onChange={(e) => setCurrentAnswer(e.target.value)}
                  placeholder="Type your response here. Use clear structure — explain concepts, provide examples, state complexity for DSA questions..."
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] text-slate-400">
                    Scoring is strict. Generic phrases score low. Meaningless input (e.g. "123") = 0 marks.
                  </p>
                  <Button type="submit" isLoading={isSubmitting}>
                    <Send className="w-4 h-4 mr-2" />
                    Submit Answer & Evaluate
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default MockInterviewPage;
