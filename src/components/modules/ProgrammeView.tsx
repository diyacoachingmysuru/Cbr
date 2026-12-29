import React, { useMemo, useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import { ProgrammeRecord } from '../../types/cbr';
import { daysBetween, formatDateDDMMYYYY, getCurrentMonthIST, getMonthDays, isSunday } from '../../lib/date';
import { GlossyCard, InputClass, LabelClass, Modal, PillButton, StatusBadge } from '../ui/Primitives';

export const ProgrammeView: React.FC = () => {
  const { pushToast } = useAuth();
  const { programmes, coaches, settings, saveProgramme } = useShopData();

  const [month, setMonth] = useState(getCurrentMonthIST());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProgrammeRecord | null>(null);
  const [dragCoachNo, setDragCoachNo] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    date: '',
    coachNumber: '',
    plannedAction: 'Lowering' as ProgrammeRecord['plannedAction'],
    actualDate: '',
    delayReason: '',
    status: 'Planned' as ProgrammeRecord['status'],
  });

  const holidayMap = useMemo(() => {
    const m = new Map<string, string>();
    settings.holidays.forEach((h) => m.set(h.date, h.name));
    return m;
  }, [settings.holidays]);

  // Exclude Sundays and declared holidays
  const workingDays = useMemo(
    () => getMonthDays(month).filter((d) => !isSunday(d) && !holidayMap.has(d)),
    [month, holidayMap],
  );

  const monthProgs = useMemo(
    () => programmes.filter((p) => p.date.startsWith(month)),
    [programmes, month],
  );

  const stats = useMemo(() => {
    const planned = monthProgs.length;
    const actual = monthProgs.filter((p) => p.status === 'Completed').length;
    const delayed = monthProgs.filter((p) => p.status === 'Delayed').length;
    return { planned, actual, balance: Math.max(0, planned - actual), delayed };
  }, [monthProgs]);

  const openCreate = (date = workingDays[0] || '') => {
    setEditing(null);
    setForm({
      date,
      coachNumber: coaches.find((c) => c.isOpen)?.coachNumber || '',
      plannedAction: 'Lowering',
      actualDate: '',
      delayReason: '',
      status: 'Planned',
    });
    setModalOpen(true);
  };

  const openEdit = (p: ProgrammeRecord) => {
    setEditing(p);
    setForm({
      date: p.date,
      coachNumber: p.coachNumber,
      plannedAction: p.plannedAction,
      actualDate: p.actualDate || '',
      delayReason: p.delayReason || '',
      status: p.status,
    });
    setModalOpen(true);
  };

  const handleDropCoach = async (targetDate: string, coachNumber: string) => {
    if (!coachNumber) return;
    const coach = coaches.find((c) => c.coachNumber === coachNumber);
    await saveProgramme({
      month: targetDate.slice(0, 7),
      date: targetDate,
      coachId: coach?.id || '',
      coachNumber,
      coachType: coach?.coachType || '',
      plannedAction: 'Lowering',
      actualDate: '',
      delayDays: 0,
      delayReason: '',
      status: 'Planned',
      supervisorId: coach?.supervisorId || '',
    });
    pushToast(`Scheduled ${coachNumber} on ${formatDateDDMMYYYY(targetDate)}`, 'success');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSunday(form.date) || holidayMap.has(form.date)) {
      pushToast('Cannot schedule on a Sunday or declared holiday.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const coach = coaches.find((c) => c.coachNumber === form.coachNumber);
      const delayDays = form.actualDate
        ? Math.max(0, daysBetween(form.date, form.actualDate))
        : form.status === 'Delayed'
        ? Math.max(1, daysBetween(form.date, new Date().toISOString().slice(0, 10)))
        : 0;
      const computedStatus: ProgrammeRecord['status'] = form.actualDate
        ? 'Completed'
        : form.status;
      await saveProgramme({
        id: editing?.id,
        month: form.date.slice(0, 7),
        date: form.date,
        coachId: coach?.id || '',
        coachNumber: form.coachNumber,
        coachType: coach?.coachType || '',
        plannedAction: form.plannedAction,
        actualDate: form.actualDate,
        delayDays,
        delayReason: form.delayReason,
        status: computedStatus,
        supervisorId: coach?.supervisorId || '',
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const openCoaches = useMemo(() => coaches.filter((c) => c.isOpen), [coaches]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            Coach Programme
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Working-day calendar (excludes Sundays & holidays). Drag coaches onto dates to schedule lifting or lowering.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold min-h-[40px]"
          />
          <PillButton variant="purple" onClick={() => openCreate()}>
            <Plus className="w-4 h-4" />
            Schedule Coach
          </PillButton>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Planned', val: stats.planned, cls: 'glossy-surface-purple' },
          { label: 'Actual Completed', val: stats.actual, cls: 'glossy-surface-green' },
          { label: 'Balance', val: stats.balance, cls: 'glossy-surface-gold' },
          { label: 'Delayed', val: stats.delayed, cls: 'glossy-surface-red' },
        ].map((s) => (
          <GlossyCard key={s.label} className={`${s.cls} text-white p-3.5 border-white/25`}>
            <div className="text-xs text-white/85 font-semibold">{s.label}</div>
            <div className="text-2xl font-extrabold font-mono tabular-nums mt-0.5">{s.val}</div>
          </GlossyCard>
        ))}
      </div>

      {/* Draggable Open Coach Strip */}
      <GlossyCard className="p-4">
        <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
          Drag a coach onto any working day below:
        </div>
        <div className="flex flex-wrap gap-2">
          {openCoaches.slice(0, 18).map((c) => (
            <div
              key={c.id}
              draggable
              onDragStart={() => setDragCoachNo(c.coachNumber)}
              onDragEnd={() => setDragCoachNo('')}
              className="px-3 py-1.5 rounded-full border border-purple-300 dark:border-purple-700 bg-purple-50 dark:bg-purple-950/60 text-xs font-mono font-bold text-purple-800 dark:text-purple-200 cursor-grab active:cursor-grabbing hover:bg-purple-100 dark:hover:bg-purple-900/60"
            >
              {c.coachNumber}
            </div>
          ))}
        </div>
      </GlossyCard>

      {/* Working-day Calendar Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {workingDays.map((date) => {
          const items = monthProgs.filter((p) => p.date === date);
          return (
            <div
              key={date}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragCoachNo) handleDropCoach(date, dragCoachNo);
              }}
              className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/90 p-3 min-h-[128px] flex flex-col transition hover:border-purple-400"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-2">
                <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                  {formatDateDDMMYYYY(date)}
                </span>
                <button
                  type="button"
                  onClick={() => openCreate(date)}
                  className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline"
                  aria-label={`Add schedule on ${formatDateDDMMYYYY(date)}`}
                >
                  + Add
                </button>
              </div>
              <div className="space-y-1.5 flex-1">
                {items.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => openEdit(p)}
                    className={`w-full text-left rounded-xl p-2 text-[11px] border transition ${
                      p.status === 'Completed'
                        ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/50 dark:border-emerald-800'
                        : p.status === 'Delayed'
                        ? 'bg-red-50 border-red-200 dark:bg-red-950/50 dark:border-red-800'
                        : 'bg-purple-50 border-purple-200 dark:bg-purple-950/40 dark:border-purple-800'
                    }`}
                  >
                    <div className="font-mono font-bold text-slate-900 dark:text-white">{p.coachNumber}</div>
                    <div className="text-slate-600 dark:text-slate-300 flex items-center justify-between">
                      <span>{p.plannedAction}</span>
                      {p.delayDays ? <span className="text-red-600 font-bold">+{p.delayDays}d</span> : null}
                    </div>
                  </button>
                ))}
                {items.length === 0 && (
                  <div className="text-[11px] text-slate-400 italic py-2">Drop coach here</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Schedule · ${editing.coachNumber}` : 'Schedule Coach'}>
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className={LabelClass}>Date (working days only) *</label>
            <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={InputClass} />
          </div>
          <div>
            <label className={LabelClass}>Coach Number *</label>
            <select required value={form.coachNumber} onChange={(e) => setForm({ ...form, coachNumber: e.target.value })} className={InputClass}>
              <option value="">Select coach...</option>
              {coaches.map((c) => <option key={c.id} value={c.coachNumber}>{c.coachNumber} ({c.coachType})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LabelClass}>Planned Action</label>
              <select value={form.plannedAction} onChange={(e) => setForm({ ...form, plannedAction: e.target.value as ProgrammeRecord['plannedAction'] })} className={InputClass}>
                <option value="Lifting">Lifting</option>
                <option value="Lowering">Lowering</option>
                <option value="Dispatch">Dispatch</option>
              </select>
            </div>
            <div>
              <label className={LabelClass}>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProgrammeRecord['status'] })} className={InputClass}>
                <option value="Planned">Planned</option>
                <option value="Completed">Completed</option>
                <option value="Delayed">Delayed</option>
              </select>
            </div>
          </div>
          <div>
            <label className={LabelClass}>Actual Date</label>
            <input type="date" value={form.actualDate} onChange={(e) => setForm({ ...form, actualDate: e.target.value })} className={InputClass} />
          </div>
          <div>
            <label className={LabelClass}>Delay Reason</label>
            <input type="text" value={form.delayReason} onChange={(e) => setForm({ ...form, delayReason: e.target.value })} className={InputClass} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <PillButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</PillButton>
            <PillButton type="submit" variant="purple" disabled={saving}>{saving ? 'Saving...' : 'Save Schedule'}</PillButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
