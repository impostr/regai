export default function ConfidenceBadge({ level }) {
  const config = {
    high:   { label: 'High Confidence',   cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    medium: { label: 'Medium Confidence', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    low:    { label: 'Low Confidence',    cls: 'bg-red-50 text-red-700 border-red-200' },
  };
  const { label, cls } = config[level] ?? config.medium;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${
        level === 'high' ? 'bg-emerald-500' : level === 'medium' ? 'bg-amber-500' : 'bg-red-500'
      }`} />
      {label}
    </span>
  );
}
