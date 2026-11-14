import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Skeleton from '../../components/common/Skeleton';
import { useNotification } from '../../context/NotificationContext';
import {
  Target,
  CheckCircle,
  XCircle,
  AlertCircle,
  Lightbulb,
  Sparkles,
  History,
  FileText,
  Upload,
  ArrowRight
} from 'lucide-react';

const MatchingPage = () => {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [matchingResult, setMatchingResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const { showToast } = useNotification();

  useEffect(() => {
    const fetchResumes = async () => {
      setLoadingResumes(true);
      try {
        const res = await api.get('/resumes');
        const rList = res.data?.data || [];
        setResumes(rList);
        if (rList.length > 0) {
          const primary = rList.find((r) => r.isPrimary) || rList[0];
          setSelectedResumeId(primary._id);
        }
      } catch (err) {
        showToast('Error loading your resumes', 'error');
      } finally {
        setLoadingResumes(false);
      }
    };

    const fetchHistory = async () => {
      try {
        const res = await api.get('/ai/matching/history');
        setHistory(res.data?.data || []);
      } catch (err) {
        // Non-blocking history load
      }
    };

    fetchResumes();
    fetchHistory();
  }, []);

  const handleMatch = async (e) => {
    e.preventDefault();
    if (!selectedResumeId) {
      showToast('Please select a resume to match', 'error');
      return;
    }
    if (!jobDescription.trim()) {
      showToast('Please paste a job description', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.post('/ai/matching/analyze', {
        resumeId: selectedResumeId,
        jobTitle: jobTitle.trim(),
        jobDescription: jobDescription.trim()
      });
      setMatchingResult(res.data.data);
      setHistory((prev) => [res.data.data, ...prev]);
      showToast('Job matching analysis completed!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to analyze match', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedResume = resumes.find((r) => r._id === selectedResumeId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Semantic Resume-to-Job Matching Engine
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Evaluate technical skill similarity, semantic embeddings, and keyword gaps with weighted scoring.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Form Column */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <form onSubmit={handleMatch} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Select Resume to Match *
                </label>
                {loadingResumes ? (
                  <Skeleton className="h-10 w-full rounded-xl" />
                ) : resumes.length === 0 ? (
                  <div className="p-3.5 rounded-xl border border-dashed border-amber-300 dark:border-amber-700/50 bg-amber-50/60 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      <p>No resumes uploaded yet. Upload your resume first to run semantic matching.</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="w-full text-xs"
                      onClick={() => navigate('/resume')}
                    >
                      <Upload className="w-3.5 h-3.5 mr-1.5" />
                      Go to Resume Management
                    </Button>
                  </div>
                ) : (
                  <div>
                    <select
                      value={selectedResumeId}
                      onChange={(e) => setSelectedResumeId(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500"
                    >
                      {resumes.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.filename} {r.isPrimary ? '★ (Primary)' : ''} ({new Date(r.createdAt).toLocaleDateString()})
                        </option>
                      ))}
                    </select>
                    {selectedResume && (
                      <p className="mt-1 text-[11px] text-slate-400 flex items-center gap-1">
                        <FileText className="w-3 h-3 text-primary-500" />
                        Active: <span className="font-medium text-slate-600 dark:text-slate-300">{selectedResume.filename}</span>
                        {selectedResume.isPrimary && <span className="text-emerald-500 font-semibold">• Primary</span>}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <Input
                label="Target Job Title"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Paste Job Description *
                </label>
                <textarea
                  rows={8}
                  required
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the full job description requirements, responsibilities, and qualifications..."
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                isLoading={isLoading}
                disabled={loadingResumes || resumes.length === 0}
              >
                <Target className="w-4 h-4 mr-2" />
                Analyze Compatibility
              </Button>
            </form>
          </Card>

          {/* Past Match History */}
          <Card>
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
              <History className="w-4 h-4 text-slate-400" />
              <h3 className="font-semibold text-xs text-slate-700 dark:text-slate-300">
                Recent Match History
              </h3>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {history.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-3">No match history yet</p>
              ) : (
                history.slice(0, 6).map((h) => (
                  <div
                    key={h._id}
                    onClick={() => setMatchingResult(h)}
                    className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block truncate max-w-[180px]">
                        {h.jobTitle || 'Target Role'}
                      </span>
                      <span className="text-[10px] text-slate-400">Score: {h.overallMatchScore}%</span>
                    </div>
                    <Badge variant={h.overallMatchScore >= 75 ? 'success' : 'warning'}>
                      {h.overallMatchScore}%
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Results Column */}
        <div className="lg:col-span-7">
          {!matchingResult ? (
            <Card className="h-full flex flex-col items-center justify-center text-center p-12 min-h-[400px]">
              <Target className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
              <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300">
                Ready for Semantic Matching
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Paste a job description and run the analyzer to see your compatibility score, missing skills, and actionable recommendations.
              </p>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Score Hero Card */}
              <Card className="p-6 bg-gradient-to-r from-primary-900 to-indigo-900 text-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs uppercase font-bold tracking-wider text-primary-300">
                      Weighted Compatibility Score
                    </span>
                    <h2 className="text-4xl font-extrabold mt-1">
                      {matchingResult.overallMatchScore}%
                    </h2>
                    <p className="text-xs text-slate-300 mt-2 max-w-md">
                      {matchingResult.explanation}
                    </p>
                  </div>

                  {/* Multi-Dimensional Breakdown */}
                  <div className="space-y-2 min-w-[200px] text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Technical Skills</span>
                      <span className="font-bold">{matchingResult.breakdown?.technicalSkillScore}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Semantic Fit</span>
                      <span className="font-bold">{matchingResult.breakdown?.semanticSimilarity}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Keyword Alignment</span>
                      <span className="font-bold">{matchingResult.breakdown?.keywordMatchScore}%</span>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Matched vs Missing Skills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Card className="border-t-4 border-t-emerald-500">
                  <div className="flex items-center gap-1.5 mb-3 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle className="w-4 h-4" />
                    <h4 className="text-xs font-bold uppercase tracking-wider">
                      Matched Skills ({matchingResult.matchedSkills?.length || 0})
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {matchingResult.matchedSkills?.length === 0 ? (
                      <span className="text-xs text-slate-400 italic">No specific direct skill overlap detected</span>
                    ) : (
                      matchingResult.matchedSkills?.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                        >
                          {s}
                        </span>
                      ))
                    )}
                  </div>
                </Card>

                <Card className="border-t-4 border-t-rose-500">
                  <div className="flex items-center gap-1.5 mb-3 text-rose-600 dark:text-rose-400">
                    <XCircle className="w-4 h-4" />
                    <h4 className="text-xs font-bold uppercase tracking-wider">
                      Missing Target Skills ({matchingResult.missingSkills?.length || 0})
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {matchingResult.missingSkills?.length === 0 ? (
                      <span className="text-xs text-slate-400 italic">No major skill gaps identified</span>
                    ) : (
                      matchingResult.missingSkills?.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-full text-xs font-medium bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                        >
                          {s}
                        </span>
                      ))
                    )}
                  </div>
                </Card>
              </div>

              {/* Actionable Recommendations */}
              <Card>
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Compatibility Improvement Recommendations
                  </h4>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {matchingResult.recommendations?.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-primary-500 font-bold">&bull;</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MatchingPage;
