import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  FileBarChart2,
  FileSpreadsheet,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import { addDaysISO, daysBetween, formatDateDDMMYYYY, getCoachAgeingDays, getTodayIST } from '../../lib/date';
import { exportMeetingReportPDF, exportMultiSheetExcel, ReportPdfSection } from '../../lib/export';
import { GlossyCard, InputClass, LabelClass, PillButton } from '../ui/Primitives';

interface SectionDef {
  key: string;
  label: string;
}

const REPORT_SECTIONS: SectionDef[] = [
  { key: 'coachSummary', label: 'Coach Summary' },
  { key: 'movement', label: 'Incoming, Lifting & Lowering' },
  { key: 'acNonAc', label: 'AC & Non-AC Breakdown' },
  { key: 'ineffectiveConversion', label: 'Ineffective & Conversion' },
  { key: 'mlr', label: 'MLR Coaches' },
  { key: 'material', label: 'Material Position' },
  { key: 'pendingIdns', label: 'Pending IDNs' },
  { key: 'workAllotment', label: 'Work Allotment' },
  { key: 'staffProgress', label: 'Staff Progress Summary' },
  { key: 'plannedVsActual', label: 'Planned vs Actual' },
  { key: 'modifications', label: 'Modification Compliance' },
  { key: 'pendingLetters', label: 'Pending Letters' },
  { key: 'criticalItems', label: 'Critical Items' },
  { key: 'attendance', label: 'Staff Attendance' },
  { key: 'supervisorLeave', label: 'Supervisor Leave' },
  { key: 'certificates', label: 'Certificates Expiring' },
];

export const MeetingReportView: React.FC = () => {
  const { profile, user, effectiveRole } = useAuth();
  const {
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
    settings,
    criticalItems,
    presets,
    savePreset,
    deletePreset,
  } = useShopData();

  const today = getTodayIST();
  const [fromDate, setFromDate] = useState(addDaysISO(today, -30));
  const [toDate, setToDate] = useState(today);
  const [coachType, setCoachType] = useState('');
  const [supervisorId, setSupervisorId] = useState('');
  const [selected, setSelected] = useState<string[]>([
    'coachSummary',
    'movement',
    'acNonAc',
    'criticalItems',
    'workAllotment',
    'plannedVsActual',
    'material',
    'pendingIdns',
    'attendance',
    'supervisorLeave',
  ]);
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [presetName, setPresetName] = useState('');

  const preparer = profile?.displayName || user?.email || 'SSE / CBR';

  const toggleSection = (key: string) => {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const applyPreset = (presetId: string) => {
    const p = presets.find((x) => x.id === presetId);
    if (!p) return;
    setSelected(p.sections);
    setRemarks(p.remarks || {});
  };

  const filteredCoaches = useMemo(
    () =>
      coaches.filter((c) => {
        if (coachType && c.coachType !== coachType) return false;
        if (supervisorId && c.supervisorId !== supervisorId) return false;
        return true;
      }),
    [coaches, coachType, supervisorId],
  );

  const openCoaches = useMemo(() => filteredCoaches.filter((c) => c.isOpen), [filteredCoaches]);

  const filteredWorks = useMemo(
    () =>
      works.filter((w) => {
        if (w.date < fromDate || w.date > toDate) return false;
        if (coachType && w.coachType !== coachType) return false;
        if (supervisorId && w.supervisorId !== supervisorId) return false;
        return true;
      }),
    [works, fromDate, toDate, coachType, supervisorId],
  );

  const latestAtt = useMemo(
    () => attendanceDays.find((d) => d.date === toDate) || attendanceDays[attendanceDays.length - 1],
    [attendanceDays, toDate],
  );

  const builtSections = useMemo<Record<string, ReportPdfSection>>(() => {
    const out: Record<string, ReportPdfSection> = {};

    // Coach Summary
    out.coachSummary = {
      title: 'Coach Summary (In Shop)',
      summaryText: `${openCoaches.length} open coach(es) in shop out of ${filteredCoaches.length} total records.`,
      headers: ['Coach No', 'Type', 'AC/Non', 'Prog', 'Incoming', 'Stage', '%', 'Age (d)', 'Supervisor'],
      rows: openCoaches.slice(0, 40).map((c) => [
        c.coachNumber,
        c.coachType,
        c.acType,
        c.programme,
        formatDateDDMMYYYY(c.incomingDate),
        c.stage,
        c.percentComplete,
        getCoachAgeingDays(c.incomingDate, c.dispatchDate, toDate),
        c.supervisorName || '—',
      ]),
    };

    // Movement
    const mov = filteredCoaches.filter(
      (c) =>
        (c.incomingDate >= fromDate && c.incomingDate <= toDate) ||
        (c.liftingDate && c.liftingDate >= fromDate && c.liftingDate <= toDate) ||
        (c.loweringDate && c.loweringDate >= fromDate && c.loweringDate <= toDate),
    );
    out.movement = {
      title: 'Incoming, Lifting & Lowering',
      summaryText: `Incoming: ${filteredCoaches.filter((c) => c.incomingDate >= fromDate && c.incomingDate <= toDate).length} | Lifted: ${filteredCoaches.filter((c) => c.liftingDate && c.liftingDate >= fromDate && c.liftingDate <= toDate).length} | Lowered: ${filteredCoaches.filter((c) => c.loweringDate && c.loweringDate >= fromDate && c.loweringDate <= toDate).length}`,
      headers: ['Coach No', 'Type', 'Incoming', 'Lifting', 'Lowering', 'Dispatch'],
      rows: mov.map((c) => [
        c.coachNumber,
        c.coachType,
        formatDateDDMMYYYY(c.incomingDate),
        formatDateDDMMYYYY(c.liftingDate),
        formatDateDDMMYYYY(c.loweringDate),
        formatDateDDMMYYYY(c.dispatchDate),
      ]),
    };

    // AC vs Non-AC
    const acList = openCoaches.filter((c) => c.acType === 'AC');
    const nonAcList = openCoaches.filter((c) => c.acType === 'Non-AC');
    out.acNonAc = {
      title: 'AC & Non-AC Breakdown',
      headers: ['Category', 'In Shop', 'Avg % Complete', 'Overdue (> Limit)'],
      rows: [
        [
          'AC Coaches',
          acList.length,
          acList.length ? Math.round(acList.reduce((s, c) => s + c.percentComplete, 0) / acList.length) : 0,
          acList.filter((c) => getCoachAgeingDays(c.incomingDate, c.dispatchDate, toDate) > settings.alertLimits.coachAgeingDays).length,
        ],
        [
          'Non-AC Coaches',
          nonAcList.length,
          nonAcList.length ? Math.round(nonAcList.reduce((s, c) => s + c.percentComplete, 0) / nonAcList.length) : 0,
          nonAcList.filter((c) => getCoachAgeingDays(c.incomingDate, c.dispatchDate, toDate) > settings.alertLimits.coachAgeingDays).length,
        ],
      ],
    };

    // Ineffective & Conversion
    const ineffConv = openCoaches.filter((c) => c.category === 'Ineffective' || c.programme === 'Conversion' || c.category === 'Conversion');
    out.ineffectiveConversion = {
      title: 'Ineffective & Conversion Coaches',
      headers: ['Coach No', 'Type', 'Category', 'Details / Reason', 'Age (d)'],
      rows: ineffConv.map((c) => [
        c.coachNumber,
        c.coachType,
        c.category,
        c.ineffectiveReason || c.conversionDetails || '—',
        getCoachAgeingDays(c.incomingDate, c.dispatchDate, toDate),
      ]),
    };

    // MLR
    const mlr = openCoaches.filter((c) => c.programme === 'MLR' || c.category === 'MLR');
    out.mlr = {
      title: 'MLR Coaches',
      headers: ['Coach No', 'Type', 'Incoming', 'Stage', '% Complete', 'Supervisor'],
      rows: mlr.map((c) => [c.coachNumber, c.coachType, formatDateDDMMYYYY(c.incomingDate), c.stage, c.percentComplete, c.supervisorName || '—']),
    };

    // Material
    out.material = {
      title: 'Material Position',
      summaryText: `Pending: ${indents.filter((i) => i.status === 'Pending').length} | Partial: ${indents.filter((i) => i.status === 'Partially Received').length} | Completed: ${indents.filter((i) => i.status === 'Completed').length}`,
      headers: ['Indent No', 'Type', 'PL No', 'Description', 'Coach', 'Qty', 'Recd', 'Bal', 'Status'],
      rows: indents.filter((i) => i.balance > 0).map((i) => [
        i.indentNumber,
        i.indentType,
        i.plNumber,
        i.description.slice(0, 38),
        i.coachNumber || 'Stock',
        i.indentQty,
        i.totalReceived,
        i.balance,
        i.status,
      ]),
    };

    // Pending IDNs
    const pendingIdnRows: (string | number)[][] = [];
    indents.forEach((i) => {
      i.receipts?.forEach((r) => {
        if (!r.idnNumber?.trim()) {
          pendingIdnRows.push([
            i.indentNumber,
            i.plNumber,
            i.coachNumber || '—',
            `${r.qty} ${i.unit}`,
            formatDateDDMMYYYY(r.date),
            daysBetween(r.date, toDate),
          ]);
        }
      });
    });
    out.pendingIdns = {
      title: 'Pending IDNs (Receipts without IDN)',
      headers: ['Indent No', 'PL No', 'Coach', 'Receipt Qty', 'Receipt Date', 'Days Pending'],
      rows: pendingIdnRows,
    };

    // Work Allotment
    out.workAllotment = {
      title: 'Work Allotment',
      summaryText: `${filteredWorks.length} work entries in selected date range (${filteredWorks.filter((w) => w.status === 'Completed').length} completed).`,
      headers: ['Date', 'Coach', 'Work', 'Supervisor', 'Target', 'Priority', 'Status', '%'],
      rows: filteredWorks.slice(0, 45).map((w) => [
        formatDateDDMMYYYY(w.date),
        w.coachNumber,
        w.workTitles.join(', ').slice(0, 32),
        w.supervisorName || '—',
        formatDateDDMMYYYY(w.targetDate),
        w.priority,
        w.status,
        w.percentComplete,
      ]),
    };

    // Staff Progress Summary
    out.staffProgress = {
      title: 'Supervisor / Team Work Progress',
      headers: ['Supervisor', 'Total Works', 'Completed', 'Pending', 'Overdue', 'Avg %'],
      rows: supervisors
        .filter((s) => !supervisorId || s.id === supervisorId)
        .map((s) => {
          const sw = filteredWorks.filter((w) => w.supervisorId === s.id);
          const comp = sw.filter((w) => w.status === 'Completed').length;
          const over = sw.filter((w) => w.status === 'Overdue').length;
          const avg = sw.length ? Math.round(sw.reduce((a, b) => a + b.percentComplete, 0) / sw.length) : 0;
          return [s.name, sw.length, comp, sw.length - comp, over, `${avg}%`];
        }),
    };

    // Planned vs Actual
    out.plannedVsActual = {
      title: 'Planned vs Actual Programme',
      headers: ['Action', 'Planned', 'Actual Completed', 'Balance', 'Delayed'],
      rows: (['Lifting', 'Lowering', 'Dispatch'] as const).map((act) => {
        const list = programmes.filter((p) => p.plannedAction === act);
        const done = list.filter((p) => p.status === 'Completed').length;
        return [act, list.length, done, list.length - done, list.filter((p) => p.status === 'Delayed').length];
      }),
    };

    // Modifications
    out.modifications = {
      title: 'Modification Compliance',
      headers: ['Instruction No', 'Date', 'Source', 'Subject', 'Completed / Total'],
      rows: modifications.map((m) => [
        m.instructionNumber,
        formatDateDDMMYYYY(m.date),
        m.source,
        m.subject.slice(0, 42),
        `${m.coachStatuses.filter((c) => c.status === 'Completed').length} / ${m.coachStatuses.length}`,
      ]),
    };

    // Pending Letters
    out.pendingLetters = {
      title: 'Pending Letters & Correspondence',
      headers: ['Letter No', 'Date', 'Category', 'Subject', 'Coach / PL'],
      rows: documents.filter((d) => d.status === 'Pending').map((d) => [
        d.letterNumber,
        formatDateDDMMYYYY(d.date),
        d.category,
        d.subject.slice(0, 42),
        d.coachNumber || d.plNumber || '—',
      ]),
    };

    // Critical Items
    out.criticalItems = {
      title: 'Critical Items & Overdue Alerts',
      headers: ['Item', 'Type', 'Coach/Staff', 'Reason', 'Overdue (d)', 'Severity', 'Responsible'],
      rows: criticalItems.slice(0, 35).map((c) => [c.item, c.type, c.subject, c.reason.slice(0, 44), c.daysOverdue, c.severity, c.supervisor]),
    };

    // Attendance
    out.attendance = {
      title: `Staff Attendance (${latestAtt ? formatDateDDMMYYYY(latestAtt.date) : 'No Sheet'})`,
      headers: ['Supervisor', 'Strength', 'Present', 'Absent', 'Leave', 'OD / Trg'],
      rows: supervisors.map((sup) => {
        const team = staff.filter((s) => s.supervisorId === sup.id && s.active);
        let p = 0, a = 0, l = 0, od = 0;
        team.forEach((m) => {
          const code = latestAtt?.records?.[m.id];
          if (code === 'P') p++;
          else if (code === 'A') a++;
          else if (code === 'CL' || code === 'OL' || code === 'S') l++;
          else if (code === 'OD' || code === 'T') od++;
        });
        return [sup.name, team.length, p, a, l, od];
      }),
    };

    // Supervisor Leave
    out.supervisorLeave = {
      title: 'Supervisors on Leave (Next 7 Days)',
      headers: ['Supervisor', 'Leave Type', 'From', 'To', 'Acting In-charge'],
      rows: leaves
        .filter((l) => l.applicantRole === 'Supervisor' && l.status === 'Approved' && l.toDate >= toDate && l.fromDate <= addDaysISO(toDate, 7))
        .map((l) => [l.applicantName, l.leaveType, formatDateDDMMYYYY(l.fromDate), formatDateDDMMYYYY(l.toDate), l.actingInChargeName || '—']),
    };

    // Certificates
    out.certificates = {
      title: 'Certificates Expired / Expiring (<= 90d)',
      headers: ['Staff', 'Certificate', 'Number', 'Expiry / Due', 'Fitness', 'Days Left'],
      rows: certificates
        .filter((c) => daysBetween(toDate, c.expiryDate) <= 90)
        .map((c) => [c.staffName, c.certType, c.number || '—', formatDateDDMMYYYY(c.expiryDate), c.fitnessStatus || '—', daysBetween(toDate, c.expiryDate)]),
    };

    return out;
  }, [
    openCoaches,
    filteredCoaches,
    filteredWorks,
    indents,
    programmes,
    modifications,
    documents,
    staff,
    supervisors,
    latestAtt,
    leaves,
    certificates,
    criticalItems,
    fromDate,
    toDate,
    supervisorId,
    settings.alertLimits.coachAgeingDays,
  ]);

  const summaryKpis = [
    { label: 'Coaches in Shop', value: openCoaches.length },
    { label: 'Critical Alerts', value: criticalItems.length },
    { label: 'Pending Works', value: filteredWorks.filter((w) => w.status !== 'Completed').length },
    { label: 'Pending Indents', value: indents.filter((i) => i.balance > 0).length },
    { label: 'AC / Non-AC', value: `${openCoaches.filter((c) => c.acType === 'AC').length} / ${openCoaches.filter((c) => c.acType === 'Non-AC').length}` },
    { label: 'MLR Coaches', value: openCoaches.filter((c) => c.programme === 'MLR' || c.category === 'MLR').length },
    { label: 'Mod Compliance', value: `${modifications.reduce((a, m) => a + m.coachStatuses.filter((c) => c.status === 'Completed').length, 0)}/${modifications.reduce((a, m) => a + m.coachStatuses.length, 0)}` },
    { label: 'Pending Letters', value: documents.filter((d) => d.status === 'Pending').length },
  ];

  const chartData = (['Lifting', 'Lowering', 'Dispatch'] as const).map((act) => ({
    name: act,
    Planned: programmes.filter((p) => p.plannedAction === act).length,
    Actual: programmes.filter((p) => p.plannedAction === act && p.status === 'Completed').length,
  }));

  const handleDownloadPDF = () => {
    const sectionsToExport = REPORT_SECTIONS.filter((s) => selected.includes(s.key)).map((s) => ({
      ...builtSections[s.key],
      remarks: remarks[s.key] || '',
    }));
    exportMeetingReportPDF(
      'CBR Shop Meeting Report',
      `Period: ${formatDateDDMMYYYY(fromDate)} to ${formatDateDDMMYYYY(toDate)}${coachType ? ` · Type: ${coachType}` : ''}`,
      preparer,
      summaryKpis,
      sectionsToExport,
    );
  };

  const handleDownloadExcel = () => {
    const sheets = [
      {
        name: 'Summary',
        headers: ['Metric', 'Value'],
        rows: [
          ['Report Period', `${formatDateDDMMYYYY(fromDate)} to ${formatDateDDMMYYYY(toDate)}`],
          ['Prepared By', preparer],
          ['Generated (IST)', formatDateDDMMYYYY(getTodayIST())],
          ...summaryKpis.map((k) => [k.label, k.value]),
        ],
      },
      ...REPORT_SECTIONS.filter((s) => selected.includes(s.key)).map((s) => ({
        name: s.label.slice(0, 30),
        headers: builtSections[s.key].headers,
        rows: [
          ...builtSections[s.key].rows,
          ...(remarks[s.key] ? [['Remarks:', remarks[s.key]]] : []),
        ],
      })),
    ];
    exportMultiSheetExcel('CBR_Meeting_Report', sheets);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <FileBarChart2 className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            Meeting Report Generator
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Live executive brief synchronized with dashboard totals. Export as A4 PDF or multi-sheet Excel.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <PillButton variant="green" onClick={handleDownloadExcel}>
            <FileSpreadsheet className="w-4 h-4" />
            Download Excel
          </PillButton>
          <PillButton variant="gold" onClick={handleDownloadPDF}>
            <Download className="w-4 h-4" />
            Download A4 PDF
          </PillButton>
        </div>
      </div>

      {/* Filters & Section Selector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <GlossyCard className="xl:col-span-4 p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={LabelClass}>From Date</label><input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={InputClass} /></div>
            <div><label className={LabelClass}>To Date</label><input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className={InputClass} /></div>
            <div>
              <label className={LabelClass}>Coach Type</label>
              <select value={coachType} onChange={(e) => setCoachType(e.target.value)} className={InputClass}>
                <option value="">All Types</option>
                {settings.coachTypes.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
              </select>
            </div>
            <div>
              <label className={LabelClass}>Supervisor</label>
              <select value={supervisorId} onChange={(e) => setSupervisorId(e.target.value)} className={InputClass}>
                <option value="">All Supervisors</option>
                {supervisors.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}</option>)}
              </select>
            </div>
          </div>

          {/* Saved Presets */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">Saved Presets</div>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {presets.map((p) => (
                <div key={p.id} className="inline-flex items-center rounded-full border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 text-xs font-semibold">
                  <button type="button" onClick={() => applyPreset(p.id)} className="text-amber-900 dark:text-amber-200 hover:underline">
                    {p.name}
                  </button>
                  {(effectiveRole === 'SSE' || effectiveRole === 'Administrator') && (
                    <button type="button" onClick={() => deletePreset(p.id)} className="ml-1.5 text-red-500 hover:text-red-700" aria-label={`Delete ${p.name}`}>
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="New preset name..."
                className={InputClass}
              />
              <PillButton
                variant="secondary"
                size="sm"
                onClick={async () => {
                  if (!presetName.trim()) return;
                  await savePreset(presetName.trim(), selected, remarks);
                  setPresetName('');
                }}
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                Save
              </PillButton>
            </div>
          </div>

          {/* Section Checkboxes */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Include Sections ({selected.length})</span>
              <button
                type="button"
                onClick={() => setSelected(selected.length === REPORT_SECTIONS.length ? [] : REPORT_SECTIONS.map((s) => s.key))}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                {selected.length === REPORT_SECTIONS.length ? 'Clear all' : 'Select all'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-1.5 max-h-72 overflow-y-auto pr-1">
              {REPORT_SECTIONS.map((s) => (
                <label key={s.key} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer py-1 px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                  <input type="checkbox" checked={selected.includes(s.key)} onChange={() => toggleSection(s.key)} />
                  <span>{s.label}</span>
                </label>
              ))}
            </div>
          </div>
        </GlossyCard>

        {/* Live Report Preview */}
        <div className="xl:col-span-8 space-y-5">
          <GlossyCard className="p-5 sm:p-6 bg-white dark:bg-slate-900">
            <div className="border-b border-slate-200 dark:border-slate-700 pb-4 mb-5">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">CBR Shop Meeting Report Preview</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Central Workshop, Mysuru · Period: {formatDateDDMMYYYY(fromDate)} – {formatDateDDMMYYYY(toDate)} · Prepared by: {preparer}
              </p>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {summaryKpis.map((k) => (
                <div key={k.label} className="rounded-xl border border-blue-200/80 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 p-3">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{k.label}</div>
                  <div className="text-xl font-extrabold font-mono text-blue-800 dark:text-blue-300 tabular-nums mt-0.5">{k.value}</div>
                </div>
              ))}
            </div>

            {/* Visual chart */}
            {selected.includes('plannedVsActual') && (
              <div className="mb-6 h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Planned" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Actual" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Selected Sections with Remarks Boxes */}
            <div className="space-y-6">
              {REPORT_SECTIONS.filter((s) => selected.includes(s.key)).map((sec) => {
                const data = builtSections[sec.key];
                return (
                  <section key={sec.key} className="border-t border-slate-200 dark:border-slate-800 pt-4">
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">{data.title}</h4>
                    {data.summaryText && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{data.summaryText}</p>}

                    {data.rows.length > 0 ? (
                      <div className="mt-2.5 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                        <table className="w-full text-xs text-left border-collapse">
                          <thead className="bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200">
                            <tr>
                              {data.headers.map((h) => (
                                <th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                            {data.rows.slice(0, 12).map((row, ri) => (
                              <tr key={ri}>
                                {row.map((cell, ci) => (
                                  <td key={ci} className="px-3 py-1.5 text-slate-800 dark:text-slate-200">{cell}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {data.rows.length > 12 && (
                          <div className="px-3 py-1.5 text-[11px] text-slate-500 bg-slate-50 dark:bg-slate-800/50">
                            Showing 12 of {data.rows.length} rows in preview — all rows are included in PDF & Excel exports.
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-400 italic">No matching records for this section.</p>
                    )}

                    <div className="mt-2.5">
                      <textarea
                        rows={1}
                        value={remarks[sec.key] || ''}
                        onChange={(e) => setRemarks((prev) => ({ ...prev, [sec.key]: e.target.value }))}
                        placeholder={`Remarks for ${sec.label} (included in PDF & Excel)...`}
                        className="w-full rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                  </section>
                );
              })}
            </div>
          </GlossyCard>
        </div>
      </div>
    </div>
  );
};
