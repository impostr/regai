import ConfidenceBadge from './ConfidenceBadge';
import { Clock } from 'lucide-react';

export default function ResultPanel({ result, children }) {
  if (!result) return null;

  return (
    <div className="card mt-6 space-y-4 animate-in fade-in slide-in-from-bottom-2">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="section-title mb-0">Results</h3>
        <div className="flex items-center gap-3">
          {result.confidence && <ConfidenceBadge level={result.confidence} />}
          {result.processing_time_ms !== undefined && (
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Clock className="w-3 h-3" />
              {result.processing_time_ms.toFixed(0)} ms
            </span>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
