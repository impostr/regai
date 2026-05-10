import { useState } from 'react';
import { AlertTriangle, AlertCircle, Skull, UserMinus, Hospital, Info } from 'lucide-react';
import FileUpload from '../components/FileUpload';
import ResultPanel from '../components/ResultPanel';
import { classifyCase, classifyFile } from '../api/client';

const SEVERITY_CONFIG = {
  death: {
    label: 'Death',
    icon: Skull,
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-700',
    badge: 'bg-red-100 text-red-800',
    bar: 'bg-red-500',
  },
  disability: {
    label: 'Disability',
    icon: UserMinus,
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    text: 'text-orange-700',
    badge: 'bg-orange-100 text-orange-800',
    bar: 'bg-orange-500',
  },
  hospitalisation: {
    label: 'Hospitalisation',
    icon: Hospital,
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    text: 'text-yellow-700',
    badge: 'bg-yellow-100 text-yellow-800',
    bar: 'bg-yellow-500',
  },
  other: {
    label: 'Other / Medically Significant',
    icon: Info,
    bg: 'bg-slate-50',
    border: 'border-slate-200',
    text: 'text-slate-700',
    badge: 'bg-slate-100 text-slate-700',
    bar: 'bg-slate-400',
  },
};

export default function ClassifyPage() {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [existingCases, setExistingCases] = useState('');
  const [checkDuplicate, setCheckDuplicate] = useState(true);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!text.trim() && !file) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const existing = existingCases.trim()
        ? existingCases.split('\n---\n').map((s) => s.trim()).filter(Boolean)
        : null;
      let res;
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('check_duplicate', checkDuplicate);
        res = await classifyFile(fd);
      } else {
        res = await classifyCase({
          text,
          check_duplicate: checkDuplicate,
          existing_cases: existing,
        });
      }
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || 'An error occurred. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const cfg = result ? SEVERITY_CONFIG[result.severity] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-orange-50">
          <AlertTriangle className="w-5 h-5 text-orange-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">SAE Classification</h1>
          <p className="text-sm text-slate-500">Classify adverse event severity and detect duplicates (WHO-UMC definitions)</p>
        </div>
      </div>

      <div className="card space-y-5">
        <div>
          <label className="label">Upload SAE document (optional)</label>
          <FileUpload onFile={setFile} />
        </div>

        <div>
          <label className="label">Or paste SAE report text</label>
          <textarea
            className="input-field resize-none h-36"
            placeholder="Paste the SAE case narration here…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <input
              id="dup"
              type="checkbox"
              checked={checkDuplicate}
              onChange={(e) => setCheckDuplicate(e.target.checked)}
              className="w-4 h-4 accent-orange-500"
            />
            <label htmlFor="dup" className="text-sm font-medium text-slate-700 cursor-pointer">
              Check for duplicate submissions
            </label>
          </div>
          {checkDuplicate && (
            <div>
              <label className="label text-xs">
                Existing case texts for comparison (separate with <code className="bg-slate-100 px-1 rounded">---</code> on its own line)
              </label>
              <textarea
                className="input-field resize-none h-24 text-xs"
                placeholder="Paste existing case texts here, separated by ---"
                value={existingCases}
                onChange={(e) => setExistingCases(e.target.value)}
              />
            </div>
          )}
        </div>

        {error && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{error}</div>
        )}

        <button
          className="btn-primary w-full justify-center"
          style={{ background: 'linear-gradient(135deg, #f97316, #ef4444)' }}
          onClick={submit}
          disabled={loading || (!text.trim() && !file)}
        >
          {loading ? (
            <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Classifying…</>
          ) : (
            <><AlertTriangle className="w-4 h-4" />Classify SAE</>
          )}
        </button>
      </div>

      {result && cfg && (
        <ResultPanel result={result}>
          {/* Severity banner */}
          <div className={`flex items-center gap-4 p-4 rounded-xl border ${cfg.bg} ${cfg.border}`}>
            <div className={`p-3 rounded-xl bg-white shadow-sm`}>
              <cfg.icon className={`w-6 h-6 ${cfg.text}`} />
            </div>
            <div className="flex-1">
              <p className={`text-lg font-bold ${cfg.text}`}>{cfg.label}</p>
              <p className="text-xs text-slate-500 mt-0.5">WHO-UMC Severity Classification</p>
            </div>
            <div className={`text-center px-4 py-2 rounded-xl bg-white shadow-sm`}>
              <p className="text-2xl font-black text-slate-800">P{result.priority_score}</p>
              <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wide">Priority</p>
            </div>
          </div>

          {/* Confidence score */}
          <div>
            <div className="flex justify-between text-sm mb-1.5">
              <span className="font-medium text-slate-700">Confidence Score</span>
              <span className="font-bold text-slate-800">{(result.confidence_score * 100).toFixed(1)}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${cfg.bar} transition-all duration-500`}
                style={{ width: `${result.confidence_score * 100}%` }}
              />
            </div>
          </div>

          {/* Reasoning */}
          {result.reasoning && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-1.5">Reasoning</p>
              <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-600 italic border border-slate-100">
                {result.reasoning}
              </div>
            </div>
          )}

          {/* Duplicate status */}
          <div className={`flex items-center gap-3 p-3 rounded-xl border ${
            result.is_duplicate
              ? 'bg-amber-50 border-amber-200'
              : 'bg-emerald-50 border-emerald-200'
          }`}>
            {result.is_duplicate ? (
              <>
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-amber-700">Possible Duplicate Detected</p>
                  <p className="text-xs text-amber-600 mt-0.5">
                    Similarity score: {((result.duplicate_similarity || 0) * 100).toFixed(1)}% — manual review recommended
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-emerald-700">No duplicates found</p>
              </>
            )}
          </div>
        </ResultPanel>
      )}
    </div>
  );
}
