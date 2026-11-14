import React, { useState, useEffect } from 'react';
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
  Brain
} from 'lucide-react';

const InterviewPrepPage = () => {
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questions, setQuestions] = useState([]);
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [activeTab, setActiveTab] = useState('All');
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useNotification();

  useEffect(() => {
    // Load existing prep session if any
    const loadSaved = async () => {
      try {
        const res = await api.get('/ai/interviews/saved');
        const list = res.data.data || [];
        if (list.length > 0) {
          setQuestions(list[0].questions || []);
          setJobTitle(list[0].jobTitle || '');
        }
      } catch (err) {
        // silent
      }
    };
    loadSaved();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!jobTitle) {
      showToast('Please enter a target role', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.post('/ai/interviews/generate', {
        jobTitle,
        company,
        difficulty
      });
      setQuestions(res.data.data.questions || []);
      showToast('Targeted interview questions generated!', 'success');
    } catch (err) {
      showToast('Failed to generate interview prep questions', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredQuestions = activeTab === 'All'
    ? questions
    : questions.filter((q) => q.category === activeTab);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          AI Interview Preparation & Question Bank
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Master job-specific technical, behavioral, HR, and DSA questions structured with the STAR framework.
        </p>
      </div>

      {/* Generator Form */}
      <Card>
        <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Input
            label="Target Job Role *"
            required
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Full Stack Developer"
          />

          <Input
            label="Company (Optional)"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="e.g. Stripe, Airbnb"
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Difficulty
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
        </form>
      </Card>

      {/* Category Filter Pills */}
      {questions.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {['All', 'Technical', 'Behavioral', 'DSA', 'HR'].map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveTab(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === cat
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Questions List */}
      {questions.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No interview prep cards generated yet"
          description="Enter a target role and company above to generate high-yield technical and behavioral questions."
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
                  <div className="flex items-center gap-2">
                    <Badge variant={q.category === 'Technical' ? 'primary' : 'warning'}>
                      {q.category}
                    </Badge>
                    <span className="text-[10px] text-slate-400 font-medium">{q.difficulty}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {q.question}
                  </h3>
                </div>

                <div className="flex items-center gap-2 text-slate-400">
                  {expandedIndex === idx ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {/* Collapsible Guidance & STAR Framework */}
              {expandedIndex === idx && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4 text-xs animate-fade-in">
                  {q.starFramework && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-primary-600 dark:text-primary-400 block">
                        STAR Framework Answer Structure
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-600 dark:text-slate-300">
                        <div>
                          <strong className="text-slate-800 dark:text-slate-200">Situation: </strong>
                          {q.starFramework.situation}
                        </div>
                        <div>
                          <strong className="text-slate-800 dark:text-slate-200">Task: </strong>
                          {q.starFramework.task}
                        </div>
                        <div>
                          <strong className="text-slate-800 dark:text-slate-200">Action: </strong>
                          {q.starFramework.action}
                        </div>
                        <div>
                          <strong className="text-slate-800 dark:text-slate-200">Result: </strong>
                          {q.starFramework.result}
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400 block mb-1">
                      Model Answer Guide
                    </span>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed bg-emerald-50/50 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                      {q.modelAnswer}
                    </p>
                  </div>

                  {q.tips && (
                    <div className="text-[11px] text-slate-400 italic">
                      Tip: {q.tips}
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default InterviewPrepPage;
