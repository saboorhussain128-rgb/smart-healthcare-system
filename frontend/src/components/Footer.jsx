import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import Logo from "./Logo";
import { APP_INFO } from "../config/constants";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="space-y-3 md:col-span-2">
          <Logo />
          <p className="max-w-md text-sm leading-relaxed text-slate-500">
            A modern platform uniting patients, doctors, and hospital teams for
            seamless appointments, live queue tokens, and secure digital health
            records.
          </p>
          <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
            {APP_INFO.currentPhase}
          </span>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900">Quick Links</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-500">
            <li>
              <Link to="/" className="hover:text-brand-600">
                Homepage
              </Link>
            </li>
            <li>
              <Link to="/patient" className="hover:text-brand-600">
                Patient Dashboard
              </Link>
            </li>
            <li>
              <Link to="/doctor" className="hover:text-brand-600">
                Doctor Dashboard
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-brand-600">
                Sign in
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-brand-600">
                Create account
              </Link>
            </li>
            <li>
              <Link to="/feedback" className="hover:text-brand-600">
                Feedback & Launch Kit
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900">Contact</h3>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-500">
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-slate-400" />
              +1 (800) 555-0199
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-slate-400" />
              support@smartcare.example.com
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-slate-400" />
              24/7 Digital Healthcare Hub
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} {APP_INFO.name}. All rights reserved.</p>
          <p>Phase 2 preview UI — backend auth & database sync start in Phase 3.</p>
        </div>
      </div>
    </footer>
  );
}
