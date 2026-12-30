import { Activity } from "lucide-react";
import { Link } from "react-router-dom";
import { APP_INFO } from "../config/constants";

export default function Logo({ compact = false, to = "/" }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-600 text-white shadow-sm transition-transform group-hover:scale-105">
        <Activity className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="block text-sm font-bold tracking-tight text-slate-900">
            {APP_INFO.shortName}
          </span>
          <span className="block text-[11px] font-medium text-slate-500">
            Healthcare System
          </span>
        </div>
      )}
    </Link>
  );
}
