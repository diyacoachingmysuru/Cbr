import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Lock, Plus, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import {
  ATTENDANCE_CODES,
  AttendanceCode,
  StaffMember,
} from '../../types/cbr';
import { formatDateDDMMYYYY, getCurrentMonthIST, getMonthDays } from '../../lib/date';
import { exportMultiSheetExcel } from '../../lib/export';
import { DataColumn, DataTable } from '../ui/DataTable';
import {
  GlossyCard,
  InputClass,
  LabelClass,
  Modal,
  PillButton,
  StatusBadge,
} from '../ui/Primitives';

export const StaffAttendanceView: React.FC<{ selectedDate: string }> = ({ selectedDate }) => {
  const { effectiveRole, profile, isRealAdmin } = useAuth();
  const { staff, supervisors, attendanceDays, settings, saveAttendance, saveStaff } = useShopData();

  const [tab, setTab] = useState<'daily' | 'muster' | 'directory'>('daily');
  const [attDate, setAttDate] = useState(selectedDate);
  const [squadFilter, setSquadFilter] = useState('');
  const [musterMonth, setMusterMonth] = useState(getCurrentMonthIST());
  const [saving, setSaving] = useState(false);

  const existingDay = useMemo(() => attendanceDays.find((d) => d.date === attDate), [attendanceDays, attDate]);
  const [draftRecords, setDraftRecords] = useState<Record<string, AttendanceCode>>({});
  const [lateIds, setLateIds] = useState<string[]>([]);

  useEffect(() => {
    const next: Record<string, AttendanceCode> = {};
    staff.forEach((s) => {
      next[s.id] = existingDay?.records?.[s.id] || 'P';
    });
    setDraftRecords(next);
    setLateIds(existingDay?.lateStaffIds || []);
  }, [existingDay, staff]);

  const canLock = effectiveRole === 'SSE' || effectiveRole === 'Administrator';
  const canEditStaff = effectiveRole === 'Administrator' || isRealAdmin;
  const isLocked = Boolean(existingDay?.locked) && !canEditStaff;

  const filteredStaff = useMemo(
    () => staff.filter((s) => s.active && (!squadFilter || s.squad === squadFilter)),
    [staff, squadFilter],
  );

  const bulkMark = (code: AttendanceCode) => {
    if (isLocked) return;
    setDraftRecords((prev) => {
      const next = { ...prev };
      filteredStaff.forEach((s) => {
        next[s.id] = code;
      });
      return next;
    });
  };

  const handleSaveAttendance = async (lock = false) => {
    setSaving(true);
    try {
      await saveAttendance(attDate, draftRecords, lateIds, lock);
    } finally {
      setSaving(false);
    }
  };

  // Staff modal
  const [staffModal, setStaffModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [stfForm, setStfForm] = useState({
    employeeId: '',
    name: '',
    designation: 'Tech-II',
    trade: 'Carpenter',
    squad: settings.squads[0] || '',
    roleType: 'Staff' as 'Supervisor' | 'Staff',
    supervisorId: '',
    phone: '',
    dateOfJoining: '',
    userId: '',
    active: true,
  });

  const openStaffCreate = () => {
    setEditingStaff(null);
    setStfForm({
      employeeId: '',
      name: '',
      designation: 'Tech-II',
      trade: 'Carpenter',
      squad: settings.squads[0] || '',
      roleType: 'Staff',
      supervisorId: supervisors[0]?.id || '',
      phone: '',
      dateOfJoining: '',
      userId: '',
      active: true,
    });
    setStaffModal(true);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const sup = supervisors.find((s) => s.id === stfForm.supervisorId);
      await saveStaff({
        id: editingStaff?.id,
        ...stfForm,
        supervisorName: sup?.name || '',
      });
      setStaffModal(false);
    } finally {
      setSaving(false);
    }
  };

  const musterDates = useMemo(() => getMonthDays(musterMonth), [musterMonth]);
  const attMap = useMemo(() => {
    const m = new Map<string, Record<string, AttendanceCode>>();
    attendanceDays.forEach((d) => m.set(d.date, d.records || {}));
    return m;
  }, [attendanceDays]);

  const exportMuster = () => {
    const headers = ['Emp ID', 'Name', 'Squad', ...musterDates.map((d) => d.slice(8)), 'P', 'A', 'Lve', 'OD'];
    const rows = filteredStaff.map((s) => {
      let P = 0, A = 0, L = 0, OD = 0;
      const cells = musterDates.map((d) => {
        const code = attMap.get(d)?.[s.id] || '';
        if (code === 'P') P++;
        else if (code === 'A') A++;
        else if (code === 'CL' || code === 'OL' || code === 'S') L++;
        else if (code === 'OD' || code === 'T') OD++;
        return code;
      });
      return [s.employeeId, s.name, s.squad, ...cells, P, A, L, OD];
    });
    exportMultiSheetExcel(`CBR_Muster_${musterMonth}`, [{ name: 'Muster', headers, rows }]);
  };

  const staffCols: DataColumn<StaffMember>[] = [
    { key: 'employeeId', label: 'Emp ID', render: (r) => <span className="font-mono font-bold text-pink-700 dark:text-pink-400">{r.employeeId}</span>, exportValue: (r) => r.employeeId },
    { key: 'name', label: 'Name', render: (r) => <span className="font-semibold">{r.name}</span>, exportValue: (r) => r.name },
    { key: 'roleType', label: 'Role', filterOptions: ['Supervisor', 'Staff'], render: (r) => r.roleType, exportValue: (r) => r.roleType },
    { key: 'designation', label: 'Designation', render: (r) => r.designation, exportValue: (r) => r.designation },
    { key: 'trade', label: 'Trade', render: (r) => r.trade || '—', exportValue: (r) => r.trade || '' },
    { key: 'squad', label: 'Squad', filterOptions: settings.squads, render: (r) => r.squad, exportValue: (r) => r.squad },
    { key: 'supervisorName', label: 'Supervisor', render: (r) => r.supervisorName || '—', exportValue: (r) => r.supervisorName || '' },
    { key: 'phone', label: 'Phone', render: (r) => <span className="font-mono text-xs">{r.phone || '—'}</span>, exportValue: (r) => r.phone || '' },
    { key: 'active', label: 'Active', render: (r) => <StatusBadge status={r.active ? 'Valid' : 'Closed'} />, exportValue: (r) => (r.active ? 'Yes' : 'No') },
  ];

  const countToday = useMemo(() => {
    const out: Record<string, number> = { P: 0, A: 0, L: 0, OD: 0 };
    filteredStaff.forEach((s) => {
      const c = draftRecords[s.id] || 'P';
      if (c === 'P') out.P++;
      else if (c === 'A') out.A++;
      else if (c === 'CL' || c === 'OL' || c === 'S') out.L++;
      else if (c === 'OD' || c === 'T') out.OD++;
    });
    return out;
  }, [filteredStaff, draftRecords]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-pink-600 dark:text-pink-400" />
            Staff & Attendance
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Daily squad attendance with SSE lock approval, monthly muster sheet, and staff directory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-white/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
          {([
            ['daily', 'Daily Mark'],
            ['muster', 'Monthly Muster'],
            ['directory', 'Directory'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${tab === id ? 'glossy-surface-pink text-white' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'daily' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <GlossyCard className="glossy-surface-green text-white p-3.5 border-white/25"><div className="text-xs text-white/85">Present</div><div className="text-2xl font-extrabold font-mono">{countToday.P}</div></GlossyCard>
            <GlossyCard className="glossy-surface-red text-white p-3.5 border-white/25"><div className="text-xs text-white/85">Absent</div><div className="text-2xl font-extrabold font-mono">{countToday.A}</div></GlossyCard>
            <GlossyCard className="glossy-surface-gold text-white p-3.5 border-white/25"><div className="text-xs text-white/85">Leave / Sick</div><div className="text-2xl font-extrabold font-mono">{countToday.L}</div></GlossyCard>
            <GlossyCard className="glossy-surface-blue text-white p-3.5 border-white/25"><div className="text-xs text-white/85">On Duty / Trg</div><div className="text-2xl font-extrabold font-mono">{countToday.OD}</div></GlossyCard>
          </div>

          <GlossyCard className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className={`${InputClass} w-auto`} />
              <select value={squadFilter} onChange={(e) => setSquadFilter(e.target.value)} className={`${InputClass} w-auto`}>
                <option value="">All Squads</option>
                {settings.squads.map((sq) => <option key={sq} value={sq}>{sq}</option>)}
              </select>
              {existingDay?.locked && <StatusBadge status={`Locked by ${existingDay.lockedBy || 'SSE'}`} />}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!isLocked && (
                <>
                  <PillButton variant="secondary" size="sm" onClick={() => bulkMark('P')}>Mark All P</PillButton>
                  <PillButton variant="secondary" size="sm" onClick={() => bulkMark('R')}>Mark All R</PillButton>
                  <PillButton variant="pink" size="sm" disabled={saving} onClick={() => handleSaveAttendance(false)}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Save Sheet
                  </PillButton>
                </>
              )}
              {canLock && !existingDay?.locked && (
                <PillButton variant="indigo" size="sm" disabled={saving} onClick={() => handleSaveAttendance(true)}>
                  <Lock className="w-3.5 h-3.5" />
                  Approve & Lock
                </PillButton>
              )}
            </div>
          </GlossyCard>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800 text-xs font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-4 py-2.5">Emp ID</th>
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Squad</th>
                  <th className="px-3 py-2.5">Attendance Code</th>
                  <th className="px-4 py-2.5 text-center">Late</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {filteredStaff.map((s) => {
                  const current = draftRecords[s.id] || 'P';
                  const isLate = lateIds.includes(s.id);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-2 font-mono text-xs font-semibold">{s.employeeId}</td>
                      <td className="px-3 py-2 font-medium">{s.name} <span className="text-xs text-slate-400">({s.designation})</span></td>
                      <td className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400">{s.squad}</td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          {ATTENDANCE_CODES.map((ac) => (
                            <button
                              key={ac.code}
                              type="button"
                              disabled={isLocked}
                              onClick={() => setDraftRecords((prev) => ({ ...prev, [s.id]: ac.code }))}
                              title={ac.label}
                              className={`px-2 py-1 rounded-md border text-[11px] font-bold transition ${
                                current === ac.code ? ac.color + ' ring-1 ring-current' : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700'
                              }`}
                            >
                              {ac.code}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-2 text-center">
                        <input
                          type="checkbox"
                          disabled={isLocked}
                          checked={isLate}
                          onChange={() =>
                            setLateIds((prev) => (isLate ? prev.filter((id) => id !== s.id) : [...prev, s.id]))
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'muster' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <input type="month" value={musterMonth} onChange={(e) => setMusterMonth(e.target.value)} className={`${InputClass} w-auto`} />
              <select value={squadFilter} onChange={(e) => setSquadFilter(e.target.value)} className={`${InputClass} w-auto`}>
                <option value="">All Squads</option>
                {settings.squads.map((sq) => <option key={sq} value={sq}>{sq}</option>)}
              </select>
            </div>
            <PillButton variant="green" size="sm" onClick={exportMuster}>
              <FileSpreadsheet className="w-4 h-4" />
              Export Muster Excel
            </PillButton>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-x-auto max-h-[65vh]">
            <table className="w-full text-[11px] border-collapse">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-3 py-2 text-left sticky left-0 bg-slate-100 dark:bg-slate-800 z-10">Employee</th>
                  {musterDates.map((d) => (
                    <th key={d} className="px-1.5 py-2 font-mono text-center">{d.slice(8)}</th>
                  ))}
                  <th className="px-2 py-2 text-right font-bold text-emerald-700">P</th>
                  <th className="px-2 py-2 text-right font-bold text-red-600">A</th>
                  <th className="px-2 py-2 text-right font-bold text-amber-600">L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {filteredStaff.map((s) => {
                  let P = 0, A = 0, L = 0;
                  return (
                    <tr key={s.id}>
                      <td className="px-3 py-1.5 font-semibold whitespace-nowrap sticky left-0 bg-white dark:bg-slate-900">{s.name}</td>
                      {musterDates.map((d) => {
                        const code = attMap.get(d)?.[s.id] || '';
                        if (code === 'P') P++;
                        else if (code === 'A') A++;
                        else if (code === 'CL' || code === 'OL' || code === 'S') L++;
                        return <td key={d} className="px-1.5 py-1.5 text-center font-mono">{code}</td>;
                      })}
                      <td className="px-2 py-1.5 text-right font-mono font-bold text-emerald-700">{P}</td>
                      <td className="px-2 py-1.5 text-right font-mono font-bold text-red-600">{A}</td>
                      <td className="px-2 py-1.5 text-right font-mono font-bold text-amber-600">{L}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">Showing attendance saved on {attendanceDays.length} date(s). Last updated date: {formatDateDDMMYYYY(attendanceDays[attendanceDays.length - 1]?.date)}.</p>
        </div>
      )}

      {tab === 'directory' && (
        <div className="space-y-4">
          {canEditStaff && (
            <div className="flex justify-end">
              <PillButton variant="pink" onClick={openStaffCreate}>
                <Plus className="w-4 h-4" />
                Add Staff Member
              </PillButton>
            </div>
          )}
          <DataTable
            title="Staff & Supervisors Directory"
            fileName="CBR_Staff_Directory"
            data={staff}
            columns={staffCols}
            preparer={profile?.displayName}
            searchPlaceholder="Search ID, name, trade, squad..."
            onRowClick={
              canEditStaff
                ? (r) => {
                    setEditingStaff(r);
                    setStfForm({
                      employeeId: r.employeeId,
                      name: r.name,
                      designation: r.designation,
                      trade: r.trade || '',
                      squad: r.squad,
                      roleType: r.roleType,
                      supervisorId: r.supervisorId || '',
                      phone: r.phone || '',
                      dateOfJoining: r.dateOfJoining || '',
                      userId: r.userId || '',
                      active: r.active,
                    });
                    setStaffModal(true);
                  }
                : undefined
            }
          />
        </div>
      )}

      <Modal open={staffModal} onClose={() => setStaffModal(false)} title={editingStaff ? `Edit ${editingStaff.name}` : 'Add Staff Member'} wide>
        <form onSubmit={handleSaveStaff} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label className={LabelClass}>Employee ID *</label><input type="text" required value={stfForm.employeeId} onChange={(e) => setStfForm({ ...stfForm, employeeId: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>Full Name *</label><input type="text" required value={stfForm.name} onChange={(e) => setStfForm({ ...stfForm, name: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>Role Type</label><select value={stfForm.roleType} onChange={(e) => setStfForm({ ...stfForm, roleType: e.target.value as 'Supervisor' | 'Staff' })} className={InputClass}><option value="Staff">Staff</option><option value="Supervisor">Supervisor</option></select></div>
            <div><label className={LabelClass}>Designation *</label><input type="text" required value={stfForm.designation} onChange={(e) => setStfForm({ ...stfForm, designation: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>Trade</label><input type="text" value={stfForm.trade} onChange={(e) => setStfForm({ ...stfForm, trade: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>Squad</label><select value={stfForm.squad} onChange={(e) => setStfForm({ ...stfForm, squad: e.target.value })} className={InputClass}>{settings.squads.map((sq) => <option key={sq} value={sq}>{sq}</option>)}</select></div>
            <div><label className={LabelClass}>Supervisor</label><select value={stfForm.supervisorId} onChange={(e) => setStfForm({ ...stfForm, supervisorId: e.target.value })} className={InputClass}><option value="">None</option>{supervisors.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}</option>)}</select></div>
            <div><label className={LabelClass}>Phone (fictitious for testing)</label><input type="text" value={stfForm.phone} onChange={(e) => setStfForm({ ...stfForm, phone: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>Date of Joining</label><input type="date" value={stfForm.dateOfJoining} onChange={(e) => setStfForm({ ...stfForm, dateOfJoining: e.target.value })} className={InputClass} /></div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={stfForm.active} onChange={(e) => setStfForm({ ...stfForm, active: e.target.checked })} /> Active employee</label>
          <div className="flex justify-end gap-3">
            <PillButton type="button" variant="secondary" onClick={() => setStaffModal(false)}>Cancel</PillButton>
            <PillButton type="submit" variant="pink" disabled={saving}>{saving ? 'Saving...' : 'Save Staff'}</PillButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
