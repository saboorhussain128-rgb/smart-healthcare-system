const STATUS_STYLES = {
  Confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Completed: "bg-slate-100 text-slate-700 ring-slate-500/20",
  Upcoming: "bg-brand-50 text-brand-700 ring-brand-600/20",
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Ready: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Waiting: "bg-amber-50 text-amber-700 ring-amber-600/20",
  "In Consult": "bg-brand-50 text-brand-700 ring-brand-600/20",
  "Follow-up": "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  Cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Available: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Busy: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Offline: "bg-slate-100 text-slate-600 ring-slate-500/20",
  Managed: "bg-brand-50 text-brand-700 ring-brand-600/20",
  Resolved: "bg-slate-100 text-slate-700 ring-slate-500/20",
  "On Leave": "bg-amber-50 text-amber-700 ring-amber-600/20",
  Inactive: "bg-slate-100 text-slate-600 ring-slate-500/20",
  Maintenance: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Refunded: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Dispatched: "bg-rose-50 text-rose-700 ring-rose-600/20",
  "In Progress": "bg-brand-50 text-brand-700 ring-brand-600/20",
  Approved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

export default function StatusPill({ status }) {
  const style =
    STATUS_STYLES[status] || "bg-slate-100 text-slate-700 ring-slate-500/20";

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {status}
    </span>
  );
}
