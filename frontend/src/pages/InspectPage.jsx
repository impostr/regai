import { useState } from 'react';
import { ClipboardList, AlertOctagon, Lightbulb, Copy, Check } from 'lucide-react';
import FileUpload from '../components/FileUpload';
import ResultPanel from '../components/ResultPanel';
import { inspectReport, inspectFile } from '../api/client';

export default function InspectPage() {
  const [observations, setObservations] = useState('');
  const [siteName, setSiteName] = useState('');
  const [inspectionDate, setInspectionDate] = useState('');
  const [inspectorName, setInspectorName] = useState('');
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const submit = async () => {
    if (!observations.trim() && !file) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      let res;
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        if (siteName) fd.append('site_name', siteName);
        if (inspectionDate) fd.append('inspection_date', inspectionDate);
        if (inspectorName) fd.append('inspector_name', inspectorName);
        res = await inspectFile(fd);
      } else {
        res = await inspectReport({
          raw_observations: observations,
          site_name: siteName || null,
          inspection_date: inspectionDate || null,
          inspector_name: inspectorName || null,
        });
      }
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || 'An error occurred. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    if (result?.formal_report) {
      navigator.clipboard.writeText(result.formal_report);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-pink-50">
          <ClipboardList className="w-5 h-5 text-pink-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Inspection Report Generator</h1>
          <p className="text-sm text-slate-500">Convert raw observations into formal CDSCO GMP inspection reports</p>
        </div>
      </div>

      <div className="card space-y-5">
        {/* Metadata */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">Site name</label>
            <input
              className="input-field"
              placeholder="e.g. Sunrise Pharma Ltd."
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Inspection date</label>
            <input
              type="date"
              className="input-field"
              value={inspectionDate}
              onChange={(e) => setInspectionDate(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Inspector name</label>
            <input
              className="input-field"
              placeholder="e.g. Mr. Ajay Patil"
              value={inspectorName}
              onChange={(e) => setInspectorName(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label">Upload handwritten notes / OCR image (optional)</label>
          <FileUpload onFile={setFile} accept=".pdf,.png,.jpg,.jpeg,.tiff,.txt" />
        </div>

        <div>
          <label className="label">Or paste raw inspection observations</label>
          <textarea
            className="input-field resize-none h-40"
            placeholder="Paste raw, handwritten, or OCR-extracted inspection notes here…&#10;e.g. - Temperature logs not maintained&#10;- Batch records incomplete..."
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
          />
        </div>

        {error && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{error}</div>
        )}

        <button
          className="btn-primary w-full justify-center"
          style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}
          onClick={submit}
          disabled={loading || (!observations.trim() && !file)}
        >
          {loading ? (
            <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Generating Report…</>
          ) : (
            <><ClipboardList className="w-4 h-4" />Generate Inspection Report</>
          )}
        </button>
      </div>

      {result && (
        <ResultPanel result={result}>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Observations', value: result.observations_count },
              { label: 'Critical Findings', value: result.critical_findings.length, color: 'text-red-600' },
              { label: 'Recommendations', value: result.recommendations.length, color: 'text-emerald-600' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-50 rounded-xl p-3">
                <p className={`text-2xl font-bold ${color || 'text-slate-800'}`}>{value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {result.critical_findings.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-red-500" /> Critical Findings
              </p>
              <ul className="space-y-1.5">
                {result.critical_findings.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm bg-red-50 text-red-700 rounded-lg px-3 py-2 border border-red-100">
                    <AlertOctagon className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.recommendations.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500" /> Recommendations
              </p>
              <ul className="space-y-1.5">
                {result.recommendations.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm bg-amber-50 text-amber-700 rounded-lg px-3 py-2 border border-amber-100">
                    <span className="flex-shrink-0 w-4 h-4 rounded-full bg-amber-200 text-amber-800 text-[10px] font-bold flex items-center justify-center mt-0.5">
                      {i + 1}
                    </span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-700">Formal Report</p>
              <button
                onClick={copy}
                className="flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy report'}
              </button>
            </div>
            <pre className="bg-white border border-slate-100 rounded-xl p-4 text-xs text-slate-700 overflow-auto max-h-80 whitespace-pre-wrap font-mono leading-relaxed shadow-inner">
              {result.formal_report}
            </pre>
          </div>
        </ResultPanel>
      )}
    </div>
  );
}
