export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'green' }) {
  const badgeStyle = {
    green: 'bg-emerald-50 text-agri-700',
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    slate: 'bg-slate-100 text-slate-700',
  }[tone];

  return (
    <div className="card p-5 flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
        {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${badgeStyle}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}
