import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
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
  ArrowRight
} from 'lucide-react';
import { formatDate } from '../../utils/formatDate';

const MockInterviewPage = () => {
  const [role, setRole] = useState('Full Stack Software Engineer');
  const [interviewType, setInterviewType] = useState('Mixed');
  const [difficulty, setDifficulty] = useState('Mid-Level');
  const [activeInterview, setActiveInterview] = useState(null);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [history, setHistory] = useState([]);
  const { showToast } = useNotification();

  const fetchHistory = async () => {
    try {
      const res = await api.get('/ai/mock-interviews');
      setHistory(res.data.data || []);
    } catch (err) {
      // ignore
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleStartInterview = async (e) => {
    e.preventDefault();
    setIsStarting(true);
    try {
      const res = await api.post('/ai/mock-interviews/start', {
        role,
        interviewType,
        difficulty,
        totalQuestions: 4
      });
      setActiveInterview(res.data.data);
      setCurrentAnswer('');
      showToast('Mock interview initialized. Good luck!', 'success');
    } catch (err) {
      showToast('Failed to start mock interview', 'error');
    } finally {
      setIsStarting(false);
    }
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!currentAnswer.trim() || !activeInterview) return;

    setIsSubmitting(true);
    try {
      const res = await api.post(`/ai/mock-interviews/${activeInterview._id}/answer`, {
        answer: currentAnswer
      });
      setActiveInterview(res.data.data);
      setCurrentAnswer('');
      if (res.data.data.status === 'completed') {
        showToast('Mock interview completed! Report generated.', 'success');
        fetchHistory();
      } else {
        showToast('Answer evaluated. Next question loaded.', 'info');
      }
    } catch (err) {
      showToast('Failed to evaluate answer', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentTranscript = activeInterview?.transcript || [];
  const currentIdx = activeInterview?.currentQuestionIndex || 1;
  const currentQuestionEntry = currentTranscript[currentIdx - 1];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          AI Mock Interview & Evaluation Simulator
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Engage in interactive text-based simulated interviews with real-time scoring and diagnostic critique.
        </p>
      </div>

      {!activeInterview ? (
        /* Configuration Screen */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 mb-1">
              Configure Your Practice Interview
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Simulate actual candidate screening questions adapted to your target job level.
            </p>

            <form onSubmit={handleStartInterview} className="space-y-4">
              <Input
                label="Target Job Role *"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Senior Backend Engineer"
              />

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
                    Target Seniority Level
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  >
                    <option value="Junior">Junior (0-2 Years)</option>
                    <option value="Mid-Level">Mid-Level (3-5 Years)</option>
                    <option value="Senior">Senior (5-8 Years)</option>
                    <option value="Staff">Staff / Principal (8+ Years)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <Button type="submit" className="w-full" isLoading={isStarting}>
                  <Video className="w-4 h-4 mr-2" />
                  Begin Mock Interview Session
                </Button>
              </div>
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
                      </span>
                      <span className="text-[10px] text-slate-400">{formatDate(h.createdAt)}</span>
                    </div>
                    <Badge variant="primary">
                      {h.finalReport?.overallScore ? `${h.finalReport.overallScore}%` : 'In Progress'}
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
                <h2 className="text-2xl font-extrabold">{activeInterview.role} Performance Report</h2>
                <p className="text-xs text-slate-200 mt-1">
                  Evaluated across relevance, clarity, structure, and technical depth.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-20 h-20 rounded-full border-4 border-emerald-400 flex items-center justify-center font-black text-2xl">
                  {activeInterview.finalReport?.overallScore || 85}%
                </div>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Card>
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Key Identified Strengths
              </h4>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {activeInterview.finalReport?.strengths?.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold">&bull;</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-3 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                Growth Recommendations
              </h4>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {activeInterview.finalReport?.recommendations?.map((r, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-amber-500 font-bold">&bull;</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="flex justify-end">
            <Button onClick={() => setActiveInterview(null)}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Practice Another Mock Session
            </Button>
          </div>
        </div>
      ) : (
        /* Active Interactive Interview Chat Flow */
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Badge variant="primary">
              Question {currentIdx} of {activeInterview.totalQuestions}
            </Badge>
            <Button variant="ghost" size="sm" onClick={() => setActiveInterview(null)}>
              Exit Session
            </Button>
          </div>

          {/* Transcript History */}
          <div className="space-y-4">
            {currentTranscript.map((t, idx) => (
              <div key={idx} className="space-y-3">
                {/* AI Question Bubble */}
                <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 shadow-sm max-w-2xl">
                  <div className="flex items-center gap-2 mb-1.5 text-primary-600 dark:text-primary-400 font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    Interviewer (AI)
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

                {/* Real-time Feedback Card */}
                {t.feedback && (
                  <div className="p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        Response Score: {t.scores?.overall}%
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{t.feedback}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Answer Input Area */}
          {activeInterview.status === 'in-progress' && (
            <Card className="p-4">
              <form onSubmit={handleSubmitAnswer} className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Your Answer for Question {currentIdx}:
                </label>
                <textarea
                  rows={5}
                  required
                  value={currentAnswer}
                  onChange={(e) => setCurrentAnswer(e.target.value)}
                  placeholder="Type your response here using the STAR structure..."
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                />
                <div className="flex justify-end">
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
