export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card p-8 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="h-12 w-12 rounded-2xl bg-agri-50 text-agri-700 flex items-center justify-center mb-3">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
