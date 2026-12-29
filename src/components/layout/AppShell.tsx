import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  CalendarDays,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileBarChart2,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  TrainFront,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import { NavSection, UserRole } from '../../types/cbr';
import { formatDateDDMMYYYY, getTodayIST } from '../../lib/date';
import { OfflineIndicator, PWAInstallButton, StatusBadge } from '../ui/Primitives';

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
  minRole: 'Staff' | 'Supervisor' | 'SSE' | 'Administrator';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, accent: 'text-blue-600 dark:text-blue-400', minRole: 'Staff' },
  { id: 'coaches', label: 'Coach Position', shortLabel: 'Coaches', icon: TrainFront, accent: 'text-blue-600 dark:text-blue-400', minRole: 'Staff' },
  { id: 'materials', label: 'Material Management', shortLabel: 'Material', icon: Package, accent: 'text-orange-600 dark:text-orange-400', minRole: 'Supervisor' },
  { id: 'works', label: 'Work Allotment', shortLabel: 'Work', icon: ClipboardList, accent: 'text-emerald-600 dark:text-emerald-400', minRole: 'Staff' },
  { id: 'programme', label: 'Coach Programme', shortLabel: 'Programme', icon: CalendarDays, accent: 'text-purple-600 dark:text-purple-400', minRole: 'Supervisor' },
  { id: 'modifications', label: 'Modifications', shortLabel: 'Mods', icon: Wrench, accent: 'text-teal-600 dark:text-teal-400', minRole: 'Supervisor' },
  { id: 'documents', label: 'Documents', shortLabel: 'Docs', icon: FileText, accent: 'text-indigo-600 dark:text-indigo-400', minRole: 'Supervisor' },
  { id: 'attendance', label: 'Staff & Attendance', shortLabel: 'Staff', icon: Users, accent: 'text-pink-600 dark:text-pink-400', minRole: 'Supervisor' },
  { id: 'leave', label: 'Leave', shortLabel: 'Leave', icon: CalendarOff, accent: 'text-pink-600 dark:text-pink-400', minRole: 'Staff' },
  { id: 'certificates', label: 'Certificates', shortLabel: 'Certs', icon: Award, accent: 'text-pink-600 dark:text-pink-400', minRole: 'Staff' },
  { id: 'safety', label: 'Safety & Quality', shortLabel: 'Safety', icon: ShieldAlert, accent: 'text-red-600 dark:text-red-400', minRole: 'Staff' },
  { id: 'reports', label: 'Reports', shortLabel: 'Reports', icon: FileBarChart2, accent: 'text-amber-600 dark:text-amber-400', minRole: 'Supervisor' },
  { id: 'settings', label: 'Settings & Masters', shortLabel: 'Settings', icon: Settings, accent: 'text-slate-600 dark:text-slate-300', minRole: 'SSE' },
];

const ROLE_RANK: Record<UserRole, number> = {
  Staff: 0,
  Supervisor: 1,
  SSE: 2,
  Administrator: 3,
};

interface AppShellProps {
  active: NavSection;
  onNavigate: (sec: NavSection) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  onGlobalOpenCoach: (coachNumber: string) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  active,
  onNavigate,
  selectedDate,
  onDateChange,
  onGlobalOpenCoach,
  children,
}) => {
  const { profile, user, effectiveRole, isRealAdmin, rolePreview, setRolePreview, theme, toggleTheme, logout, toasts, dismissToast } = useAuth();
  const { coaches, indents, documents, staff, criticalItems, refreshAll } = useShopData();
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showMobileMore, setShowMobileMore] = useState(false);

  const allowedNav = useMemo(
    () => NAV_ITEMS.filter((item) => ROLE_RANK[effectiveRole] >= ROLE_RANK[item.minRole]),
    [effectiveRole],
  );

  // Global search across coach number, PL number, indent, letter, staff
  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: { id: string; label: string; meta: string; section: NavSection; coachNo?: string }[] = [];

    coaches.forEach((c) => {
      if (c.coachNumber.toLowerCase().includes(q) || c.coachType.toLowerCase().includes(q)) {
        results.push({ id: `c_${c.id}`, label: c.coachNumber, meta: `Coach · ${c.coachType} · ${c.stage}`, section: 'coaches', coachNo: c.coachNumber });
      }
    });
    indents.forEach((i) => {
      if (i.indentNumber.toLowerCase().includes(q) || i.plNumber.toLowerCase().includes(q) || i.description.toLowerCase().includes(q)) {
        results.push({ id: `i_${i.id}`, label: i.indentNumber, meta: `Indent · PL ${i.plNumber} · ${i.status}`, section: 'materials' });
      }
    });
    documents.forEach((d) => {
      if (d.letterNumber.toLowerCase().includes(q) || d.subject.toLowerCase().includes(q)) {
        results.push({ id: `d_${d.id}`, label: d.letterNumber, meta: `Letter · ${d.category}`, section: 'documents' });
      }
    });
    staff.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.employeeId.toLowerCase().includes(q)) {
        results.push({ id: `s_${s.id}`, label: s.name, meta: `Staff · ${s.employeeId} · ${s.squad}`, section: 'attendance' });
      }
    });
    return results.slice(0, 10);
  }, [search, coaches, indents, documents, staff]);

  const activeItem = NAV_ITEMS.find((n) => n.id === active) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen border-r border-white/60 dark:border-slate-800 bg-white/75 dark:bg-slate-950/75 backdrop-blur-xl transition-all duration-200 z-30 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl glossy-surface-blue text-white">
              <TrainFront className="w-5 h-5" />
            </div>
            {!collapsed && (
              <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate">
                CBR Shop
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === active;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all whitespace-nowrap ${
                  isActive
                    ? 'glossy-surface-blue text-white shadow-md'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : item.accent}`} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="p-3 border-t border-slate-200/70 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
            <div className="font-semibold text-slate-700 dark:text-slate-300 truncate">Central Workshop, Mysuru</div>
            <div>SWR · {formatDateDDMMYYYY(getTodayIST())}</div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 px-3 sm:px-5 flex items-center justify-between gap-3 border-b border-white/60 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl glossy-surface-blue text-white">
              <TrainFront className="w-5 h-5" />
            </div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white whitespace-nowrap truncate lg:hidden">
              {activeItem.shortLabel}
            </h1>

            {/* Global Search */}
            <div className="relative hidden sm:block flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search coach, PL, indent, letter, staff..."
                className="w-full rounded-full border border-slate-300/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/90 pl-9 pr-8 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-40 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
                  {searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => {
                        setSearch('');
                        if (res.coachNo) onGlobalOpenCoach(res.coachNo);
                        else onNavigate(res.section);
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                    >
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{res.label}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{res.meta}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value || getTodayIST())}
              aria-label="Active working date"
              className="hidden md:block rounded-full border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 min-h-[36px]"
            />

            <PWAInstallButton compact />

            <button
              type="button"
              onClick={refreshAll}
              title="Refresh workshop data"
              aria-label="Refresh workshop data"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setShowNotif((v) => !v); setShowProfile(false); }}
                aria-label="Critical alerts"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Bell className="w-4 h-4" />
                {criticalItems.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {criticalItems.length > 99 ? '99+' : criticalItems.length}
                  </span>
                )}
              </button>
              {showNotif && (
                <div className="absolute right-0 top-11 z-40 w-80 max-w-[90vw] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
                  <div className="px-4 py-3 glossy-surface-red text-white flex items-center justify-between">
                    <span className="text-sm font-bold">Critical Alerts ({criticalItems.length})</span>
                    <button type="button" onClick={() => setShowNotif(false)} aria-label="Close alerts">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {criticalItems.slice(0, 8).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => { setShowNotif(false); onNavigate(c.targetModule); }}
                        className="w-full px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{c.item}</span>
                          <StatusBadge status={c.severity} />
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{c.reason}</p>
                      </button>
                    ))}
                    {criticalItems.length === 0 && (
                      <div className="px-4 py-6 text-center text-xs text-slate-500">No critical alerts right now.</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setShowProfile((v) => !v); setShowNotif(false); }}
                className="flex h-9 items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900 pl-1 pr-3 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full glossy-surface-indigo text-white font-bold text-xs">
                  {(profile?.displayName || user?.email || 'U').charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline max-w-[110px] truncate">{effectiveRole}</span>
              </button>

              {showProfile && (
                <div className="absolute right-0 top-11 z-40 w-64 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-3 space-y-2.5">
                  <div className="px-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{profile?.displayName || user?.displayName || 'Workshop User'}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</div>
                    <div className="mt-1 text-xs font-semibold text-blue-700 dark:text-blue-400">Role: {effectiveRole}</div>
                  </div>
                  {isRealAdmin && (
                    <div className="px-2 space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        UI Preview as Role (testing)
                      </label>
                      <select
                        value={rolePreview || ''}
                        onChange={(e) => setRolePreview((e.target.value || null) as UserRole | null)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-xs text-slate-800 dark:text-slate-100"
                      >
                        <option value="">Administrator (Actual)</option>
                        <option value="SSE">Preview: SSE</option>
                        <option value="Supervisor">Preview: Supervisor</option>
                        <option value="Staff">Preview: Staff</option>
                      </select>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => { setShowProfile(false); logout(); }}
                    className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-3 sm:p-5 lg:p-6 pb-24 lg:pb-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Home, Coaches, Work, Reports, More) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/92 dark:bg-slate-950/92 backdrop-blur-xl border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center px-1">
        {[
          { id: 'dashboard' as NavSection, label: 'Home', icon: Home },
          { id: 'coaches' as NavSection, label: 'Coaches', icon: TrainFront },
          { id: 'works' as NavSection, label: 'Work', icon: ClipboardList },
          { id: 'reports' as NavSection, label: 'Reports', icon: FileBarChart2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isAllowed = allowedNav.some((n) => n.id === tab.id);
          const isAct = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={!isAllowed}
              onClick={() => { setShowMobileMore(false); onNavigate(tab.id); }}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                isAct
                  ? 'text-blue-700 dark:text-blue-400'
                  : isAllowed
                  ? 'text-slate-600 dark:text-slate-400'
                  : 'text-slate-300 dark:text-slate-700'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setShowMobileMore((v) => !v)}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            showMobileMore ? 'text-blue-700 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Bottom Sheet */}
      {showMobileMore && (
        <div className="lg:hidden fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm flex items-end" onClick={() => setShowMobileMore(false)}>
          <div className="w-full rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 p-4 max-h-[75vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-4" />
            <div className="grid grid-cols-2 gap-2.5">
              {allowedNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => { setShowMobileMore(false); onNavigate(item.id); }}
                    className={`min-h-[48px] flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold border ${
                      active === item.id
                        ? 'glossy-surface-blue text-white border-transparent'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="fixed top-20 right-4 z-50 space-y-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs font-semibold text-white shadow-xl ${
              t.type === 'success'
                ? 'glossy-surface-green'
                : t.type === 'error'
                ? 'glossy-surface-red'
                : t.type === 'warning'
                ? 'glossy-surface-gold'
                : 'glossy-surface-blue'
            }`}
          >
            <span>{t.message}</span>
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss notification">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <OfflineIndicator />
    </div>
  );
};
