import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Skeleton from '../../components/common/Skeleton';
import ScoringBreakdownDrawer from '../../components/common/ScoringBreakdownDrawer';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import {
  Target,
  CheckCircle,
  XCircle,
  AlertCircle,
  Lightbulb,
  History,
  FileText,
  Upload,
  RotateCcw,
  Copy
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

  // Proof-of-Skill Bullet Rewriter state
  const [activeProofSkill, setActiveProofSkill] = useState(null);
  const [proofContext, setProofContext] = useState('');
  const [generatedProof, setGeneratedProof] = useState(null);

  const { user } = useAuth();
  const { showToast } = useNotification();
  const hasSavedJobPrefs = Boolean(
    user?.jobPreferences?.preferredLocations?.length > 0 ||
    user?.jobPreferences?.minSalary > 0 ||
    (user?.jobPreferences?.workMode && user.jobPreferences.workMode !== 'Any')
  );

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
  }, [showToast]);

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
    setActiveProofSkill(null);
    setGeneratedProof(null);
    try {
      const res = await api.post('/ai/matching/analyze', {
        resumeId: selectedResumeId,
        jobTitle: jobTitle.trim(),
        jobDescription: jobDescription.trim()
      });
      setMatchingResult(res.data.data);
      setHistory((prev) => [res.data.data, ...prev]);
      showToast('Job match analysis complete', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to analyze match', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearMatch = () => {
    setJobTitle('');
    setJobDescription('');
    setMatchingResult(null);
    setActiveProofSkill(null);
    setProofContext('');
    setGeneratedProof(null);
  };

  const handleGenerateProofBullet = (skill) => {
    const context = proofContext.trim();
    if (!context) {
      showToast('Enter a short line of context about how you used this skill', 'warning');
      return;
    }
    const cleanContext = context.replace(/\.+$/, '').trim();
    const roleHint = jobTitle.trim() || 'target role';
    const bullet = `Implemented ${cleanContext} using ${skill}, directly supporting ${roleHint} requirements with measurable reliability and performance gains (e.g., track latency, accuracy, or adoption %).`;

    const currentScore = matchingResult?.overallMatchScore ?? 0;
    const totalReq = (matchingResult?.matchedSkills?.length || 0) + (matchingResult?.missingSkills?.length || 0);
    const deltaPts = totalReq > 0 ? Math.max(2, Math.min(12, Math.round((0.65 * 20 + 0.45 * 10) / Math.max(1, totalReq / 3)))) : 4;
    const projectedScore = Math.min(100, currentScore + deltaPts);

    setGeneratedProof({
      skill,
      bullet,
      currentScore,
      projectedScore,
      deltaPts
    });
  };

  const handleCopyProof = () => {
    if (!generatedProof?.bullet) return;
    navigator.clipboard?.writeText(generatedProof.bullet);
    showToast('Bullet copied to clipboard', 'success');
  };

  const selectedResume = resumes.find((r) => r._id === selectedResumeId);
  const matchedList = matchingResult?.matchedSkills || [];
  const missingList = matchingResult?.missingSkills || [];
  const totalSkillsCount = matchedList.length + missingList.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Job Matching
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Compare your resume against a job description.
        </p>
        {hasSavedJobPrefs && (
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-[11px] font-medium text-blue-700 dark:text-blue-300">
            Using your saved Job Search Preferences
            {user.jobPreferences.workMode !== 'Any' ? ` · ${user.jobPreferences.workMode}` : ''}
            {user.jobPreferences.preferredLocations?.length ? ` · ${user.jobPreferences.preferredLocations.join(', ')}` : ''}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Input Form Column */}
        <div className="lg:col-span-5 space-y-5">
          <Card>
            <form onSubmit={handleMatch} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Select Resume to Match *
                </label>
                {loadingResumes ? (
                  <Skeleton className="h-10 w-full rounded-md" />
                ) : resumes.length === 0 ? (
                  <div className="p-3 rounded-md border border-dashed border-amber-300 dark:border-amber-700/50 bg-amber-50/60 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                      <p>No resumes uploaded yet. Upload your resume first to run job matching.</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="w-full text-xs"
                      onClick={() => navigate('/resume')}
                    >
                      <Upload className="w-3.5 h-3.5 mr-1.5" />
                      Go to Resume Audit
                    </Button>
                  </div>
                ) : (
                  <div>
                    <select
                      value={selectedResumeId}
                      onChange={(e) => {
                        setSelectedResumeId(e.target.value);
                        setMatchingResult(null);
                        setActiveProofSkill(null);
                        setGeneratedProof(null);
                      }}
                      required
                      className="w-full px-3 py-2 rounded-md text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500"
                    >
                      {resumes.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.filename} {r.isPrimary ? '(Primary)' : ''} — {new Date(r.createdAt).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                    {selectedResume && (
                      <p className="mt-1 text-[11px] text-slate-400 flex items-center gap-1">
                        <FileText className="w-3 h-3 text-primary-600" />
                        Active: <span className="font-medium text-slate-600 dark:text-slate-300 truncate">{selectedResume.filename}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              <Input
                label="Target Job Title"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Frontend Developer, AI/ML Engineer"
              />

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Paste Job Description *
                </label>
                <textarea
                  rows={8}
                  required
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the full job description requirements, responsibilities, and qualifications..."
                  className="w-full p-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="submit"
                  className="flex-1"
                  isLoading={isLoading}
                  disabled={loadingResumes || resumes.length === 0}
                >
                  <Target className="w-4 h-4" />
                  Analyze Compatibility
                </Button>
                {(jobTitle || jobDescription || matchingResult) && (
                  <Button type="button" variant="outline" onClick={handleClearMatch}>
                    <RotateCcw className="w-3.5 h-3.5" />
                    Clear / New Match
                  </Button>
                )}
              </div>
            </form>
          </Card>

          {/* Past Match History */}
          <Card>
            <div className="flex items-center gap-2 pb-2.5 border-b border-[#E5E7EB] dark:border-slate-700 mb-3">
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
                    onClick={() => {
                      setMatchingResult(h);
                      setJobTitle(h.jobTitle || '');
                      setJobDescription(h.jobDescription || '');
                      setActiveProofSkill(null);
                      setGeneratedProof(null);
                    }}
                    className="p-2.5 rounded-md border border-[#E5E7EB] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="overflow-hidden">
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200 block truncate max-w-[180px]">
                        {h.jobTitle || 'Target Role'}
                      </span>
                      <span className="text-[10px] text-slate-400">Score: {h.overallMatchScore}%</span>
                    </div>
                    <Badge variant={h.overallMatchScore >= 70 ? 'success' : h.overallMatchScore >= 40 ? 'warning' : 'danger'}>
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
            <Card className="h-full flex flex-col items-center justify-center text-center p-12 min-h-[380px]">
              <Target className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
              <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                Paste a job description to compare
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                Select a resume, paste the target JD, and run the analyzer to see matched skills, gaps, and score breakdown.
              </p>
            </Card>
          ) : (
            <div className="space-y-5">
              {/* Resume Match Score Hero Card */}
              <Card className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Resume Match Score
                    </span>
                    <div className={`text-4xl font-bold mt-1 ${
                      matchingResult.overallMatchScore < 35
                        ? 'text-rose-600 dark:text-rose-400'
                        : matchingResult.overallMatchScore < 65
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}>
                      {matchingResult.overallMatchScore}%
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 max-w-md">
                      {matchingResult.explanation}
                    </p>
                  </div>

                  <div className="space-y-2 min-w-[210px] text-xs border-t sm:border-t-0 sm:border-l border-[#E5E7EB] dark:border-slate-700 pt-3 sm:pt-0 sm:pl-4">
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Technical Skills</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{matchingResult.breakdown?.technicalSkillScore ?? 0}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Semantic Fit</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{matchingResult.breakdown?.semanticSimilarity ?? 0}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Keyword Alignment</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{matchingResult.breakdown?.keywordMatchScore ?? 0}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Experience Proof</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{matchingResult.breakdown?.experienceRelevanceScore ?? 0}%</span>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Explainability Drawer */}
              <ScoringBreakdownDrawer
                title="View Scoring Formula & Breakdown"
                formula="Match Score = 50% Technical Skills + 30% Semantic Fit + 20% Keyword & Experience Proof"
                items={[
                  { label: 'Technical Skills Match', weight: '50%', value: matchingResult.breakdown?.technicalSkillScore ?? 0, detail: `${matchedList.length} matched of ${totalSkillsCount} extracted JD requirements.` },
                  { label: 'Semantic & Role Alignment Fit', weight: '30%', value: matchingResult.breakdown?.semanticSimilarity ?? 0, detail: 'Domain overlap combined with lexical similarity against the target role.' },
                  { label: 'Keyword & Experience Proof Depth', weight: '20%', value: matchingResult.breakdown?.keywordMatchScore ?? 0, detail: 'Skills backed by Experience/Project bullets earn 1.0x vs 0.35x for Skills list only.' }
                ]}
                notes={[
                  'Hard cap: If fewer than 30% of required JD skills match, Resume Match Score is capped at 25%.',
                  'Cross-domain mismatches (e.g., Frontend vs AI/ML) cap Semantic Fit at 22%.'
                ]}
              />

              {/* Matched vs Missing Skills (clean flat borders — no colored top strips) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Card>
                  <div className="flex items-center gap-1.5 mb-3 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle className="w-4 h-4" />
                    <h4 className="text-xs font-semibold uppercase tracking-wide">
                      Matched Skills ({matchedList.length})
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {matchedList.length === 0 ? (
                      <span className="text-xs text-slate-400 italic">No direct skill overlap detected</span>
                    ) : (
                      matchedList.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                        >
                          {s}
                        </span>
                      ))
                    )}
                  </div>
                </Card>

                <Card>
                  <div className="flex items-center gap-1.5 mb-3 text-rose-700 dark:text-rose-400">
                    <XCircle className="w-4 h-4" />
                    <h4 className="text-xs font-semibold uppercase tracking-wide">
                      Missing Target Skills ({missingList.length})
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {missingList.length === 0 ? (
                      <span className="text-xs text-slate-400 italic">No missing required skills</span>
                    ) : (
                      missingList.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded text-xs font-medium bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                        >
                          {s}
                        </span>
                      ))
                    )}
                  </div>
                </Card>
              </div>

              {/* Actionable Recommendations + Interactive Proof-of-Skill Bullet Rewriter */}
              <Card>
                <div className="flex items-center gap-2 pb-2.5 border-b border-[#E5E7EB] dark:border-slate-700 mb-3">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-800 dark:text-slate-200">
                    Compatibility Improvement Recommendations
                  </h4>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {matchingResult.recommendations?.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-primary-600 font-bold">&bull;</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>

                {matchedList.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-slate-700 space-y-2.5">
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                      Proof-of-Skill Bullet Rewriter
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {matchedList.slice(0, 6).map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => {
                            setActiveProofSkill(skill);
                            setGeneratedProof(null);
                          }}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                            activeProofSkill === skill
                              ? 'bg-primary-600 text-white border-primary-600'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-[#E5E7EB] dark:border-slate-700 hover:border-primary-500'
                          }`}
                        >
                          Generate Quantified Bullet: {skill}
                        </button>
                      ))}
                    </div>

                    {activeProofSkill && (
                      <div className="p-3 rounded-md border border-[#E5E7EB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-900 space-y-2.5 text-xs">
                        <label className="block font-medium text-slate-700 dark:text-slate-300">
                          1-line context on a project built with <strong>{activeProofSkill}</strong>:
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={proofContext}
                            onChange={(e) => setProofContext(e.target.value)}
                            placeholder={`e.g. REST API endpoints for user authentication with ${activeProofSkill}`}
                            className="flex-1 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <Button type="button" size="sm" onClick={() => handleGenerateProofBullet(activeProofSkill)}>
                            Generate
                          </Button>
                        </div>

                        {generatedProof && (
                          <div className="p-3 rounded-md bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                Projected Match Score: {generatedProof.currentScore}% &rarr; {generatedProof.projectedScore}% (+{generatedProof.deltaPts} pts)
                              </span>
                              <button
                                type="button"
                                onClick={handleCopyProof}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary-600 dark:text-primary-400 hover:underline"
                              >
                                <Copy className="w-3 h-3" />
                                Copy
                              </button>
                            </div>
                            <p className="text-xs text-slate-800 dark:text-slate-200">
                              &bull; {generatedProof.bullet}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MatchingPage;
