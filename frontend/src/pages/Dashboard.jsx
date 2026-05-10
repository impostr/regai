import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { healthCheck } from '../api/client';
import {
  Shield, FileText, CheckSquare, AlertTriangle, ClipboardList,
  Activity, TrendingUp, AlertCircle, CheckCircle, Clock, ChevronRight
} from 'lucide-react';
import ConfidenceBadge from '../components/ConfidenceBadge';

const MODULES = [
  {
    to: '/anonymise',
    icon: Shield,
    label: 'PII Anonymisation',
    desc: 'De-identify patient data with two-step pseudonymisation pipeline',
    color: 'from-violet-500 to-purple-600',
    bg: 'bg-violet-50',
    iconColor: 'text-violet-600',
    tag: 'Module 1',
  },
  {
    to: '/summarise',
    icon: FileText,
    label: 'Document Summarisation',
    desc: 'Generate structured summaries for SAE reports, checklists, and transcripts',
    color: 'from-sky-500 to-blue-600',
    bg: 'bg-sky-50',
    iconColor: 'text-sky-600',
    tag: 'Module 2',
  },
  {
    to: '/completeness',
    icon: CheckSquare,
    label: 'Completeness Check',
    desc: 'Verify required fields and detect inconsistencies in regulatory documents',
    color: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
    tag: 'Module 3',
  },
  {
    to: '/classify',
    icon: AlertTriangle,
    label: 'SAE Classification',
    desc: 'Classify adverse event severity and detect duplicate submissions',
    color: 'from-orange-500 to-red-500',
    bg: 'bg-orange-50',
    iconColor: 'text-orange-600',
    tag: 'Module 4',
  },
  {
    to: '/inspect',
    icon: ClipboardList,
    label: 'Inspection Reports',
    desc: 'Convert raw inspection notes into formal CDSCO-compliant reports',
    color: 'from-pink-500 to-rose-600',
    bg: 'bg-pink-50',
    iconColor: 'text-pink-600',
    tag: 'Module 5',
  },
];

// Demo priority queue data
const SAMPLE_QUEUE = [
  { id: 'SAE-2024-001', severity: 'death',           priority: 1, dup: false, confidence: 'high',   status: 'Pending Review' },
  { id: 'SAE-2024-007', severity: 'disability',      priority: 2, dup: false, confidence: 'high',   status: 'Under Review' },
  { id: 'SAE-2024-012', severity: 'hospitalisation', priority: 3, dup: true,  confidence: 'medium', status: 'Duplicate Check' },
  { id: 'SAE-2024-015', severity: 'hospitalisation', priority: 3, dup: false, confidence: 'high',   status: 'Pending Review' },
  { id: 'SAE-2024-019', severity: 'other',           priority: 4, dup: false, confidence: 'medium', status: 'Queued' },
  { id: 'SAE-2024-023', severity: 'other',           priority: 4, dup: true,  confidence: 'low',    status: 'Queued' },
];

const SEVERITY_CONFIG = {
  death:           { label: 'Death',           row: 'bg-red-50 border-l-4 border-red-400',    badge: 'bg-red-100 text-red-700' },
  disability:      { label: 'Disability',      row: 'bg-orange-50 border-l-4 border-orange-400', badge: 'bg-orange-100 text-orange-700' },
  hospitalisation: { label: 'Hospitalisation', row: 'bg-yellow-50 border-l-4 border-yellow-400', badge: 'bg-yellow-100 text-yellow-700' },
  other:           { label: 'Other',           row: 'bg-slate-50 border-l-4 border-slate-300',   badge: 'bg-slate-100 text-slate-700' },
};

const STATS = [
  { label: 'Total Cases',       value: '247', icon: Activity,      color: 'text-brand-600',   bg: 'bg-brand-50' },
  { label: 'Critical (Death)',  value: '12',  icon: AlertCircle,   color: 'text-red-600',     bg: 'bg-red-50' },
  { label: 'Resolved Today',   value: '34',  icon: CheckCircle,   color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { label: 'Avg. Process Time', value: '1.2s',icon: Clock,         color: 'text-amber-600',   bg: 'bg-amber-50' },
];

export default function Dashboard() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    healthCheck()
      .then((r) => setHealth(r.data))
      .catch(() => setHealth({ status: 'offline' }));
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Regulatory Dashboard</h1>
          <p className="text-slate-500 mt-1 text-sm">AI-powered workflow automation for CDSCO reviewers</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${
          health?.status === 'ok'
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : 'bg-red-50 text-red-600 border-red-200'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${health?.status === 'ok' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
          {health?.status === 'ok' ? `API Online · ${health.model}` : health ? 'API Offline' : 'Connecting…'}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {STATS.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="card p-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${bg}`}>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Module Grid */}
      <div>
        <h2 className="text-base font-semibold text-slate-700 mb-3">AI Modules</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODULES.map(({ to, icon: Icon, label, desc, bg, iconColor, tag }) => (
            <Link
              key={to}
              to={to}
              className="card hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col gap-3"
            >
              <div className="flex items-start justify-between">
                <div className={`p-2.5 rounded-xl ${bg}`}>
                  <Icon className={`w-5 h-5 ${iconColor}`} />
                </div>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">{tag}</span>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 group-hover:text-brand-700 transition-colors">{label}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{desc}</p>
              </div>
              <div className="flex items-center gap-1 text-xs text-brand-600 font-medium mt-auto">
                Open module <ChevronRight className="w-3 h-3" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Priority Queue */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-700">SAE Priority Queue</h2>
          <Link to="/classify" className="text-xs text-brand-600 font-medium hover:underline">
            Classify new case →
          </Link>
        </div>
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Case ID</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Severity</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Priority</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Duplicate</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Confidence</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {SAMPLE_QUEUE.map((row) => {
                  const { label, row: rowCls, badge } = SEVERITY_CONFIG[row.severity];
                  return (
                    <tr key={row.id} className={`${rowCls} hover:bg-opacity-80 transition-colors`}>
                      <td className="px-4 py-3 font-mono font-medium text-slate-700 text-xs">{row.id}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${badge}`}>{label}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1">
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                            row.priority === 1 ? 'bg-red-500' :
                            row.priority === 2 ? 'bg-orange-500' :
                            row.priority === 3 ? 'bg-yellow-500' : 'bg-slate-400'
                          }`}>
                            {row.priority}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {row.dup ? (
                          <span className="text-xs text-amber-600 font-medium flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" /> Possible Dup
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <ConfidenceBadge level={row.confidence} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{row.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
