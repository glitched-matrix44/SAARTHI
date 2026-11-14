import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import { useNotification } from '../../context/NotificationContext';
import {
  Upload,
  FileText,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Trash2,
  Download,
  Copy
} from 'lucide-react';
import { formatDate } from '../../utils/formatDate';

const ResumePage = () => {
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isTailorModalOpen, setIsTailorModalOpen] = useState(false);
  const [tailorJobTitle, setTailorJobTitle] = useState('');
  const [tailorJobDesc, setTailorJobDesc] = useState('');
  const [tailoredResult, setTailoredResult] = useState(null);
  const [isTailoring, setIsTailoring] = useState(false);
  const { showToast } = useNotification();

  const fetchResumes = async () => {
    try {
      const res = await api.get('/resumes');
      const list = res.data.data || [];
      setResumes(list);
      if (list.length > 0) {
        loadResumeDetails(list[0]._id);
      }
    } catch (err) {
      showToast('Error loading resumes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadResumeDetails = async (resumeId) => {
    try {
      const res = await api.get(`/resumes/${resumeId}`);
      setSelectedResume(res.data.data.resume);
      setAnalysis(res.data.data.analysis);
    } catch (err) {
      showToast('Error loading resume details', 'error');
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('resume', file);

    setIsUploading(true);
    try {
      const res = await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      showToast('Resume uploaded and analyzed by AI!', 'success');
      fetchResumes();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to upload resume', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleTailorResume = async (e) => {
    e.preventDefault();
    if (!selectedResume) return;

    setIsTailoring(true);
    try {
      const res = await api.post('/ai/tailoring/optimize', {
        resumeId: selectedResume._id,
        jobTitle: tailorJobTitle,
        jobDescription: tailorJobDesc
      });
      setTailoredResult(res.data.data.tailoredSuggestions);
      showToast('AI bullet optimization generated!', 'success');
    } catch (err) {
      showToast('Failed to optimize resume', 'error');
    } finally {
      setIsTailoring(false);
    }
  };

  const handleSaveTailoredVersion = async () => {
    if (!tailoredResult || !selectedResume) return;
    try {
      await api.post('/ai/tailoring/save-version', {
        originalResumeId: selectedResume._id,
        versionName: `Tailored for ${tailorJobTitle || 'Target Role'}`,
        targetRole: tailorJobTitle,
        optimizedSummary: tailoredResult.optimizedSummary,
        optimizedExperience: tailoredResult.optimizedExperience,
        highlightedKeywords: tailoredResult.highlightedKeywords
      });
      showToast('Tailored version saved to versions vault!', 'success');
      setIsTailorModalOpen(false);
    } catch (err) {
      showToast('Error saving tailored version', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AI Resume Analyzer & Optimizer
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            PyMuPDF parsing, ATS compatibility audit, weak bullet point transformation.
          </p>
        </div>

        {/* Upload Button */}
        <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-sm transition-all">
          <Upload className="w-4 h-4" />
          <span>{isUploading ? 'Analyzing...' : 'Upload PDF Resume'}</span>
          <input
            type="file"
            accept=".pdf,.doc,.docx"
            className="hidden"
            onChange={handleFileUpload}
            disabled={isUploading}
          />
        </label>
      </div>

      {loading ? (
        <Skeleton className="h-96" />
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No resume uploaded yet"
          description="Upload your PDF resume to receive an ATS score, weak bullet analysis, and skill extraction."
          action={
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-semibold shadow-sm">
              <Upload className="w-4 h-4" />
              Upload PDF
              <input type="file" accept=".pdf" className="hidden" onChange={handleFileUpload} />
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
                Your Uploaded Resumes
              </h3>
              <div className="space-y-2">
                {resumes.map((r) => (
                  <div
                    key={r._id}
                    onClick={() => loadResumeDetails(r._id)}
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      selectedResume?._id === r._id
                        ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <FileText className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs truncate">{r.filename}</span>
                    </div>
                    {r.isPrimary && <Badge variant="primary">Primary</Badge>}
                  </div>
                ))}
              </div>
            </Card>

            {/* ATS Score Card */}
            {analysis && (
              <Card className="text-center p-6 bg-gradient-to-b from-white to-slate-50 dark:from-slate-800 dark:to-slate-900">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Overall ATS Quality Score
                </span>
                <div className="relative inline-flex items-center justify-center my-4">
                  <div className="w-28 h-28 rounded-full border-8 border-primary-500 flex items-center justify-center">
                    <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                      {analysis.overallScore}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-left pt-3 border-t border-slate-100 dark:border-slate-700">
                  <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <span className="text-slate-400 block text-[10px]">ATS Readiness</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{analysis.atsScore}%</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <span className="text-slate-400 block text-[10px]">Skills Detected</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{analysis.detectedSkills?.length || 0} Skills</span>
                  </div>
                </div>

                <Button
                  onClick={() => setIsTailorModalOpen(true)}
                  className="w-full mt-4"
                  size="sm"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  Tailor for a Specific Job
                </Button>
              </Card>
            )}
          </div>

          {/* Right Column: In-Depth Section Audit & Weak Bullets */}
          <div className="lg:col-span-2 space-y-6">
            {/* Missing Sections Alert */}
            {analysis?.missingSections?.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div className="text-xs">
                  <span className="font-bold text-amber-900 dark:text-amber-200 block mb-0.5">
                    Missing Standard Resume Sections:
                  </span>
                  <p className="text-amber-800 dark:text-amber-300">
                    We noticed missing or unparsed sections: {analysis.missingSections.join(', ')}. ATS systems favor resumes with standard headers.
                  </p>
                </div>
              </div>
            )}

            {/* Weak Bullet Points Optimizer */}
            <Card>
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-700 mb-4">
                <Sparkles className="w-4 h-4 text-primary-500" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Weak Bullet Point Detection & Optimization
                </h3>
              </div>

              <div className="space-y-4">
                {(!analysis?.weakBulletPoints || analysis.weakBulletPoints.length === 0) ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No weak bullet points detected. Excellent formatting!</p>
                ) : (
                  analysis.weakBulletPoints.map((bp, i) => (
                    <div key={i} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500">Original (Passive)</span>
                        <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 line-through decoration-rose-400">
                          "{bp.original}"
                        </p>
                      </div>

                      <div className="text-xs text-slate-500 dark:text-slate-400 italic">
                        Critique: {bp.critique}
                      </div>

                      <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">AI Suggested (Action-Oriented & Quantified)</span>
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">
                          "{bp.suggestion}"
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Extracted Skills Cloud */}
            <Card>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 mb-3">
                Detected Skills Cloud
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(analysis?.detectedSkills || []).map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Tailor Resume Modal */}
      <Modal
        isOpen={isTailorModalOpen}
        onClose={() => setIsTailorModalOpen(false)}
        title="AI Resume Tailor & Optimizer"
        size="lg"
      >
        {!tailoredResult ? (
          <form onSubmit={handleTailorResume} className="space-y-4">
            <Input
              label="Target Job Title"
              required
              value={tailorJobTitle}
              onChange={(e) => setTailorJobTitle(e.target.value)}
              placeholder="e.g. Senior Backend Engineer"
            />
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Job Description
              </label>
              <textarea
                rows={5}
                required
                value={tailorJobDesc}
                onChange={(e) => setTailorJobDesc(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
                placeholder="Paste the job description..."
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
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-400 mb-1">Optimized Professional Summary</h4>
              <p className="text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border text-slate-800 dark:text-slate-200">
                {tailoredResult.optimizedSummary}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-400 mb-1">Optimized Experience Bullets</h4>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {tailoredResult.optimizedExperience?.map((exp, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                      {exp.role} at {exp.company}
                    </span>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                      {exp.tailoredBullets?.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button variant="outline" onClick={() => setTailoredResult(null)}>
                Modify Inputs
              </Button>
              <Button onClick={handleSaveTailoredVersion}>
                Approve & Save Tailored Version
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ResumePage;
