import { useState } from 'react';
import { FileText, ChevronRight } from 'lucide-react';
import FileUpload from '../components/FileUpload';
import ResultPanel from '../components/ResultPanel';
import { summariseText, summariseFile } from '../api/client';

const SOURCE_TYPES = [
  { v: 'checklist',          label: 'Application Checklist' },
  { v: 'sae_narration',      label: 'SAE Narration' },
  { v: 'meeting_transcript', label: 'Meeting Transcript' },
];

export default function SummarisePage() {
  const [text, setText] = useState('');
  const [sourceType, setSourceType] = useState('sae_narration');
  const [maxWords, setMaxWords] = useState(200);
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
        fd.append('source_type', sourceType);
        fd.append('max_words', maxWords);
        res = await summariseFile(fd);
      } else {
        res = await summariseText({ text, source_type: sourceType, max_words: maxWords });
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
        <div className="p-2.5 rounded-xl bg-sky-50">
          <FileText className="w-5 h-5 text-sky-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Document Summarisation</h1>
          <p className="text-sm text-slate-500">Extract structured summaries from regulatory documents</p>
        </div>
      </div>

      <div className="card space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Document type</label>
            <select
              className="input-field"
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
            >
              {SOURCE_TYPES.map(({ v, label }) => (
                <option key={v} value={v}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Max summary words</label>
            <input
              type="number"
              className="input-field"
              value={maxWords}
              min={50}
              max={500}
              onChange={(e) => setMaxWords(Number(e.target.value))}
            />
          </div>
        </div>

        <div>
          <label className="label">Upload document (optional)</label>
          <FileUpload onFile={setFile} />
        </div>

        <div>
          <label className="label">Or paste text</label>
          <textarea
            className="input-field resize-none h-36"
            placeholder="Paste document text here…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        {error && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{error}</div>
        )}

        <button
          className="btn-primary w-full justify-center"
          style={{ background: 'linear-gradient(135deg, #0ea5e9, #2563eb)' }}
          onClick={submit}
          disabled={loading || (!text.trim() && !file)}
        >
          {loading ? (
            <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Summarising…</>
          ) : (
            <><FileText className="w-4 h-4" />Summarise</>
          )}
        </button>
      </div>

      {result && (
        <ResultPanel result={result}>
          <div>
            <p className="text-sm font-medium text-slate-700 mb-2">Summary</p>
            <div className="bg-sky-50 border border-sky-100 rounded-xl p-4 text-sm text-slate-700 leading-relaxed">
              {result.summary}
            </div>
            <p className="text-xs text-slate-400 mt-1">{result.word_count} words</p>
          </div>

          {result.key_points.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Key Points</p>
              <ul className="space-y-2">
                {result.key_points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <ChevronRight className="w-4 h-4 text-sky-500 flex-shrink-0 mt-0.5" />
                    {pt}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.action_items.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Action Items</p>
              <ul className="space-y-2">
                {result.action_items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold flex items-center justify-center mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-slate-700">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </ResultPanel>
      )}
    </div>
  );
}
