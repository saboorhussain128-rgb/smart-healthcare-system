import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart3, Bell, Home, LogOut, Menu, Plug, Radio, ShieldCheck, Smartphone, Sparkles, X } from "lucide-react";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";

export default function DashboardLayout({
  roleLabel,
  userName,
  userSubtitle,
  userInitials,
  navItems,
  activeTab,
  onTabChange,
  switchRoleTo,
  switchRoleLabel,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, authMode, logout } = useAuth();
  const navigate = useNavigate();

  const displayName = user?.fullName || userName;
  const displayInitials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("") || userInitials;

  const handleSignOut = () => {
    logout();
    navigate("/login");
  };

  const handleSelect = (id) => {
    onTabChange(id);
    setSidebarOpen(false);
  };

  const renderNav = () => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
              active
                ? "bg-brand-50 text-brand-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 ${active ? "text-brand-600" : "text-slate-400"}`}
            />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  const renderFooterLinks = () => (
    <div className="space-y-1 border-t border-slate-200 p-3">
      <Link
        to="/analytics"
        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
      >
        <BarChart3 className="h-4 w-4 text-teal-600" />
        Executive Analytics
      </Link>
      <Link
        to="/mobile"
        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
      >
        <Smartphone className="h-4 w-4 text-brand-600" />
        Mobile App (PWA)
      </Link>
      <Link
        to="/live"
        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-teal-700 hover:bg-teal-50"
      >
        <Radio className="h-4 w-4 text-teal-600" />
        Live Queue & Chat
      </Link>
      <Link
        to="/ai"
        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
      >
        <Sparkles className="h-4 w-4 text-indigo-600" />
        AI Healthcare Tools
      </Link>
      <Link
        to="/integrations"
        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
      >
        <Plug className="h-4 w-4 text-brand-600" />
        Healthcare Integrations
      </Link>
      <Link
        to="/security"
        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
      >
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        Security Center (2FA)
      </Link>
      <Link
        to={switchRoleTo}
        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-brand-700 hover:bg-brand-50"
      >
        Switch to {switchRoleLabel}
      </Link>
      <Link
        to="/"
        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
      >
        <Home className="h-4 w-4 text-slate-400" />
        Back to Homepage
      </Link>
      <button
        type="button"
        onClick={handleSignOut}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700"
      >
        <LogOut className="h-4 w-4 text-slate-400" />
        Sign out
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <Logo />
        </div>
        <div className="border-b border-slate-100 px-5 py-3">
          <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-teal-700">
            {roleLabel}
          </span>
        </div>
        {renderNav()}
        {renderFooterLinks()}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <Logo />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-slate-100 px-4 py-2.5">
              <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-teal-700">
                {roleLabel}
              </span>
            </div>
            {renderNav()}
            {renderFooterLinks()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {roleLabel}
              </p>
              <p className="hidden text-xs text-slate-500 sm:block">
                {authMode === "api"
                  ? "Signed in securely via JWT session"
                  : authMode === "local"
                    ? "Local browser mode — saved on this device"
                    : "Offline demo preview mode"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/hub"
              aria-label="Notifications and Health Hub"
              className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
            </Link>
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-teal-600 text-xs font-bold text-white">
                {displayInitials}
              </div>
              <div className="hidden leading-tight sm:block">
                <p className="text-xs font-semibold text-slate-900">{displayName}</p>
                <p className="text-[11px] text-slate-500">{userSubtitle}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
