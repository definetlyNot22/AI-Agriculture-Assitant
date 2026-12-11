import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export default function AlertBanner({ type = 'info', title, children }) {
  const palette = {
    error: 'bg-red-50 border-red-200 text-red-900',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    info: 'bg-sky-50 border-sky-200 text-sky-900',
  }[type];

  const Icon = {
    error: AlertCircle,
    warning: AlertTriangle,
    success: CheckCircle2,
    info: Info,
  }[type];

  return (
    <div className={`rounded-xl border p-4 ${palette}`} role="alert">
      <div className="flex items-start gap-3">
        <Icon className="h-5 w-5 shrink-0 mt-0.5" />
        <div className="text-sm leading-relaxed flex-1">
          {title && <p className="font-semibold mb-1">{title}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
