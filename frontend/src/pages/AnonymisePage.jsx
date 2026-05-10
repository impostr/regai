import { useState } from 'react';
import { Shield, Copy, Check, Eye, EyeOff } from 'lucide-react';
import FileUpload from '../components/FileUpload';
import ResultPanel from '../components/ResultPanel';
import { anonymiseText, anonymiseFile } from '../api/client';

export default function AnonymisePage() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState('both');
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showOriginal, setShowOriginal] = useState(false);
  const [copied, setCopied] = useState(false);

  const submit = async () => {
    if (!text.trim() && !file) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      let res;
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('mode', mode);
        res = await anonymiseFile(fd);
      } else {
        res = await anonymiseText({ text, mode });
      }
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || 'An error occurred. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const copy = (t) => {
    navigator.clipboard.writeText(t);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-violet-50">
          <Shield className="w-5 h-5 text-violet-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">PII / PHI Anonymisation</h1>
          <p className="text-sm text-slate-500">Two-step pseudonymisation → irreversible anonymisation pipeline</p>
        </div>
      </div>

      <div className="card space-y-5">
        {/* Mode selector */}
        <div>
          <label className="label">Anonymisation mode</label>
          <div className="flex gap-2 flex-wrap">
            {[
              { v: 'pseudonymise', label: 'Pseudonymise', desc: 'Reversible tokens' },
              { v: 'anonymise',    label: 'Anonymise',    desc: 'Irreversible' },
              { v: 'both',         label: 'Both',         desc: 'Full pipeline' },
            ].map(({ v, label, desc }) => (
              <button
                key={v}
                onClick={() => setMode(v)}
                className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all ${
                  mode === v
                    ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300'
                }`}
              >
                {label}
                <span className={`text-xs ml-1.5 ${mode === v ? 'text-violet-200' : 'text-slate-400'}`}>
                  ({desc})
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* File upload */}
        <div>
          <label className="label">Upload document (optional)</label>
          <FileUpload onFile={setFile} />
        </div>

        {/* Text input */}
        <div>
          <label className="label">Or paste text directly</label>
          <textarea
            className="input-field resize-none h-36"
            placeholder="Paste text containing PII/PHI here…&#10;e.g. Patient: Rajesh Kumar, Aadhaar 1234 5678 9012, Phone: 9876543210"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        {error && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        <button
          className="btn-primary w-full justify-center"
          onClick={submit}
          disabled={loading || (!text.trim() && !file)}
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Processing…
            </>
          ) : (
            <>
              <Shield className="w-4 h-4" />
              Anonymise
            </>
          )}
        </button>
      </div>

      {result && (
        <ResultPanel result={result}>
          {/* Entity count */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Entities Detected', value: result.entity_count },
              { label: 'k-Anonymity Est.', value: result.k_anonymity_estimate },
              { label: 'Categories', value: [...new Set(result.entities_detected.map(e => e.category))].length },
            ].map(({ label, value }) => (
              <div key={label} className="bg-slate-50 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-slate-800">{value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {/* Detected entities */}
          {result.entities_detected.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Detected Entities</p>
              <div className="flex flex-wrap gap-2">
                {result.entities_detected.map((e, i) => (
                  <span key={i} className="px-2.5 py-1 bg-violet-50 text-violet-700 rounded-lg text-xs font-mono border border-violet-100">
                    <span className="text-violet-400 mr-1">{e.category}</span>
                    {e.original.length > 20 ? e.original.slice(0, 20) + '…' : e.original}
                    <span className="text-violet-300 mx-1">→</span>
                    {e.token}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Output text */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-700">Anonymised Output</p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowOriginal(!showOriginal)}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
                >
                  {showOriginal ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showOriginal ? 'Hide original' : 'Show original'}
                </button>
                <button
                  onClick={() => copy(result.anonymised_text)}
                  className="flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
            <pre className="bg-slate-900 text-emerald-400 rounded-xl p-4 text-xs overflow-auto max-h-60 whitespace-pre-wrap font-mono leading-relaxed">
              {result.anonymised_text || '(empty)'}
            </pre>
          </div>

          {showOriginal && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Pseudonymised (Step 1)</p>
              <pre className="bg-slate-50 text-slate-600 rounded-xl p-4 text-xs overflow-auto max-h-40 whitespace-pre-wrap font-mono leading-relaxed border border-slate-100">
                {result.pseudonymised_text}
              </pre>
            </div>
          )}
        </ResultPanel>
      )}
    </div>
  );
}
