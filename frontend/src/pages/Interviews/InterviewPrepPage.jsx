import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import { useNotification } from '../../context/NotificationContext';
import {
  HelpCircle,
  Sparkles,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Brain,
  Building2,
  BookOpen,
  PlayCircle,
  Info,
  Link,
  AlertTriangle,
  Trash2,
  FolderOpen,
  Clock
} from 'lucide-react';
import { formatDate } from '../../utils/formatDate';

const categoryColors = {
  Technical: 'primary',
  Behavioral: 'warning',
  DSA: 'danger',
  HR: 'success'
};

const InterviewPrepPage = () => {
  const navigate = useNavigate();
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questions, setQuestions] = useState([]);
  const [competencies, setCompetencies] = useState(null);
  const [currentPrepId, setCurrentPrepId] = useState(null);
  const [savedPreps, setSavedPreps] = useState([]);
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [activeTab, setActiveTab] = useState('All');
  const [isLoading, setIsLoading] = useState(false);
  const [companiesDirectory, setCompaniesDirectory] = useState([]);
  const [loadingDirectory, setLoadingDirectory] = useState(true);
  const [selectedCompanyData, setSelectedCompanyData] = useState(null);
  const { showToast } = useNotification();

  // Load company-role directory for smart selectors
  useEffect(() => {
    const loadDirectory = async () => {
      setLoadingDirectory(true);
      try {
        const res = await api.get('/ai/interviews/companies-roles');
        setCompaniesDirectory(res.data?.data || []);
      } catch (err) {
        // non-blocking — custom company still allowed
      } finally {
        setLoadingDirectory(false);
      }
    };

    const loadSaved = async () => {
      try {
        const res = await api.get('/ai/interviews/saved');
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        setSavedPreps(list);
        if (list.length > 0) {
          const latest = list[0];
          setQuestions(latest.questions || []);
          setJobTitle(latest.jobTitle || '');
          setCompany(latest.company || '');
          setDifficulty(latest.difficulty || 'Medium');
          setCurrentPrepId(latest._id);
        }
      } catch (err) {
        // silent
      }
    };

    loadDirectory();
    loadSaved();
  }, []);

  // Update roles dropdown when company changes
  useEffect(() => {
    if (company) {
      const found = companiesDirectory.find(
        (c) => c.name.toLowerCase() === company.toLowerCase()
      );
      setSelectedCompanyData(found || null);
    } else {
      setSelectedCompanyData(null);
    }
  }, [company, companiesDirectory]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!jobTitle.trim()) {
      showToast('Please enter a target role', 'error');
      return;
    }

    setIsLoading(true);
    setExpandedIndex(null);
    try {
      const res = await api.post('/ai/interviews/generate', {
        jobTitle: jobTitle.trim(),
        company: company.trim(),
        difficulty
      });

      const { prep, competencies: comps } = res.data?.data || {};
      const prepData = prep || res.data?.data;
      setQuestions(prepData?.questions || []);
      setCurrentPrepId(prepData?._id || null);
      setActiveTab('All');
      if (comps) setCompetencies(comps);
      if (prepData?._id) {
        setSavedPreps((prev) => [prepData, ...prev.filter((p) => p._id !== prepData._id)]);
      }

      showToast(`Saved prep bank for ${prepData?.jobTitle || jobTitle}!`, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to generate interview prep questions', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSavedPrep = (prep) => {
    if (!prep?._id) return;
    setCurrentPrepId(prep._id);
    setJobTitle(prep.jobTitle || '');
    setCompany(prep.company || '');
    setDifficulty(prep.difficulty || 'Medium');
    setQuestions(Array.isArray(prep.questions) ? prep.questions : []);
    setActiveTab('All');
    setExpandedIndex(null);
  };

  const handleDeleteSavedPrep = async (e, prepId) => {
    e.stopPropagation();
    try {
      await api.delete(`/ai/interviews/saved/${prepId}`);
      const remaining = savedPreps.filter((p) => p._id !== prepId);
      setSavedPreps(remaining);
      if (currentPrepId === prepId) {
        if (remaining.length > 0) {
          handleSelectSavedPrep(remaining[0]);
        } else {
          setCurrentPrepId(null);
          setQuestions([]);
        }
      }
      showToast('Saved prep bank deleted', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete saved prep bank', 'error');
    }
  };

  const handlePracticeWhatYouPrepared = (prepOverride = null) => {
    const target = prepOverride || savedPreps.find((p) => p._id === currentPrepId) || {
      _id: currentPrepId,
      company,
      jobTitle,
      difficulty,
      questions
    };
    if (!target?._id) {
      showToast('Generate an interview prep session first', 'warning');
      return;
    }
    showToast('Launching mock interview with your prep bank...', 'info');
    navigate('/interviews/mock', {
      state: {
        prepSessionId: target._id,
        company: target.company || company,
        role: target.jobTitle || jobTitle,
        difficulty: target.difficulty || difficulty
      }
    });
  };

  const filteredQuestions = activeTab === 'All'
    ? questions
    : questions.filter((q) => q.category === activeTab);

  const knownCompanies = companiesDirectory.map((c) => c.name);
  const knownRoles = selectedCompanyData?.roles?.map((r) => r.title) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Interview Prep
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Generate and save practice questions for your target role.
          </p>
        </div>
        {questions.length > 0 && currentPrepId && (
          <Button onClick={() => handlePracticeWhatYouPrepared()} variant="primary" size="sm">
            <PlayCircle className="w-4 h-4 mr-1.5" />
            Practice What You Prepared
          </Button>
        )}
      </div>

      {/* Generator Form */}
      <Card>
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Company selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Company
              </label>
              {loadingDirectory ? (
                <Skeleton className="h-9 w-full rounded-xl" />
              ) : (
                <div className="relative">
                  <input
                    list="company-suggestions"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Infosys, TCS, Google"
                    className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500"
                  />
                  <datalist id="company-suggestions">
                    {knownCompanies.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              )}
              {selectedCompanyData && (
                <p className="mt-1 text-[10px] text-primary-500 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified company profile loaded
                </p>
              )}
            </div>

            {/* Role selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Target Job Role *
              </label>
              {knownRoles.length > 0 ? (
                <div>
                  <select
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">— Select Role —</option>
                    {knownRoles.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                    <option value="__custom">Custom Role...</option>
                  </select>
                  {jobTitle === '__custom' && (
                    <input
                      type="text"
                      className="mt-2 w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500"
                      placeholder="Enter custom role name"
                      onChange={(e) => setJobTitle(e.target.value === '__custom' ? '' : e.target.value)}
                    />
                  )}
                </div>
              ) : (
                <input
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. System Engineer, SDE I"
                  className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500"
                />
              )}
            </div>

            {/* Difficulty */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Difficulty Level
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="Easy">Easy / Entry-Level</option>
                <option value="Medium">Medium / Mid-Level</option>
                <option value="Hard">Hard / Senior Staff</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button type="submit" className="w-full" isLoading={isLoading}>
                <Brain className="w-4 h-4 mr-2" />
                Generate Prep Bank
              </Button>
            </div>
          </div>

          {/* Company-Role Profile Info */}
          {selectedCompanyData && jobTitle && jobTitle !== '__custom' && (
            (() => {
              const matchedRole = selectedCompanyData.roles?.find(
                (r) => r.title.toLowerCase() === jobTitle.toLowerCase()
              );
              if (!matchedRole) return null;
              return (
                <div className="mt-2 p-3 rounded-xl bg-primary-50/60 dark:bg-primary-950/20 border border-primary-200/70 dark:border-primary-800/30 text-xs space-y-2">
                  <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300 font-semibold">
                    <Building2 className="w-3.5 h-3.5" />
                    {selectedCompanyData.name} · {matchedRole.title} · {matchedRole.level} Level
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-600 dark:text-slate-400">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Technical</span>
                      {matchedRole.competencies?.technical?.slice(0, 3).join(', ') || '—'}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">DSA</span>
                      {matchedRole.competencies?.dsa?.slice(0, 2).join(', ') || '—'}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Behavioral</span>
                      {matchedRole.competencies?.behavioral?.slice(0, 2).join(', ') || '—'}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">HR Focus</span>
                      {matchedRole.competencies?.hr?.slice(0, 1).join(', ') || '—'}
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </form>
      </Card>

      {/* Saved Prep Banks */}
      {savedPreps.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-primary-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Saved Prep Banks ({savedPreps.length})
              </h3>
            </div>
            <span className="text-[10px] text-slate-400">Auto-saved · Click any bank to study or practice</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {savedPreps.map((prep, prepIdx) => {
              const isSelected = currentPrepId === prep._id;
              const baseTitle = `${prep.jobTitle}${prep.company && prep.company !== 'General' ? ` @ ${prep.company}` : ''}`;
              const dupCount = savedPreps.filter(
                (p) => `${p.jobTitle}${p.company && p.company !== 'General' ? ` @ ${p.company}` : ''}` === baseTitle
              ).length;
              const uniqueCats = [...new Set((prep.questions || []).map((q) => q.category).filter(Boolean))];
              const focusLabel = uniqueCats.length === 1 ? uniqueCats[0] : (uniqueCats.length > 1 ? 'Mixed' : 'General');
              const batchNumber = savedPreps.length - prepIdx;
              const displayTitle = dupCount > 1 ? `${baseTitle} · #${batchNumber} · ${focusLabel}` : baseTitle;
              return (
                <div
                  key={prep._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectSavedPrep(prep)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectSavedPrep(prep);
                    }
                  }}
                  className={`p-3 rounded-md border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'border-primary-600 bg-primary-50/60 dark:bg-primary-950/40'
                      : 'border-[#E5E7EB] dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate" title={displayTitle}>
                        {displayTitle}
                      </span>
                      <Badge variant="default">{prep.difficulty || 'Medium'}</Badge>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {prep.questions?.length || 0} Questions · {prep.createdAt ? formatDate(prep.createdAt) : 'Saved'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePracticeWhatYouPrepared(prep);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-[11px] font-semibold transition-colors"
                    >
                      <PlayCircle className="w-3 h-3" />
                      Practice
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteSavedPrep(e, prep._id)}
                      title="Delete saved prep bank"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 hover:border-rose-300 dark:hover:border-rose-800 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Category Filter Pills */}
      {questions.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {['All', 'Technical', 'Behavioral', 'DSA', 'HR'].map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveTab(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                activeTab === cat
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
              {cat !== 'All' && (
                <span className="ml-1 opacity-70">
                  ({questions.filter((q) => q.category === cat).length})
                </span>
              )}
            </button>
          ))}

          {questions.length > 0 && (
            <div className="ml-auto flex items-center gap-1.5 text-[10px] text-slate-400 shrink-0">
              <BookOpen className="w-3 h-3" />
              {questions.filter((q) => q.groundedInCuratedResource).length}/{questions.length} from curated resources
            </div>
          )}
        </div>
      )}

      {/* Questions List */}
      {questions.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No interview prep cards generated yet"
          description="Select a company and role above to load curated, role-specific technical and behavioral questions."
        />
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((q, idx) => (
            <Card key={idx} hover className="overflow-hidden border border-slate-200 dark:border-slate-800">
              <div
                className="flex items-start justify-between gap-4 cursor-pointer"
                onClick={() => setExpandedIndex(expandedIndex === idx ? null : idx)}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={categoryColors[q.category] || 'primary'}>
                      {q.category}
                    </Badge>
                    <span className="text-[10px] text-slate-400 font-medium">{q.difficulty}</span>
                    {q.topic && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                        {q.topic}
                      </span>
                    )}
                    {q.groundedInCuratedResource && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Verified Source
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {q.question}
                  </h3>
                </div>

                <div className="flex items-center gap-2 text-slate-400 shrink-0">
                  {expandedIndex === idx ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {/* Collapsible Guidance */}
              {expandedIndex === idx && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4 text-xs animate-fade-in">
                  {/* Expected Answer Points */}
                  {q.expectedAnswerPoints && q.expectedAnswerPoints.length > 0 && (
                    <div className="p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-blue-700 dark:text-blue-400 block mb-2">
                        Expected Answer Points
                      </span>
                      <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                        {q.expectedAnswerPoints.map((pt, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-blue-500 font-bold mt-0.5">•</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* STAR Framework */}
                  {q.starFramework && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-primary-600 dark:text-primary-400 block">
                        STAR Framework Answer Structure
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-600 dark:text-slate-300">
                        {q.starFramework.situation && (
                          <div>
                            <strong className="text-slate-800 dark:text-slate-200">Situation: </strong>
                            {q.starFramework.situation}
                          </div>
                        )}
                        {q.starFramework.task && (
                          <div>
                            <strong className="text-slate-800 dark:text-slate-200">Task: </strong>
                            {q.starFramework.task}
                          </div>
                        )}
                        {q.starFramework.action && (
                          <div>
                            <strong className="text-slate-800 dark:text-slate-200">Action: </strong>
                            {q.starFramework.action}
                          </div>
                        )}
                        {q.starFramework.result && (
                          <div>
                            <strong className="text-slate-800 dark:text-slate-200">Result: </strong>
                            {q.starFramework.result}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Model Answer */}
                  {q.modelAnswer && (
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400 block mb-1">
                        Model Answer Guide
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed bg-emerald-50/50 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                        {q.modelAnswer}
                      </p>
                    </div>
                  )}

                  {/* Follow-up Questions */}
                  {q.followUpQuestions && q.followUpQuestions.length > 0 && (
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-amber-600 dark:text-amber-400 block mb-1">
                        Likely Follow-Up Questions
                      </span>
                      <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                        {q.followUpQuestions.map((fq, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-amber-500 font-bold">→</span>
                            <span>{fq}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Source Reference */}
                  {q.sourceName && (
                    <div className="flex items-start gap-1.5 text-[10px] text-slate-400">
                      <BookOpen className="w-3 h-3 mt-0.5 shrink-0" />
                      <span>Source: <span className="font-medium">{q.sourceName}</span>
                        {q.sourceUrl && (
                          <a
                            href={q.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-1 text-primary-500 hover:underline inline-flex items-center gap-0.5"
                          >
                            <Link className="w-2.5 h-2.5" /> View
                          </a>
                        )}
                      </span>
                    </div>
                  )}

                  {/* Disclosure for non-curated */}
                  {q.disclosedLimitation && (
                    <div className="flex items-start gap-1.5 text-[10px] text-amber-600 dark:text-amber-400 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                      <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
                      <span>{q.disclosedLimitation}</span>
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}

          {/* Practice What You Prepared CTA */}
          {currentPrepId && (
            <Card className="bg-gradient-to-r from-primary-50 to-indigo-50 dark:from-primary-950/30 dark:to-indigo-950/30 border border-primary-200 dark:border-primary-800">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">
                    Ready to Test Your Knowledge?
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Start a mock interview using the same competency profile as this prep session.
                    Questions will differ but test the same syllabus.
                  </p>
                </div>
                <Button onClick={() => handlePracticeWhatYouPrepared()} className="shrink-0">
                  <PlayCircle className="w-4 h-4 mr-2" />
                  Practice What You Prepared
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default InterviewPrepPage;
