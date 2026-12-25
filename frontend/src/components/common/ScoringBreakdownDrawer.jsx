import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';

/**
 * Collapsible "View Scoring Formula & Breakdown" drawer for interview explainability.
 * Displays exact deterministic weights, rule breakdown, and proof counts.
 */
const ScoringBreakdownDrawer = ({
  title = 'View Scoring Formula & Breakdown',
  formula = '',
  items = [],
  notes = [],
  className = ''
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className={`border border-[#E5E7EB] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 overflow-hidden ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-primary-600" />
          {title}
        </span>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>

      {open && (
        <div className="px-4 py-3 border-t border-[#E5E7EB] dark:border-slate-700 text-xs space-y-3 bg-[#F9FAFB] dark:bg-slate-900">
          {formula && (
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 block mb-1">
                Formula
              </span>
              <code className="block px-2.5 py-1.5 rounded bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 font-mono text-[11px] text-slate-800 dark:text-slate-200">
                {formula}
              </code>
            </div>
          )}

          {items.length > 0 && (
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      {item.label}
                      {item.weight && (
                        <span className="ml-1.5 text-[10px] text-slate-400">({item.weight})</span>
                      )}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.value !== undefined && item.value !== null ? `${item.value}${item.suffix ?? '%'}` : 'N/A'}
                      {item.contribution ? (
                        <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                          {item.contribution}
                        </span>
                      ) : null}
                    </span>
                  </div>
                  {typeof item.value === 'number' && (
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary-600"
                        style={{ width: `${Math.min(100, Math.max(0, item.value))}%` }}
                      />
                    </div>
                  )}
                  {item.detail && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.detail}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {notes.length > 0 && (
            <ul className="pt-2 border-t border-[#E5E7EB] dark:border-slate-700 space-y-1 text-[11px] text-slate-500 dark:text-slate-400 list-disc pl-4">
              {notes.map((n, idx) => (
                <li key={idx}>{n}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default ScoringBreakdownDrawer;
