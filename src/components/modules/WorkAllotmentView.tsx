import React, { useMemo, useState } from 'react';
import { AlertTriangle, Archive, ClipboardList, Copy, Edit3, Plus, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import { WorkRecord } from '../../types/cbr';
import { addDaysISO, daysBetween, formatDateDDMMYYYY, getTodayIST } from '../../lib/date';
import { DataColumn, DataTable } from '../ui/DataTable';
import {
  ConfirmModal,
  GlossyCard,
  InputClass,
  LabelClass,
  Modal,
  PillButton,
  StatusBadge,
} from '../ui/Primitives';

export const WorkAllotmentView: React.FC<{ selectedDate: string }> = ({ selectedDate }) => {
  const { effectiveRole, profile, pushToast } = useAuth();
  const {
    works,
    coaches,
    staff,
    supervisors,
    workMaster,
    attendanceDays,
    leaves,
    certificates,
    saveWork,
    updateWorkProgress,
    archiveRecord,
  } = useShopData();

  const canAllot = effectiveRole !== 'Staff';
  const [modalOpen, setModalOpen] = useState(false);
  const [progressTarget, setProgressTarget] = useState<WorkRecord | null>(null);
  const [editing, setEditing] = useState<WorkRecord | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<WorkRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    date: selectedDate || getTodayIST(),
    coachNumber: '',
    supervisorId: '',
    staffIds: [] as string[],
    workTitles: [] as string[],
    description: '',
    targetDate: addDaysISO(selectedDate || getTodayIST(), 2),
    priority: 'Medium' as WorkRecord['priority'],
    status: 'Not Started' as WorkRecord['status'],
    percentComplete: 0,
    photoLink: '',
    remarks: '',
  });

  const [progForm, setProgForm] = useState({
    status: 'In Progress' as WorkRecord['status'],
    percentComplete: 50,
    remarks: '',
  });

  const activeStaff = useMemo(() => staff.filter((s) => s.roleType === 'Staff' && s.active), [staff]);
  const todayAtt = useMemo(() => attendanceDays.find((d) => d.date === form.date), [attendanceDays, form.date]);

  // Safety & availability warnings for selected staff + works
  const warnings = useMemo(() => {
    const out: string[] = [];
    const reqCerts = new Set<string>();
    form.workTitles.forEach((wt) => {
      const m = workMaster.find((x) => x.title === wt);
      if (m?.requiresCertType) reqCerts.add(m.requiresCertType);
    });

    form.staffIds.forEach((sid) => {
      const emp = staff.find((s) => s.id === sid);
      if (!emp) return;
      const att = todayAtt?.records?.[sid];
      if (att === 'A' || att === 'CL' || att === 'OL' || att === 'S') {
        out.push(`${emp.name} is marked "${att}" on ${formatDateDDMMYYYY(form.date)}.`);
      }
      const onLeave = leaves.some(
        (l) => l.applicantId === sid && l.status === 'Approved' && l.fromDate <= form.date && l.toDate >= form.date,
      );
      if (onLeave) out.push(`${emp.name} has approved leave overlapping ${formatDateDDMMYYYY(form.date)}.`);
      reqCerts.forEach((certName) => {
        const valid = certificates.some(
          (c) => c.staffId === sid && c.certType === certName && daysBetween(form.date, c.expiryDate) >= 0,
        );
        if (!valid) out.push(`${emp.name} lacks a valid "${certName}" certificate.`);
      });
    });
    return out;
  }, [form.staffIds, form.workTitles, form.date, workMaster, staff, todayAtt, leaves, certificates]);

  const selectedWorkSafety = useMemo(
    () => workMaster.filter((w) => form.workTitles.includes(w.title)),
    [workMaster, form.workTitles],
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      date: selectedDate || getTodayIST(),
      coachNumber: coaches.find((c) => c.isOpen)?.coachNumber || '',
      supervisorId: supervisors[0]?.id || '',
      staffIds: [],
      workTitles: [],
      description: '',
      targetDate: addDaysISO(selectedDate || getTodayIST(), 2),
      priority: 'Medium',
      status: 'Not Started',
      percentComplete: 0,
      photoLink: '',
      remarks: '',
    });
    setModalOpen(true);
  };

  const openEdit = (w: WorkRecord) => {
    setEditing(w);
    setForm({
      date: w.date,
      coachNumber: w.coachNumber,
      supervisorId: w.supervisorId,
      staffIds: w.staffIds || [],
      workTitles: w.workTitles || [],
      description: w.description || '',
      targetDate: w.targetDate,
      priority: w.priority,
      status: w.status,
      percentComplete: w.percentComplete,
      photoLink: w.photoLinks?.[0] || '',
      remarks: w.remarks || '',
    });
    setModalOpen(true);
  };

  const handleCopyPreviousDay = async () => {
    const prevDate = addDaysISO(selectedDate, -1);
    const prevWorks = works.filter((w) => w.date === prevDate && w.status !== 'Completed');
    if (prevWorks.length === 0) {
      pushToast(`No pending works found on ${formatDateDDMMYYYY(prevDate)} to copy.`, 'info');
      return;
    }
    setSaving(true);
    try {
      for (const w of prevWorks.slice(0, 8)) {
        await saveWork({
          date: selectedDate,
          coachId: w.coachId,
          coachNumber: w.coachNumber,
          coachType: w.coachType,
          supervisorId: w.supervisorId,
          supervisorName: w.supervisorName,
          staffIds: w.staffIds,
          staffNames: w.staffNames,
          assignedUids: w.assignedUids || [],
          workCodes: w.workCodes || [],
          workTitles: w.workTitles,
          description: w.description,
          targetDate: addDaysISO(selectedDate, 1),
          priority: w.priority,
          status: 'In Progress',
          percentComplete: w.percentComplete,
          photoLinks: w.photoLinks || [],
          remarks: `Copied from ${formatDateDDMMYYYY(prevDate)}`,
        });
      }
      pushToast(`Copied ${Math.min(8, prevWorks.length)} pending work entries.`, 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.coachNumber || form.workTitles.length === 0) return;
    setSaving(true);
    try {
      const coach = coaches.find((c) => c.coachNumber === form.coachNumber);
      const sup = supervisors.find((s) => s.id === form.supervisorId);
      const chosenStaff = staff.filter((s) => form.staffIds.includes(s.id));
      const codes = form.workTitles
        .map((t) => workMaster.find((wm) => wm.title === t)?.code || '')
        .filter(Boolean);
      await saveWork({
        id: editing?.id,
        date: form.date,
        coachId: coach?.id || '',
        coachNumber: form.coachNumber,
        coachType: coach?.coachType || '',
        supervisorId: form.supervisorId,
        supervisorName: sup?.name || '',
        staffIds: chosenStaff.map((s) => s.id),
        staffNames: chosenStaff.map((s) => s.name),
        assignedUids: chosenStaff.map((s) => s.userId || '').filter(Boolean),
        workCodes: codes,
        workTitles: form.workTitles,
        description: form.description,
        targetDate: form.targetDate,
        priority: form.priority,
        status: form.status,
        percentComplete: Number(form.percentComplete),
        photoLinks: form.photoLink.trim() ? [form.photoLink.trim()] : [],
        remarks: form.remarks,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns: DataColumn<WorkRecord>[] = [
    {
      key: 'date',
      label: 'Date',
      render: (r) => <span className="font-mono text-xs tabular-nums">{formatDateDDMMYYYY(r.date)}</span>,
      exportValue: (r) => formatDateDDMMYYYY(r.date),
      sortValue: (r) => r.date,
    },
    {
      key: 'coachNumber',
      label: 'Coach',
      render: (r) => <span className="font-mono font-bold text-blue-700 dark:text-blue-400">{r.coachNumber}</span>,
      exportValue: (r) => r.coachNumber,
    },
    {
      key: 'workTitles',
      label: 'Work (CBR/IMSR)',
      render: (r) => (
        <span className="max-w-[220px] truncate block text-xs font-medium">
          {r.workCodes?.length ? `${r.workCodes.join(', ')} · ` : ''}
          {r.workTitles.join(', ')}
        </span>
      ),
      exportValue: (r) => `${r.workCodes?.join(', ') || ''} ${r.workTitles.join(', ')}`.trim(),
    },
    {
      key: 'supervisorName',
      label: 'Supervisor',
      render: (r) => <span className="text-xs">{r.supervisorName || '—'}</span>,
      exportValue: (r) => r.supervisorName || '',
    },
    {
      key: 'staffNames',
      label: 'Assigned Staff',
      defaultHidden: true,
      render: (r) => <span className="text-xs">{(r.staffNames || []).join(', ') || '—'}</span>,
      exportValue: (r) => (r.staffNames || []).join(', '),
    },
    {
      key: 'targetDate',
      label: 'Target',
      render: (r) => <span className="font-mono text-xs tabular-nums">{formatDateDDMMYYYY(r.targetDate)}</span>,
      exportValue: (r) => formatDateDDMMYYYY(r.targetDate),
      sortValue: (r) => r.targetDate,
    },
    {
      key: 'priority',
      label: 'Priority',
      filterOptions: ['Critical', 'High', 'Medium', 'Low'],
      render: (r) => <StatusBadge status={r.priority} />,
      exportValue: (r) => r.priority,
    },
    {
      key: 'status',
      label: 'Status',
      filterOptions: ['Not Started', 'In Progress', 'Pending', 'Completed', 'Overdue'],
      render: (r) => <StatusBadge status={r.status} />,
      exportValue: (r) => r.status,
    },
    {
      key: 'percentComplete',
      label: '%',
      align: 'right',
      render: (r) => <span className="font-mono tabular-nums">{r.percentComplete}%</span>,
      exportValue: (r) => r.percentComplete,
      sortValue: (r) => r.percentComplete,
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => {
              setProgressTarget(r);
              setProgForm({ status: r.status, percentComplete: r.percentComplete, remarks: r.remarks || '' });
            }}
            title="Update progress"
            className="px-2 py-1 rounded-lg text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
          >
            Update
          </button>
          {canAllot && (
            <>
              <button
                type="button"
                onClick={() => openEdit(r)}
                title="Edit allotment"
                className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setArchiveTarget(r)}
                title="Archive work"
                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/60"
              >
                <Archive className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      ),
      exportValue: () => '',
    },
  ];

  const stats = useMemo(() => ({
    total: works.length,
    inProgress: works.filter((w) => w.status === 'In Progress').length,
    overdue: works.filter((w) => w.status === 'Overdue').length,
    completed: works.filter((w) => w.status === 'Completed').length,
  }), [works]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Work Allotment
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            CBR/IMSR work assignments with automatic safety precautions, PPE, and live staff/certificate warnings.
          </p>
        </div>
        {canAllot && (
          <div className="flex flex-wrap gap-2">
            <PillButton variant="secondary" onClick={handleCopyPreviousDay} disabled={saving}>
              <Copy className="w-4 h-4" />
              Copy Previous Day
            </PillButton>
            <PillButton variant="green" onClick={openCreate}>
              <Plus className="w-4 h-4" />
              Allot Work
            </PillButton>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Allotments', val: stats.total, cls: 'glossy-surface-green' },
          { label: 'In Progress', val: stats.inProgress, cls: 'glossy-surface-blue' },
          { label: 'Overdue', val: stats.overdue, cls: 'glossy-surface-red' },
          { label: 'Completed', val: stats.completed, cls: 'glossy-surface-teal' },
        ].map((s) => (
          <GlossyCard key={s.label} className={`${s.cls} text-white p-3.5 border-white/25`}>
            <div className="text-xs text-white/85 font-semibold">{s.label}</div>
            <div className="text-2xl font-extrabold font-mono tabular-nums mt-0.5">{s.val}</div>
          </GlossyCard>
        ))}
      </div>

      <DataTable
        title="Work Allotment Register"
        fileName="CBR_Work_Allotment"
        data={works}
        columns={columns}
        preparer={profile?.displayName}
        searchPlaceholder="Search coach, work code, supervisor, staff..."
      />

      {/* Allot / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Work Allotment' : 'New Work Allotment'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className={LabelClass}>Date *</label>
              <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Coach *</label>
              <select required value={form.coachNumber} onChange={(e) => setForm({ ...form, coachNumber: e.target.value })} className={InputClass}>
                <option value="">Select coach...</option>
                {coaches.filter((c) => c.isOpen).map((c) => <option key={c.id} value={c.coachNumber}>{c.coachNumber} ({c.coachType})</option>)}
              </select>
            </div>
            <div>
              <label className={LabelClass}>Supervisor *</label>
              <select required value={form.supervisorId} onChange={(e) => setForm({ ...form, supervisorId: e.target.value })} className={InputClass}>
                <option value="">Select supervisor...</option>
                {supervisors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className={LabelClass}>Target Date *</label>
              <input type="date" required value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as WorkRecord['priority'] })} className={InputClass}>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className={LabelClass}>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as WorkRecord['status'] })} className={InputClass}>
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={LabelClass}>Select Works (CBR/IMSR Master) *</label>
              <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-300 dark:border-slate-700 p-2 space-y-1 bg-slate-50/70 dark:bg-slate-800/50">
                {workMaster.map((wm) => {
                  const checked = form.workTitles.includes(wm.title);
                  return (
                    <label key={`${wm.code}_${wm.title}`} className="flex items-center gap-2 px-2 py-1 text-xs rounded hover:bg-white dark:hover:bg-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            workTitles: checked
                              ? prev.workTitles.filter((t) => t !== wm.title)
                              : [...prev.workTitles, wm.title],
                          }))
                        }
                      />
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">{wm.code || '—'}</span>
                      <span>{wm.title}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={LabelClass}>Assign Staff (multi-select)</label>
              <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-300 dark:border-slate-700 p-2 space-y-1 bg-slate-50/70 dark:bg-slate-800/50">
                {activeStaff.map((s) => {
                  const checked = form.staffIds.includes(s.id);
                  return (
                    <label key={s.id} className="flex items-center justify-between gap-2 px-2 py-1 text-xs rounded hover:bg-white dark:hover:bg-slate-800 cursor-pointer">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setForm((prev) => ({
                              ...prev,
                              staffIds: checked
                                ? prev.staffIds.filter((id) => id !== s.id)
                                : [...prev.staffIds, s.id],
                            }))
                          }
                        />
                        <span>{s.name}</span>
                      </span>
                      <span className="text-[11px] text-slate-500">{s.trade}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Safety precautions & PPE */}
          {selectedWorkSafety.length > 0 && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                Safety Precautions & Required PPE
              </div>
              {selectedWorkSafety.map((sw) => (
                <div key={sw.title} className="text-xs text-slate-700 dark:text-slate-300">
                  <strong>{sw.title}:</strong> {sw.safetyPrecautions} <span className="text-emerald-700 dark:text-emerald-400">(PPE: {sw.requiredPPE})</span>
                </div>
              ))}
            </div>
          )}

          {/* Availability & Certificate Warnings */}
          {warnings.length > 0 && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4" />
                Assignment Warnings
              </div>
              {warnings.map((msg, idx) => (
                <div key={idx} className="text-xs text-amber-900 dark:text-amber-200">• {msg}</div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LabelClass}>Description</label>
              <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Photo Reference Link (URL)</label>
              <input type="url" value={form.photoLink} onChange={(e) => setForm({ ...form, photoLink: e.target.value })} placeholder="https://..." className={InputClass} />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <PillButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</PillButton>
            <PillButton type="submit" variant="green" disabled={saving || form.workTitles.length === 0}>
              {saving ? 'Saving...' : 'Save Work Allotment'}
            </PillButton>
          </div>
        </form>
      </Modal>

      {/* Progress Update Modal (available to Staff for assigned works too!) */}
      <Modal
        open={Boolean(progressTarget)}
        onClose={() => setProgressTarget(null)}
        title={`Update Progress · ${progressTarget?.coachNumber || ''}`}
      >
        <div className="space-y-4">
          <div>
            <label className={LabelClass}>Status</label>
            <select value={progForm.status} onChange={(e) => setProgForm({ ...progForm, status: e.target.value as WorkRecord['status'] })} className={InputClass}>
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div>
            <label className={LabelClass}>Completion ({progForm.percentComplete}%)</label>
            <input type="range" min={0} max={100} value={progForm.percentComplete} onChange={(e) => setProgForm({ ...progForm, percentComplete: Number(e.target.value) })} className="w-full accent-emerald-600" />
          </div>
          <div>
            <label className={LabelClass}>Remarks</label>
            <textarea rows={2} value={progForm.remarks} onChange={(e) => setProgForm({ ...progForm, remarks: e.target.value })} className={InputClass} />
          </div>
          <div className="flex justify-end gap-3">
            <PillButton variant="secondary" onClick={() => setProgressTarget(null)}>Cancel</PillButton>
            <PillButton
              variant="green"
              onClick={async () => {
                if (progressTarget) {
                  await updateWorkProgress(progressTarget, progForm.status, progForm.percentComplete, progForm.remarks);
                  setProgressTarget(null);
                }
              }}
            >
              Save Progress
            </PillButton>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(archiveTarget)}
        title="Archive Work Allotment"
        message={`Archive work entry for coach ${archiveTarget?.coachNumber}?`}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={async () => {
          if (archiveTarget) {
            await archiveRecord('works', archiveTarget.id, `work ${archiveTarget.coachNumber}`);
            setArchiveTarget(null);
          }
        }}
      />
    </div>
  );
};
