import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import ScoringBreakdownDrawer from '../../components/common/ScoringBreakdownDrawer';
import { useNotification } from '../../context/NotificationContext';
import {
  Upload,
  FileText,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  Trash2,
  Lightbulb,
  Loader2,
  Award,
  CheckCircle2,
  XCircle
} from 'lucide-react';

const ResumePage = () => {
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState(null);
  const [selectedResume, setSelectedResume] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [isTailorModalOpen, setIsTailorModalOpen] = useState(false);
  const [tailorJobTitle, setTailorJobTitle] = useState('');
  const [tailorJobDesc, setTailorJobDesc] = useState('');
  const [tailoredResult, setTailoredResult] = useState(null);
  const [isTailoring, setIsTailoring] = useState(false);
  const { showToast } = useNotification();

  // Guards against out-of-order responses when switching resumes rapidly
  const detailsRequestRef = useRef(0);
  const selectedIdRef = useRef(null);
  const didInitialFetchRef = useRef(false);

  useEffect(() => {
    selectedIdRef.current = selectedResumeId;
  }, [selectedResumeId]);

  const loadResumeDetails = useCallback(async (resumeId) => {
    if (!resumeId) {
      setSelectedResumeId(null);
      setSelectedResume(null);
      setAnalysis(null);
      return;
    }

    // Highlight immediately on click
    setSelectedResumeId(resumeId);
    selectedIdRef.current = resumeId;
    setTailoredResult(null);
    setDetailsLoading(true);

    const requestId = ++detailsRequestRef.current;
    try {
      const res = await api.get(`/resumes/${resumeId}`);
      if (requestId !== detailsRequestRef.current) return; // stale response
      const payload = res?.data?.data;
      setSelectedResume(payload?.resume ?? null);
      setAnalysis(payload?.analysis ?? null);
    } catch (err) {
      if (requestId !== detailsRequestRef.current) return;
      setSelectedResume(null);
      setAnalysis(null);
      showToast(err?.response?.data?.message || 'Error loading resume details', 'error');
    } finally {
      if (requestId === detailsRequestRef.current) {
        setDetailsLoading(false);
      }
    }
  }, [showToast]);

  const fetchResumes = useCallback(async (preferredResumeId = null) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.get('/resumes');
      const data = res?.data?.data;
      const list = Array.isArray(data) ? data : [];
      setResumes(list);

      if (list.length > 0) {
        const currentId = selectedIdRef.current;
        const targetId =
          preferredResumeId && list.some((r) => r._id === preferredResumeId)
            ? preferredResumeId
            : currentId && list.some((r) => r._id === currentId)
              ? currentId
              : list[0]?._id;
        if (targetId) {
          await loadResumeDetails(targetId);
        }
      } else {
        setSelectedResumeId(null);
        setSelectedResume(null);
        setAnalysis(null);
      }
    } catch (err) {
      const message = err?.response?.data?.message || 'Error loading resumes';
      setLoadError(message);
      setResumes([]);
      setSelectedResumeId(null);
      setSelectedResume(null);
      setAnalysis(null);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  }, [loadResumeDetails, showToast]);

  // Initial load only — never resets user selection on re-renders or notification polls
  useEffect(() => {
    if (didInitialFetchRef.current) return;
    didInitialFetchRef.current = true;
    fetchResumes();
  }, [fetchResumes]);

  const handleSelectResume = (resumeId) => {
    if (!resumeId || resumeId === selectedResumeId) return;
    loadResumeDetails(resumeId);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const formData = new FormData();
    formData.append('resume', file);

    setIsUploading(true);
    setUploadError(null);
    try {
      const res = await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const payload = res?.data?.data;
      const uploadedResume = payload?.resume ?? null;
      const uploadedAnalysis = payload?.analysis ?? null;

      if (uploadedResume?._id) {
        // Cancel any in-flight detail fetch and immediately activate the newly uploaded resume
        detailsRequestRef.current += 1;
        setDetailsLoading(false);
        setResumes((prev) => [uploadedResume, ...prev.filter((r) => r._id !== uploadedResume._id)]);
        setSelectedResumeId(uploadedResume._id);
        selectedIdRef.current = uploadedResume._id;
        setSelectedResume(uploadedResume);
        setAnalysis(uploadedAnalysis);
        setTailoredResult(null);
      } else {
        await fetchResumes();
      }
      showToast('Resume parsed and audited from your uploaded file!', 'success');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to parse or upload resume';
      setUploadError(msg);
      showToast(msg, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSetPrimaryResume = async (e, resumeId) => {
    e.stopPropagation();
    if (!resumeId) return;
    try {
      await api.patch(`/resumes/${resumeId}/primary`);
      setResumes((prev) => prev.map((r) => ({ ...r, isPrimary: r._id === resumeId })));
      if (selectedResume?._id === resumeId) {
        setSelectedResume((prev) => (prev ? { ...prev, isPrimary: true } : prev));
      }
      showToast('Primary resume updated', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to set primary resume', 'error');
    }
  };

  const handleDeleteResume = async (e, resumeId) => {
    e.stopPropagation();
    if (!resumeId) return;
    try {
      await api.delete(`/resumes/${resumeId}`);
      const remaining = resumes.filter((r) => r._id !== resumeId);
      setResumes(remaining);
      if (selectedResumeId === resumeId) {
        if (remaining.length > 0) {
          await loadResumeDetails(remaining[0]._id);
        } else {
          setSelectedResumeId(null);
          selectedIdRef.current = null;
          setSelectedResume(null);
          setAnalysis(null);
        }
      }
      showToast('Resume removed', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to delete resume', 'error');
    }
  };

  const handleTailorResume = async (e) => {
    e.preventDefault();
    const activeId = selectedResumeId || selectedResume?._id;
    if (!activeId) return;

    const cleanTitle = tailorJobTitle.trim();
    const cleanDesc = tailorJobDesc.trim();
    if (!cleanTitle) {
      showToast('Please enter a Target Job Title', 'warning');
      return;
    }

    setIsTailoring(true);
    try {
      const res = await api.post('/ai/tailoring/optimize', {
        resumeId: activeId,
        jobTitle: cleanTitle,
        jobDescription: cleanDesc
      });
      const suggestions = res?.data?.data?.tailoredSuggestions ?? null;
      if (!suggestions) {
        showToast('No optimization suggestions were returned.', 'error');
        return;
      }
      setTailoredResult(suggestions);
      showToast(`Tailored resume generated for ${cleanTitle}!`, 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to optimize resume', 'error');
    } finally {
      setIsTailoring(false);
    }
  };

  const handleSaveTailoredVersion = async () => {
    if (!tailoredResult || !selectedResume?._id) return;
    try {
      await api.post('/ai/tailoring/save-version', {
        originalResumeId: selectedResume._id,
        versionName: `Tailored for ${tailorJobTitle || 'Target Role'}`,
        targetRole: tailorJobTitle,
        optimizedSummary: tailoredResult.optimizedSummary || '',
        optimizedExperience: Array.isArray(tailoredResult.optimizedExperience)
          ? tailoredResult.optimizedExperience
          : [],
        highlightedKeywords: Array.isArray(tailoredResult.highlightedKeywords)
          ? tailoredResult.highlightedKeywords
          : []
      });
      showToast('Tailored resume saved to Documents!', 'success');
      setIsTailorModalOpen(false);
      setTailoredResult(null);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Error saving tailored version', 'error');
    }
  };

  const missingSections = Array.isArray(analysis?.missingSections) ? analysis.missingSections : [];
  const weakBulletPoints = Array.isArray(analysis?.weakBulletPoints) ? analysis.weakBulletPoints : [];
  const certificationsAudit = Array.isArray(analysis?.certificationsAudit) ? analysis.certificationsAudit : [];
  const detectedSkills = Array.isArray(analysis?.detectedSkills) ? analysis.detectedSkills : [];
  const detectedSoftSkills = Array.isArray(selectedResume?.parsedData?.skills?.soft)
    ? selectedResume.parsedData.skills.soft
    : [];
  const recommendations = Array.isArray(analysis?.recommendations) ? analysis.recommendations : [];
  const sectionScores = analysis?.sectionScores || null;
  const overallScore = typeof analysis?.overallScore === 'number' ? analysis.overallScore : 0;
  const atsScore = typeof analysis?.atsScore === 'number' ? analysis.atsScore : 0;
  const optimizedExperience = Array.isArray(tailoredResult?.optimizedExperience)
    ? tailoredResult.optimizedExperience
    : [];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Resume Audit
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Upload your resume to check ATS score and extracted skills.
          </p>
        </div>

        {/* Upload Button */}
        <label
          className={`cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-white text-sm font-medium transition-colors ${
            isUploading
              ? 'bg-primary-400 cursor-wait'
              : 'bg-primary-600 hover:bg-primary-700'
          }`}
        >
          {isUploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          <span>{isUploading ? 'Parsing & Auditing...' : 'Upload Resume'}</span>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            className="hidden"
            onChange={handleFileUpload}
            disabled={isUploading}
          />
        </label>
      </div>

      {/* Parsing in progress banner */}
      {isUploading && (
        <div className="p-4 rounded-xl bg-primary-50 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-800 flex items-center gap-3 text-sm text-primary-700 dark:text-primary-300">
          <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
          <span>Extracting text from your resume and running a fresh ATS & skill audit...</span>
        </div>
      )}

      {/* Upload / parse error banner */}
      {uploadError && !isUploading && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
          <button
            onClick={() => setUploadError(null)}
            className="text-rose-500 hover:underline font-semibold flex-shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <Skeleton className="h-96" />
      ) : loadError ? (
        <EmptyState
          icon={AlertTriangle}
          title="Could not load resumes"
          description={loadError}
          action={
            <Button onClick={() => fetchResumes(selectedResumeId)} size="sm">
              <RefreshCw className="w-4 h-4 mr-1.5" />
              Retry
            </Button>
          }
        />
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Upload a resume to run audit"
          description="No resume uploaded yet. Upload your PDF, DOCX, or TXT resume to extract real skills, detect weak bullet points, and compute your ATS compatibility score."
          action={
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-sm">
              <Upload className="w-4 h-4" />
              Upload PDF / DOCX / TXT
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={handleFileUpload}
                disabled={isUploading}
              />
            </label>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Resumes List & Score Dial */}
          <div className="space-y-6">
            {/* Resumes Select Card */}
            <Card>
              <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                Your Uploaded Resumes ({resumes.length})
              </h3>
              <div className="space-y-2">
                {resumes.map((r) => {
                  const isActive = selectedResumeId === r._id;
                  return (
                    <div
                      key={r._id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isActive}
                      onClick={() => handleSelectResume(r._id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectResume(r._id);
                        }
                      }}
                      className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all select-none ${
                        isActive
                          ? 'border-primary-500 ring-1 ring-primary-500/30 bg-primary-50/70 dark:bg-primary-950/50 text-primary-700 dark:text-primary-300 font-semibold shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <FileText className="w-4 h-4 flex-shrink-0" />
                        <span className="text-xs truncate">{r.filename || 'Untitled Resume'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {r.isPrimary ? (
                          <Badge variant="primary">Primary</Badge>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => handleSetPrimaryResume(e, r._id)}
                            className="px-2 py-0.5 rounded border border-[#E5E7EB] dark:border-slate-700 text-[10px] font-medium text-slate-600 dark:text-slate-300 hover:border-primary-600 hover:text-primary-600 transition-colors"
                          >
                            Set as Primary
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleDeleteResume(e, r._id)}
                          title="Delete resume"
                          className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* ATS Score Card */}
            {detailsLoading ? (
              <Skeleton className="h-64" />
            ) : analysis ? (
              <Card className="p-5">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Overall Resume Quality Score
                  </span>
                  <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {overallScore}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mb-4">
                  <div
                    className="h-full rounded-full bg-primary-600 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, overallScore))}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-left pt-3 border-t border-slate-100 dark:border-slate-700">
                  <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <span className="text-slate-400 block text-[10px]">ATS Readiness</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{atsScore}%</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <span className="text-slate-400 block text-[10px]">Skills Detected</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {detectedSkills.length} Tech
                    </span>
                  </div>
                </div>

                {/* Section Score Breakdown */}
                {sectionScores && (
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2 text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Section Completeness Breakdown
                    </span>
                    {[
                      { label: 'Contact Info', value: sectionScores.contact ?? 0 },
                      { label: 'Education', value: sectionScores.education ?? 0 },
                      { label: 'Skills', value: sectionScores.skills ?? 0 },
                      { label: 'Experience', value: sectionScores.experience ?? 0 },
                      { label: 'Formatting', value: sectionScores.formatting ?? 0 }
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="flex justify-between text-[11px] mb-0.5">
                          <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{item.value}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary-500 transition-all duration-300"
                            style={{ width: `${Math.min(100, Math.max(0, item.value))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <Button
                  onClick={() => setIsTailorModalOpen(true)}
                  className="w-full mt-4"
                  size="sm"
                  disabled={!selectedResume?._id}
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  Tailor for a Specific Job
                </Button>
              </Card>
            ) : selectedResume ? (
              <Card className="p-6 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No audit analysis is available for this resume yet. Re-upload to run a fresh audit.
                </p>
              </Card>
            ) : null}
          </div>

          {/* Right Column: In-Depth Section Audit & Weak Bullets */}
          <div className="lg:col-span-2 space-y-6">
            {detailsLoading ? (
              <Skeleton className="h-80" />
            ) : (
              <>
                {/* Missing Sections Alert */}
                {missingSections.length > 0 && (
                  <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <span className="font-bold text-amber-900 dark:text-amber-200 block mb-0.5">
                        Missing Standard Resume Sections:
                      </span>
                      <p className="text-amber-800 dark:text-amber-300">
                        Not detected in this resume: {missingSections.join(', ')}. Adding standard headers improves ATS parsing accuracy.
                      </p>
                    </div>
                  </div>
                )}

                {/* Extracted Skills Cloud */}
                <Card>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      Detected Technical Skills ({detectedSkills.length})
                    </h3>
                    {selectedResume?.filename && (
                      <span className="text-[11px] text-slate-400 truncate max-w-[240px]">
                        from {selectedResume.filename}
                      </span>
                    )}
                  </div>
                  {detectedSkills.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">
                      No standard technical skills were detected in this resume text.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {detectedSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {detectedSoftSkills.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                        Soft Skills ({detectedSoftSkills.length})
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {detectedSoftSkills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-primary-950/40 text-xs font-medium text-primary-700 dark:text-primary-300"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>

                {/* Weak Bullet Points Optimizer */}
                <Card>
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-700 mb-4">
                    <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      Weak Bullet Point Detection &amp; Optimization
                    </h3>
                  </div>

                  <div className="space-y-4">
                    {weakBulletPoints.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">
                        {analysis
                          ? 'No weak experience or project bullets detected.'
                          : 'Select an analyzed resume to view bullet point feedback.'}
                      </p>
                    ) : (
                      weakBulletPoints.map((bp, i) => (
                        <div key={i} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500">Original</span>
                            <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 line-through decoration-rose-400">
                              "{bp?.original || ''}"
                            </p>
                          </div>

                          {bp?.critique && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 italic">
                              Critique: {bp.critique}
                            </div>
                          )}

                          <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Suggested Rewrite</span>
                            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">
                              "{bp?.suggestion || ''}"
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>

                {/* Dedicated Certifications & Courses Audit */}
                {certificationsAudit.length > 0 && (
                  <Card>
                    <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-700 mb-4">
                      <Award className="w-4 h-4 text-indigo-500" />
                      <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                        Certifications &amp; Courses Audit ({certificationsAudit.length})
                      </h3>
                    </div>

                    <div className="space-y-3">
                      {certificationsAudit.map((cert, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {cert?.title || 'Untitled Certification'}
                            </span>
                            <Badge variant={cert?.missing?.length === 0 ? 'success' : 'warning'}>
                              {cert?.missing?.length === 0 ? 'Complete' : `${cert.missing.length} Missing`}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap gap-1.5 text-[11px]">
                            {[
                              { label: 'Issuer', ok: cert?.hasIssuer, value: cert?.issuer },
                              { label: 'Date', ok: cert?.hasDate, value: cert?.date },
                              { label: 'Score/Grade', ok: cert?.hasScore, value: cert?.score },
                              { label: 'Verification Link', ok: cert?.hasLink, value: cert?.hasLink ? 'Attached' : '' }
                            ].map((meta) => (
                              <span
                                key={meta.label}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${
                                  meta.ok
                                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {meta.ok ? (
                                  <CheckCircle2 className="w-3 h-3" />
                                ) : (
                                  <XCircle className="w-3 h-3" />
                                )}
                                <span>{meta.ok && meta.value ? `${meta.label}: ${meta.value}` : meta.label}</span>
                              </span>
                            ))}
                          </div>

                          {cert?.suggestion && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-400">
                              {cert.suggestion}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {/* Dynamic Recommendations */}
                {recommendations.length > 0 && (
                  <Card>
                    <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-700 mb-3">
                      <Lightbulb className="w-4 h-4 text-amber-500" />
                      <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                        Actionable Recommendations
                      </h3>
                    </div>
                    <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-disc pl-5">
                      {recommendations.map((rec, idx) => (
                        <li key={idx}>{rec}</li>
                      ))}
                    </ul>
                  </Card>
                )}

                {analysis && sectionScores && (
                  <ScoringBreakdownDrawer
                    title="View Scoring Formula & Breakdown"
                    formula="Overall = 35% Experience & Projects + 25% Skills + 15% Formatting + 15% Education + 10% Contact"
                    items={[
                      { label: 'Experience & Projects', weight: '35%', value: sectionScores.experience ?? 0 },
                      { label: 'Skills Depth & Categorization', weight: '25%', value: sectionScores.skills ?? 0 },
                      { label: 'ATS Formatting & Structure', weight: '15%', value: sectionScores.formatting ?? 0 },
                      { label: 'Education Completeness', weight: '15%', value: sectionScores.education ?? 0 },
                      { label: 'Contact Info & Links', weight: '10%', value: sectionScores.contact ?? 0 }
                    ]}
                    notes={[
                      'Every category starts at 0% with zero inflated baseline floors.',
                      'If Experience & Projects < 25%, Overall Quality is capped at 40%.',
                      'Fewer than 8 distinct technical skills caps Skills strictly below 35%.',
                      'Weak bullet detection runs strictly on Experience & Projects — Certifications are audited separately.'
                    ]}
                  />
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Tailor Resume Modal */}
      <Modal
        isOpen={isTailorModalOpen}
        onClose={() => {
          setIsTailorModalOpen(false);
          setTailoredResult(null);
        }}
        title="AI Resume Tailor & Optimizer"
        size="lg"
      >
        {!tailoredResult ? (
          <form onSubmit={handleTailorResume} className="space-y-4">
            <Input
              label="Target Job Title *"
              required
              value={tailorJobTitle}
              onChange={(e) => setTailorJobTitle(e.target.value)}
              placeholder="e.g. AIML Engineer, Frontend Developer"
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Job Description (Optional)
              </label>
              <textarea
                rows={5}
                value={tailorJobDesc}
                onChange={(e) => setTailorJobDesc(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
                placeholder="Paste the job description (or leave blank to infer core role competencies)..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" type="button" onClick={() => setIsTailorModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={isTailoring}>
                <Sparkles className="w-4 h-4 mr-1.5" />
                Generate Tailored Version
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Tailoring <strong className="text-slate-800 dark:text-slate-100">{selectedResume?.filename || 'Active Resume'}</strong> for <strong className="text-primary-600 dark:text-primary-400">{tailoredResult.targetRole || tailorJobTitle}</strong>
              </span>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-400 mb-1">Optimized Professional Summary</h4>
              <p className="text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                {tailoredResult.optimizedSummary || 'No summary generated.'}
              </p>
            </div>

            {Array.isArray(tailoredResult.highlightedKeywords) && tailoredResult.highlightedKeywords.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-400 mb-1.5">Target Role Keywords</h4>
                <div className="flex flex-wrap gap-1.5">
                  {tailoredResult.highlightedKeywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-primary-50 dark:bg-primary-950/40 text-[11px] font-medium text-primary-700 dark:text-primary-300 border border-primary-200/60 dark:border-primary-800/60"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-400 mb-1">Optimized Experience &amp; Project Bullets</h4>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {optimizedExperience.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">
                    No experience or project bullets found in this resume to tailor.
                  </p>
                ) : (
                  optimizedExperience.map((exp, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                        {exp?.company || 'Experience'}{exp?.role ? ` · ${exp.role}` : ''}
                      </span>
                      <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                        {(Array.isArray(exp?.tailoredBullets) ? exp.tailoredBullets : []).map((b, bIdx) => (
                          <li key={bIdx}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
              <Button variant="outline" onClick={() => setTailoredResult(null)}>
                Modify Inputs
              </Button>
              <Button onClick={handleSaveTailoredVersion}>
                Approve &amp; Save Tailored Version
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ResumePage;
