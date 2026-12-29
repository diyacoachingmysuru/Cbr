import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  Database,
  FileText,
  Loader2,
  Package,
  ShieldAlert,
  TrainFront,
  Users,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import { COACH_STAGES, NavSection } from '../../types/cbr';
import { addDaysISO, daysBetween, formatDateDDMMYYYY, getCoachAgeingDays } from '../../lib/date';
import { CountUpNumber, GlossyCard, LoadingSkeleton, PillButton, StatusBadge } from '../ui/Primitives';

interface DashboardViewProps {
  selectedDate: string;
  onNavigate: (sec: NavSection) => void;
  onOpenCoach: (coachNumber: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ selectedDate, onNavigate, onOpenCoach }) => {
  const { isRealAdmin, effectiveRole } = useAuth();
  const {
    loading,
    seeded,
    seeding,
    seedWorkshopData,
    coaches,
    works,
    indents,
    programmes,
    modifications,
    documents,
    staff,
    supervisors,
    attendanceDays,
    leaves,
    certificates,
    safety,
    settings,
    criticalItems,
  } = useShopData();

  const [supFilter, setSupFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');

  const filteredCoaches = useMemo(
    () =>
      coaches.filter((c) => {
        if (supFilter && c.supervisorId !== supFilter) return false;
        if (typeFilter && c.coachType !== typeFilter) return false;
        if (stageFilter && c.stage !== stageFilter) return false;
        return true;
      }),
    [coaches, supFilter, typeFilter, stageFilter],
  );

  const openCoaches = useMemo(() => filteredCoaches.filter((c) => c.isOpen), [filteredCoaches]);

  const filteredWorks = useMemo(
    () =>
      works.filter((w) => {
        if (supFilter && w.supervisorId !== supFilter) return false;
        if (typeFilter && w.coachType !== typeFilter) return false;
        return true;
      }),
    [works, supFilter, typeFilter],
  );

  // Today's attendance
  const todayAtt = useMemo(
    () => attendanceDays.find((d) => d.date === selectedDate) || attendanceDays[attendanceDays.length - 1],
    [attendanceDays, selectedDate],
  );

  const attendanceCounts = useMemo(() => {
    const counts = { P: 0, A: 0, CL: 0, OL: 0, S: 0, OD: 0, T: 0, R: 0, late: 0 };
    if (!todayAtt) return counts;
    Object.values(todayAtt.records || {}).forEach((code) => {
      if (code in counts) counts[code as keyof typeof counts]++;
    });
    counts.late = (todayAtt.lateStaffIds || []).length;
    return counts;
  }, [todayAtt]);

  // Row 1 KPIs (11 cards matching A6 exactly)
  const kpis = useMemo(() => {
    const inShop = openCoaches.length;
    const incomingToday = filteredCoaches.filter((c) => c.incomingDate === selectedDate).length;
    const liftedToday = filteredCoaches.filter((c) => c.liftingDate === selectedDate).length;
    const loweredToday = filteredCoaches.filter((c) => c.loweringDate === selectedDate).length;
    const mlrCount = openCoaches.filter((c) => c.programme === 'MLR' || c.category === 'MLR').length;
    const ineffectiveCount = openCoaches.filter((c) => c.category === 'Ineffective').length;
    const conversionCount = openCoaches.filter((c) => c.programme === 'Conversion' || c.category === 'Conversion').length;
    const pendingWorks = filteredWorks.filter((w) => w.status !== 'Completed').length;
    const pendingIndents = indents.filter((i) => i.balance > 0).length;
    const certExpiring = certificates.filter((c) => daysBetween(selectedDate, c.expiryDate) <= settings.alertLimits.certExpiryWarningDays).length;

    return [
      { label: 'Coaches in Shop', value: inShop, surface: 'glossy-surface-blue', target: 'coaches' as NavSection },
      { label: 'Incoming Today', value: incomingToday, surface: 'glossy-surface-blue', target: 'coaches' as NavSection },
      { label: 'Lifted Today', value: liftedToday, surface: 'glossy-surface-purple', target: 'programme' as NavSection },
      { label: 'Lowered Today', value: loweredToday, surface: 'glossy-surface-purple', target: 'programme' as NavSection },
      { label: 'MLR', value: mlrCount, surface: 'glossy-surface-teal', target: 'coaches' as NavSection },
      { label: 'Ineffective', value: ineffectiveCount, surface: 'glossy-surface-red', target: 'coaches' as NavSection },
      { label: 'Conversion', value: conversionCount, surface: 'glossy-surface-indigo', target: 'coaches' as NavSection },
      { label: 'Pending Works', value: pendingWorks, surface: 'glossy-surface-green', target: 'works' as NavSection },
      { label: 'Pending Indents', value: pendingIndents, surface: 'glossy-surface-orange', target: 'materials' as NavSection },
      { label: 'Staff Present', value: attendanceCounts.P, surface: 'glossy-surface-pink', target: 'attendance' as NavSection },
      { label: 'Certs Expiring', value: certExpiring, surface: 'glossy-surface-gold', target: 'certificates' as NavSection },
    ];
  }, [openCoaches, filteredCoaches, filteredWorks, indents, certificates, attendanceCounts.P, selectedDate, settings.alertLimits.certExpiryWarningDays]);

  // Stage Pipeline
  const stageCounts = useMemo(
    () =>
      COACH_STAGES.map((stage) => ({
        stage,
        count: coaches.filter((c) => c.isOpen && (!supFilter || c.supervisorId === supFilter) && (!typeFilter || c.coachType === typeFilter) && c.stage === stage).length,
      })),
    [coaches, supFilter, typeFilter],
  );

  // Row 4: Today's programme + Planned vs Actual + Incoming vs Outgoing trend
  const todayProgramme = useMemo(() => {
    const items = programmes.filter((p) => p.date === selectedDate);
    const completed = items.filter((p) => p.status === 'Completed').length;
    return { planned: items.length, completed, balance: Math.max(0, items.length - completed) };
  }, [programmes, selectedDate]);

  const plannedVsActualData = useMemo(() => {
    const actions: ('Lifting' | 'Lowering' | 'Dispatch')[] = ['Lifting', 'Lowering', 'Dispatch'];
    return actions.map((act) => {
      const planned = programmes.filter((p) => p.plannedAction === act).length;
      const actual = programmes.filter((p) => p.plannedAction === act && p.status === 'Completed').length;
      return { name: act, Planned: planned, Actual: actual };
    });
  }, [programmes]);

  const movementTrend = useMemo(() => {
    const pts: { day: string; Incoming: number; Outgoing: number }[] = [];
    for (let i = 9; i >= 0; i--) {
      const dt = addDaysISO(selectedDate, -i);
      pts.push({
        day: dt.slice(8) + '/' + dt.slice(5, 7),
        Incoming: coaches.filter((c) => c.incomingDate === dt).length,
        Outgoing: coaches.filter((c) => c.dispatchDate === dt).length,
      });
    }
    return pts;
  }, [coaches, selectedDate]);

  // Row 5: Attendance Donut & by supervisor table
  const attDonut = useMemo(
    () => [
      { name: 'Present', value: attendanceCounts.P, color: '#10b981' },
      { name: 'Absent', value: attendanceCounts.A, color: '#ef4444' },
      { name: 'Leave', value: attendanceCounts.CL + attendanceCounts.OL + attendanceCounts.S, color: '#f59e0b' },
      { name: 'On Duty / Trg', value: attendanceCounts.OD + attendanceCounts.T, color: '#3b82f6' },
      { name: 'Rest', value: attendanceCounts.R, color: '#94a3b8' },
    ].filter((x) => x.value > 0),
    [attendanceCounts],
  );

  const supAttendanceRows = useMemo(() => {
    return supervisors.map((sup) => {
      const team = staff.filter((s) => s.supervisorId === sup.id && s.active);
      let present = 0, absent = 0, leave = 0, duty = 0, late = 0;
      team.forEach((m) => {
        const code = todayAtt?.records?.[m.id];
        if (code === 'P') present++;
        else if (code === 'A') absent++;
        else if (code === 'CL' || code === 'OL' || code === 'S') leave++;
        else if (code === 'OD' || code === 'T') duty++;
        if (todayAtt?.lateStaffIds?.includes(m.id)) late++;
      });
      return { id: sup.id, name: sup.name, strength: team.length, present, absent, leave, duty, late };
    });
  }, [supervisors, staff, todayAtt]);

  const supLeavesUpcoming = useMemo(() => {
    const plus7 = addDaysISO(selectedDate, 7);
    return leaves.filter(
      (l) => l.applicantRole === 'Supervisor' && l.status === 'Approved' && l.toDate >= selectedDate && l.fromDate <= plus7,
    );
  }, [leaves, selectedDate]);

  // Row 6: Cert buckets, material position, mod compliance, recent letters, holidays & safety meetings
  const certBuckets = useMemo(() => {
    let exp = 0, d30 = 0, d60 = 0, d90 = 0;
    certificates.forEach((c) => {
      const rem = daysBetween(selectedDate, c.expiryDate);
      if (rem < 0) exp++;
      else if (rem <= 30) d30++;
      else if (rem <= 60) d60++;
      else if (rem <= 90) d90++;
    });
    return { exp, d30, d60, d90 };
  }, [certificates, selectedDate]);

  const modCompliance = useMemo(() => {
    let total = 0, done = 0;
    modifications.forEach((m) => {
      m.coachStatuses.forEach((cs) => {
        total++;
        if (cs.status === 'Completed') done++;
      });
    });
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
  }, [modifications]);

  const upcomingHolidays = useMemo(
    () => settings.holidays.filter((h) => h.date >= selectedDate).slice(0, 4),
    [settings.holidays, selectedDate],
  );

  const upcomingSafetyMeetings = useMemo(
    () => safety.filter((s) => s.recordType === 'Safety Meeting' && s.date >= selectedDate).slice(0, 3),
    [safety, selectedDate],
  );

  if (loading) return <LoadingSkeleton rows={6} />;

  return (
    <div className="space-y-5">
      {/* Header & Top Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Workshop Dashboard
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Central Workshop, Mysuru · {formatDateDDMMYYYY(selectedDate)} (IST) · {effectiveRole} View
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={supFilter}
            onChange={(e) => setSupFilter(e.target.value)}
            className="rounded-full border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 min-h-[38px]"
            aria-label="Filter by Supervisor"
          >
            <option value="">All Supervisors</option>
            {supervisors.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-full border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 min-h-[38px]"
            aria-label="Filter by Coach Type"
          >
            <option value="">All Coach Types</option>
            {settings.coachTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          {isRealAdmin && !seeded && (
            <PillButton variant="gold" size="sm" onClick={seedWorkshopData} disabled={seeding}>
              {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
              {seeding ? 'Loading Sample Data...' : 'Load Sample Workshop Data'}
            </PillButton>
          )}
        </div>
      </div>

      {/* Onboarding Banner if Empty */}
      {coaches.length === 0 && !seeded && isRealAdmin && (
        <GlossyCard className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-blue-200 dark:border-blue-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Welcome to CBR Shop Management</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              Load the fictitious starter dataset (40 coaches, 8 supervisors, 60 staff, 100 works, material indents, modifications, certificates & safety records) to explore all modules and the Meeting Report Generator.
            </p>
          </div>
          <PillButton variant="blue" onClick={seedWorkshopData} disabled={seeding}>
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            Load Sample Data
          </PillButton>
        </GlossyCard>
      )}

      {/* Row 1: KPI Cards (11 cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => onNavigate(k.target)}
            className={`glossy-card glossy-card-interactive ${k.surface} text-white text-left p-4 border-white/25`}
          >
            <div className="relative z-[1]">
              <div className="text-xs font-semibold text-white/90 truncate">{k.label}</div>
              <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
                <CountUpNumber value={k.value} />
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Row 2: Critical Items Panel */}
      <GlossyCard className="overflow-hidden">
        <div className="glossy-surface-red px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="text-base font-bold">Critical Items & Alerts ({criticalItems.length})</h3>
          </div>
          <span className="text-xs text-red-100">Sorted by severity then days overdue · Rules editable in Settings</span>
        </div>
        <div className="overflow-x-auto max-h-72">
          {criticalItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              All monitored workshop parameters are within configured limits.
            </div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-4 py-2.5">Item</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Coach / Staff</th>
                  <th className="px-3 py-2.5">Reason</th>
                  <th className="px-3 py-2.5 text-right">Days Overdue</th>
                  <th className="px-3 py-2.5">Responsible</th>
                  <th className="px-3 py-2.5">Severity</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {criticalItems.slice(0, 15).map((item) => (
                  <tr key={item.id} className="hover:bg-red-50/40 dark:hover:bg-slate-800/70">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">{item.item}</td>
                    <td className="px-3 py-2.5 text-xs">{item.type}</td>
                    <td className="px-3 py-2.5 text-xs font-semibold">{item.subject}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">{item.reason}</td>
                    <td className="px-3 py-2.5 text-xs text-right font-mono font-bold text-red-700 dark:text-red-400 tabular-nums">{item.daysOverdue}</td>
                    <td className="px-3 py-2.5 text-xs">{item.supervisor}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={item.severity} /></td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate(item.targetModule)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                      >
                        Open <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </GlossyCard>

      {/* Row 3: Coach Position Table + Stage Pipeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <GlossyCard className="xl:col-span-8 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrainFront className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Coach Position ({openCoaches.length})
              </h3>
              {stageFilter && (
                <button
                  type="button"
                  onClick={() => setStageFilter('')}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Clear stage: {stageFilter}
                </button>
              )}
            </div>
            <button type="button" onClick={() => onNavigate('coaches')} className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline">
              View All
            </button>
          </div>
          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-3 py-2.5">Coach No</th>
                  <th className="px-2.5 py-2.5">Type</th>
                  <th className="px-2.5 py-2.5">AC/Non</th>
                  <th className="px-2.5 py-2.5">Prog</th>
                  <th className="px-2.5 py-2.5">Incoming</th>
                  <th className="px-2.5 py-2.5">Stage</th>
                  <th className="px-2.5 py-2.5 text-right">%</th>
                  <th className="px-2.5 py-2.5 text-right">Age (d)</th>
                  <th className="px-3 py-2.5">Supervisor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {openCoaches.slice(0, 12).map((c) => {
                  const age = getCoachAgeingDays(c.incomingDate, c.dispatchDate, selectedDate);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => onOpenCoach(c.coachNumber)}
                      className="hover:bg-blue-50/70 dark:hover:bg-slate-800/70 cursor-pointer"
                    >
                      <td className="px-3 py-2 font-mono font-bold text-blue-700 dark:text-blue-400 whitespace-nowrap">{c.coachNumber}</td>
                      <td className="px-2.5 py-2">{c.coachType}</td>
                      <td className="px-2.5 py-2">{c.acType}</td>
                      <td className="px-2.5 py-2">{c.programme}</td>
                      <td className="px-2.5 py-2 font-mono tabular-nums">{formatDateDDMMYYYY(c.incomingDate)}</td>
                      <td className="px-2.5 py-2"><StatusBadge status={c.stage} /></td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums">{c.percentComplete}%</td>
                      <td className={`px-2.5 py-2 text-right font-mono font-bold tabular-nums ${age > settings.alertLimits.coachAgeingDays ? 'text-red-600 dark:text-red-400' : ''}`}>
                        {age}
                      </td>
                      <td className="px-3 py-2 truncate max-w-[130px]">{c.supervisorName || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlossyCard>

        <GlossyCard className="xl:col-span-4 p-5">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">Stage Pipeline</h3>
          <div className="space-y-2.5">
            {stageCounts.map((sc) => {
              const pct = openCoaches.length ? Math.round((sc.count / Math.max(1, coaches.filter((c) => c.isOpen).length)) * 100) : 0;
              return (
                <button
                  key={sc.stage}
                  type="button"
                  onClick={() => setStageFilter((prev) => (prev === sc.stage ? '' : sc.stage))}
                  className={`w-full text-left p-2.5 rounded-xl border transition ${
                    stageFilter === sc.stage
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-800 dark:text-slate-200">{sc.stage}</span>
                    <span className="font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">{sc.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </GlossyCard>
      </div>

      {/* Row 4: Today's Programme + Monthly Planned vs Actual + Incoming vs Outgoing Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlossyCard className="lg:col-span-3 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Today's Programme</h3>
            </div>
            <div className="space-y-3 mt-4">
              <div className="flex items-center justify-between py-2 border-b border-slate-200/70 dark:border-slate-700/70">
                <span className="text-sm text-slate-600 dark:text-slate-300">Planned</span>
                <span className="text-2xl font-extrabold font-mono text-purple-700 dark:text-purple-400 tabular-nums">{todayProgramme.planned}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-200/70 dark:border-slate-700/70">
                <span className="text-sm text-slate-600 dark:text-slate-300">Completed</span>
                <span className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">{todayProgramme.completed}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-slate-600 dark:text-slate-300">Balance</span>
                <span className="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400 tabular-nums">{todayProgramme.balance}</span>
              </div>
            </div>
          </div>
          <PillButton variant="purple" size="sm" className="mt-4 w-full" onClick={() => onNavigate('programme')}>
            Open Programme Calendar
          </PillButton>
        </GlossyCard>

        <GlossyCard className="lg:col-span-4 p-5">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">Monthly Planned vs Actual</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={plannedVsActualData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Planned" fill="#8b5cf6" radius={[6, 6, 0, 0]} onClick={() => onNavigate('programme')} className="cursor-pointer" />
                <Bar dataKey="Actual" fill="#10b981" radius={[6, 6, 0, 0]} onClick={() => onNavigate('programme')} className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlossyCard>

        <GlossyCard className="lg:col-span-5 p-5">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">Incoming vs Outgoing (10 Days)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={movementTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="Incoming" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Outgoing" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlossyCard>
      </div>

      {/* Row 5: Staff Attendance Donut, Table by Supervisor & Supervisor Leave */}
      {effectiveRole !== 'Staff' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <GlossyCard className="xl:col-span-4 p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-pink-600 dark:text-pink-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Attendance Breakdown</h3>
              </div>
              <span className="text-xs text-slate-500">{todayAtt ? formatDateDDMMYYYY(todayAtt.date) : 'No sheet'}</span>
            </div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={attDonut} dataKey="value" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={3} onClick={() => onNavigate('attendance')} className="cursor-pointer">
                    {attDonut.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </GlossyCard>

          <GlossyCard className="xl:col-span-5 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Strength by Supervisor</h3>
              <button type="button" onClick={() => onNavigate('attendance')} className="text-xs font-semibold text-pink-600 dark:text-pink-400 hover:underline">Muster</button>
            </div>
            <div className="overflow-x-auto max-h-60">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200">
                  <tr>
                    <th className="px-3 py-2">Supervisor</th>
                    <th className="px-2 py-2 text-right">Str</th>
                    <th className="px-2 py-2 text-right">Pres</th>
                    <th className="px-2 py-2 text-right">Abs</th>
                    <th className="px-2 py-2 text-right">Lve</th>
                    <th className="px-2 py-2 text-right">OD</th>
                    <th className="px-2 py-2 text-right">Late</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {supAttendanceRows.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2 font-medium truncate max-w-[140px]">{r.name}</td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums">{r.strength}</td>
                      <td className="px-2 py-2 text-right font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">{r.present}</td>
                      <td className="px-2 py-2 text-right font-mono text-red-600 dark:text-red-400 tabular-nums">{r.absent}</td>
                      <td className="px-2 py-2 text-right font-mono text-amber-600 dark:text-amber-400 tabular-nums">{r.leave}</td>
                      <td className="px-2 py-2 text-right font-mono text-blue-600 dark:text-blue-400 tabular-nums">{r.duty}</td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums">{r.late}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlossyCard>

          <GlossyCard className="xl:col-span-3 p-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">Supervisors on Leave (7d)</h3>
            <div className="space-y-2.5">
              {supLeavesUpcoming.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No approved supervisor leave in the next 7 days.</p>
              ) : (
                supLeavesUpcoming.map((lv) => (
                  <div key={lv.id} className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs">
                    <div className="font-bold text-slate-900 dark:text-white">{lv.applicantName}</div>
                    <div className="text-slate-600 dark:text-slate-300 mt-0.5 font-mono">
                      {formatDateDDMMYYYY(lv.fromDate)} – {formatDateDDMMYYYY(lv.toDate)}
                    </div>
                    <div className="text-amber-800 dark:text-amber-300 font-semibold mt-1">
                      Acting: {lv.actingInChargeName || 'Not assigned'}
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlossyCard>
        </div>
      )}

      {/* Row 6: Certs 30/60/90, Material Position, Mod Compliance, Recent Letters, Holidays & Safety */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        <GlossyCard interactive onClick={() => onNavigate('certificates')} className="p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <Award className="w-4 h-4 text-pink-600 dark:text-pink-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Certificates Due</h4>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 font-semibold">Expired: <span className="font-mono">{certBuckets.exp}</span></div>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-semibold">0–30d: <span className="font-mono">{certBuckets.d30}</span></div>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold">31–60d: <span className="font-mono">{certBuckets.d60}</span></div>
            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">61–90d: <span className="font-mono">{certBuckets.d90}</span></div>
          </div>
        </GlossyCard>

        <GlossyCard interactive onClick={() => onNavigate('materials')} className="p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <Package className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Material Position</h4>
          </div>
          <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            <div className="flex justify-between"><span>Total Indents</span><span className="font-mono font-bold">{indents.length}</span></div>
            <div className="flex justify-between"><span>Pending</span><span className="font-mono font-bold text-amber-600">{indents.filter((i) => i.status === 'Pending').length}</span></div>
            <div className="flex justify-between"><span>Partial</span><span className="font-mono font-bold text-blue-600">{indents.filter((i) => i.status === 'Partially Received').length}</span></div>
            <div className="flex justify-between"><span>Completed</span><span className="font-mono font-bold text-emerald-600">{indents.filter((i) => i.status === 'Completed').length}</span></div>
          </div>
        </GlossyCard>

        <GlossyCard interactive onClick={() => onNavigate('modifications')} className="p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <Wrench className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Mod Compliance</h4>
          </div>
          <div className="text-3xl font-extrabold font-mono text-teal-700 dark:text-teal-400 tabular-nums">
            {modCompliance.pct}%
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            {modCompliance.done} of {modCompliance.total} coach applications completed
          </p>
          <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500" style={{ width: `${modCompliance.pct}%` }} />
          </div>
        </GlossyCard>

        <GlossyCard interactive onClick={() => onNavigate('documents')} className="p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Recent Letters</h4>
          </div>
          <div className="space-y-1.5 text-xs">
            {documents.slice(0, 3).map((d) => (
              <div key={d.id} className="truncate text-slate-700 dark:text-slate-300">
                <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-400">{d.letterNumber.split('/').slice(-1)[0]}</span> · {d.subject}
              </div>
            ))}
            {documents.length === 0 && <p className="text-slate-500">No recent letters.</p>}
          </div>
        </GlossyCard>

        <GlossyCard interactive onClick={() => onNavigate('safety')} className="p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Holidays & Safety</h4>
          </div>
          <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
            {upcomingHolidays.slice(0, 2).map((h) => (
              <div key={h.date} className="truncate">
                <span className="font-mono font-semibold">{formatDateDDMMYYYY(h.date)}</span> · {h.name}
              </div>
            ))}
            {upcomingSafetyMeetings.slice(0, 2).map((m) => (
              <div key={m.id} className="truncate text-emerald-700 dark:text-emerald-400">
                <span className="font-mono font-semibold">{formatDateDDMMYYYY(m.date)}</span> · {m.title}
              </div>
            ))}
          </div>
        </GlossyCard>
      </div>
    </div>
  );
};
