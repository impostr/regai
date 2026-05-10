import { useState } from 'react';
import { CheckSquare, AlertCircle, CheckCircle, XCircle, GitCompare } from 'lucide-react';
import FileUpload from '../components/FileUpload';
import ResultPanel from '../components/ResultPanel';
import { checkComplete, compareDocs } from '../api/client';

const DOC_TYPES = [
  { v: 'clinical_application', label: 'Clinical Application' },
  { v: 'sae_report',           label: 'SAE Report' },
];

function ScoreBar({ score }) {
  const pct = Math.round(score * 100);
  const color = pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm">
        <span className="font-medium text-slate-700">Completeness Score</span>
        <span className={`font-bold ${pct >= 80 ? 'text-emerald-600' : pct >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
          {pct}%
        </span>
      </div>
      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function CompletenessPage() {
  const [tab, setTab] = useState('check');
  const [text, setText] = useState('');
  const [docType, setDocType] = useState('sae_report');
  const [file, setFile] = useState(null);
  const [versionA, setVersionA] = useState('');
  const [versionB, setVersionB] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      let res;
      if (tab === 'check') {
        res = await checkComplete({ text, document_type: docType });
      } else {
        res = await compareDocs({ version_a: versionA, version_b: versionB, document_type: docType });
      }
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || 'An error occurred. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-50">
          <CheckSquare className="w-5 h-5 text-emerald-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Completeness & Comparison</h1>
          <p className="text-sm text-slate-500">Check field completeness and compare document versions</p>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl w-fit">
        {[
          { v: 'check', label: 'Completeness Check', icon: CheckSquare },
          { v: 'compare', label: 'Compare Versions', icon: GitCompare },
        ].map(({ v, label, icon: Icon }) => (
          <button
            key={v}
            onClick={() => { setTab(v); setResult(null); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      <div className="card space-y-5">
        <div>
          <label className="label">Document type</label>
          <select className="input-field" value={docType} onChange={(e) => setDocType(e.target.value)}>
            {DOC_TYPES.map(({ v, label }) => <option key={v} value={v}>{label}</option>)}
          </select>
        </div>

        {tab === 'check' ? (
          <>
            <div>
              <label className="label">Upload document (optional)</label>
              <FileUpload onFile={setFile} />
            </div>
            <div>
              <label className="label">Or paste document text</label>
              <textarea
                className="input-field resize-none h-40"
                placeholder="Paste document content…"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Version A (original)</label>
              <textarea
                className="input-field resize-none h-40"
                placeholder="Original document text…"
                value={versionA}
                onChange={(e) => setVersionA(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Version B (new)</label>
              <textarea
                className="input-field resize-none h-40"
                placeholder="Updated document text…"
                value={versionB}
                onChange={(e) => setVersionB(e.target.value)}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{error}</div>
        )}

        <button
          className="btn-primary w-full justify-center"
          style={{ background: 'linear-gradient(135deg, #10b981, #0d9488)' }}
          onClick={submit}
          disabled={loading || (tab === 'check' ? (!text.trim() && !file) : (!versionA.trim() || !versionB.trim()))}
        >
          {loading ? (
            <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Analysing…</>
          ) : tab === 'check' ? (
            <><CheckSquare className="w-4 h-4" />Check Completeness</>
          ) : (
            <><GitCompare className="w-4 h-4" />Compare Documents</>
          )}
        </button>
      </div>

      {result && tab === 'check' && (
        <ResultPanel result={result}>
          <ScoreBar score={result.completeness_score} />
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Total Fields', value: result.total_fields },
              { label: 'Present', value: result.present_fields, color: 'text-emerald-600' },
              { label: 'Missing', value: result.missing_fields.length, color: 'text-red-600' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-50 rounded-xl p-3">
                <p className={`text-2xl font-bold ${color || 'text-slate-800'}`}>{value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {result.missing_fields.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-500" /> Missing Fields
              </p>
              <div className="space-y-1.5">
                {result.missing_fields.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm bg-red-50 text-red-700 rounded-lg px-3 py-2">
                    <XCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="font-medium capitalize">{f.field_name}</span>
                    {f.issue && <span className="text-red-500 text-xs ml-auto">{f.issue}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.inconsistent_fields.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" /> Inconsistencies
              </p>
              <div className="space-y-1.5">
                {result.inconsistent_fields.map((f, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm bg-amber-50 text-amber-700 rounded-lg px-3 py-2">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-medium capitalize">{f.field_name}</span>
                      {f.issue && <p className="text-xs text-amber-600 mt-0.5">{f.issue}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ResultPanel>
      )}

      {result && tab === 'compare' && (
        <ResultPanel result={result}>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Total Changes', value: result.total_changes },
              { label: 'Substantive', value: result.substantive_changes.length, color: 'text-red-600' },
              { label: 'Similarity', value: `${Math.round(result.similarity_score * 100)}%`, color: 'text-emerald-600' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-50 rounded-xl p-3">
                <p className={`text-2xl font-bold ${color || 'text-slate-800'}`}>{value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {result.substantive_changes.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Substantive Changes</p>
              <div className="space-y-2">
                {result.substantive_changes.map((c, i) => (
                  <div key={i} className="bg-red-50 border border-red-100 rounded-xl p-3 text-sm">
                    <p className="font-medium text-red-700">{c.section}</p>
                    <p className="text-red-600 text-xs mt-1">{c.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.minor_changes.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Minor Changes</p>
              <div className="space-y-2">
                {result.minor_changes.map((c, i) => (
                  <div key={i} className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm">
                    <p className="font-medium text-slate-700">{c.section}</p>
                    <p className="text-slate-500 text-xs mt-1">{c.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.diff_html && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Visual Diff</p>
              <div
                className="overflow-auto max-h-64 text-xs border border-slate-100 rounded-xl p-2 bg-white"
                dangerouslySetInnerHTML={{ __html: result.diff_html.replace(/table/g, 'table class="diff-table"') }}
              />
            </div>
          )}
        </ResultPanel>
      )}
    </div>
  );
}
