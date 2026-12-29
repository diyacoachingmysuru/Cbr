import React, { useMemo, useState } from 'react';
import { Archive, Edit3, History, Plus, TrainFront } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import {
  COACH_CATEGORIES,
  COACH_STAGES,
  CoachCategory,
  CoachRecord,
  CoachStage,
} from '../../types/cbr';
import { formatDateDDMMYYYY, formatDateTimeIST, getCoachAgeingDays, getTodayIST } from '../../lib/date';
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

interface CoachPositionViewProps {
  selectedDate: string;
  initialCoachNo?: string;
  onClearInitial?: () => void;
}

export const CoachPositionView: React.FC<CoachPositionViewProps> = ({
  selectedDate,
  initialCoachNo,
  onClearInitial,
}) => {
  const { effectiveRole, profile } = useAuth();
  const {
    coaches,
    works,
    indents,
    modifications,
    documents,
    auditLogs,
    supervisors,
    settings,
    saveCoach,
    archiveRecord,
  } = useShopData();

  const canEdit = effectiveRole !== 'Staff';
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CoachRecord | null>(null);
  const [historyCoachNo, setHistoryCoachNo] = useState<string | null>(initialCoachNo || null);
  const [archiveTarget, setArchiveTarget] = useState<CoachRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  React.useEffect(() => {
    if (initialCoachNo) {
      setHistoryCoachNo(initialCoachNo);
      onClearInitial?.();
    }
  }, [initialCoachNo, onClearInitial]);

  const emptyForm = {
    coachNumber: '',
    coachType: settings.coachTypes[0] || 'LWSCN',
    acType: 'Non-AC' as 'AC' | 'Non-AC',
    programme: settings.programmes[0] || 'POH',
    category: 'Incoming' as CoachCategory,
    incomingDate: getTodayIST(),
    plannedLoweringDate: '',
    liftingDate: '',
    loweringDate: '',
    dispatchDate: '',
    stage: 'Components received' as CoachStage,
    percentComplete: 0,
    supervisorId: supervisors[0]?.id || '',
    conversionDetails: '',
    ineffectiveReason: '',
    remarks: '',
    isOpen: true,
  };

  const [form, setForm] = useState(emptyForm);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (c: CoachRecord) => {
    setEditing(c);
    setForm({
      coachNumber: c.coachNumber,
      coachType: c.coachType,
      acType: c.acType,
      programme: c.programme,
      category: c.category,
      incomingDate: c.incomingDate,
      plannedLoweringDate: c.plannedLoweringDate || '',
      liftingDate: c.liftingDate || '',
      loweringDate: c.loweringDate || '',
      dispatchDate: c.dispatchDate || '',
      stage: c.stage,
      percentComplete: c.percentComplete,
      supervisorId: c.supervisorId || '',
      conversionDetails: c.conversionDetails || '',
      ineffectiveReason: c.ineffectiveReason || '',
      remarks: c.remarks || '',
      isOpen: c.isOpen,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.coachNumber.trim()) {
      setFormError('Coach number is required.');
      return;
    }
    if (form.liftingDate && form.liftingDate < form.incomingDate) {
      setFormError('Lifting date cannot precede incoming date.');
      return;
    }
    if (form.loweringDate && form.liftingDate && form.loweringDate < form.liftingDate) {
      setFormError('Lowering date cannot precede lifting date.');
      return;
    }
    if (form.dispatchDate && form.loweringDate && form.dispatchDate < form.loweringDate) {
      setFormError('Dispatch date cannot precede lowering date.');
      return;
    }
    setSaving(true);
    try {
      const sup = supervisors.find((s) => s.id === form.supervisorId);
      await saveCoach({
        id: editing?.id,
        ...form,
        supervisorName: sup?.name || '',
        percentComplete: Number(form.percentComplete),
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save coach.');
    } finally {
      setSaving(false);
    }
  };

  const summary = useMemo(() => {
    const open = coaches.filter((c) => c.isOpen);
    return {
      total: coaches.length,
      open: open.length,
      ac: open.filter((c) => c.acType === 'AC').length,
      nonAc: open.filter((c) => c.acType === 'Non-AC').length,
      overdue: open.filter((c) => getCoachAgeingDays(c.incomingDate, c.dispatchDate, selectedDate) > settings.alertLimits.coachAgeingDays).length,
    };
  }, [coaches, selectedDate, settings.alertLimits.coachAgeingDays]);

  const columns: DataColumn<CoachRecord>[] = [
    {
      key: 'coachNumber',
      label: 'Coach No',
      render: (r) => <span className="font-mono font-bold text-blue-700 dark:text-blue-400">{r.coachNumber}</span>,
      exportValue: (r) => r.coachNumber,
    },
    {
      key: 'coachType',
      label: 'Type',
      filterOptions: settings.coachTypes,
      render: (r) => r.coachType,
      exportValue: (r) => r.coachType,
    },
    {
      key: 'acType',
      label: 'AC / Non-AC',
      filterOptions: ['AC', 'Non-AC'],
      render: (r) => r.acType,
      exportValue: (r) => r.acType,
    },
    {
      key: 'programme',
      label: 'Programme',
      filterOptions: settings.programmes,
      render: (r) => r.programme,
      exportValue: (r) => r.programme,
    },
    {
      key: 'incomingDate',
      label: 'Incoming',
      render: (r) => <span className="font-mono tabular-nums">{formatDateDDMMYYYY(r.incomingDate)}</span>,
      exportValue: (r) => formatDateDDMMYYYY(r.incomingDate),
      sortValue: (r) => r.incomingDate,
    },
    {
      key: 'liftingDate',
      label: 'Lifting',
      defaultHidden: true,
      render: (r) => <span className="font-mono tabular-nums">{formatDateDDMMYYYY(r.liftingDate)}</span>,
      exportValue: (r) => formatDateDDMMYYYY(r.liftingDate),
    },
    {
      key: 'loweringDate',
      label: 'Lowering',
      render: (r) => <span className="font-mono tabular-nums">{formatDateDDMMYYYY(r.loweringDate)}</span>,
      exportValue: (r) => formatDateDDMMYYYY(r.loweringDate),
    },
    {
      key: 'stage',
      label: 'Stage',
      filterOptions: COACH_STAGES,
      render: (r) => <StatusBadge status={r.stage} />,
      exportValue: (r) => r.stage,
    },
    {
      key: 'percentComplete',
      label: '% Done',
      align: 'right',
      render: (r) => <span className="font-mono tabular-nums">{r.percentComplete}%</span>,
      exportValue: (r) => r.percentComplete,
      sortValue: (r) => r.percentComplete,
    },
    {
      key: 'ageing',
      label: 'Age (d)',
      align: 'right',
      render: (r) => {
        const age = getCoachAgeingDays(r.incomingDate, r.dispatchDate, selectedDate);
        return (
          <span className={`font-mono font-bold tabular-nums ${r.isOpen && age > settings.alertLimits.coachAgeingDays ? 'text-red-600 dark:text-red-400' : ''}`}>
            {age}
          </span>
        );
      },
      exportValue: (r) => getCoachAgeingDays(r.incomingDate, r.dispatchDate, selectedDate),
      sortValue: (r) => getCoachAgeingDays(r.incomingDate, r.dispatchDate, selectedDate),
    },
    {
      key: 'supervisorName',
      label: 'Supervisor',
      render: (r) => r.supervisorName || '—',
      exportValue: (r) => r.supervisorName || '—',
    },
    {
      key: 'status',
      label: 'Visit Status',
      filterOptions: ['In Shop', 'Dispatched'],
      render: (r) => <StatusBadge status={r.isOpen ? 'In Shop' : 'Completed'} />,
      exportValue: (r) => (r.isOpen ? 'In Shop' : 'Dispatched'),
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setHistoryCoachNo(r.coachNumber)}
            title="Coach history"
            className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
          >
            <History className="w-4 h-4" />
          </button>
          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => openEdit(r)}
                title="Edit coach"
                className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setArchiveTarget(r)}
                title="Archive coach"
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

  // Coach History aggregation
  const historyData = useMemo(() => {
    if (!historyCoachNo) return null;
    const visits = coaches.filter((c) => c.coachNumber === historyCoachNo);
    const coachWorks = works.filter((w) => w.coachNumber === historyCoachNo);
    const coachIndents = indents.filter((i) => i.coachNumber === historyCoachNo);
    const coachMods = modifications.filter((m) =>
      m.coachStatuses.some((cs) => cs.coachNumber === historyCoachNo),
    );
    const coachDocs = documents.filter((d) => d.coachNumber === historyCoachNo);
    const visitIds = new Set(visits.map((v) => v.id));
    const logs = auditLogs.filter((l) => visitIds.has(l.entityId) || l.summary.includes(historyCoachNo));
    return { visits, coachWorks, coachIndents, coachMods, coachDocs, logs };
  }, [historyCoachNo, coaches, works, indents, modifications, documents, auditLogs]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <TrainFront className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            Coach Position
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Active visits, stage progress, ageing (stops at dispatch), and complete coach history.
          </p>
        </div>
        {canEdit && (
          <PillButton variant="blue" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Add Coach Visit
          </PillButton>
        )}
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total Records', val: summary.total, cls: 'glossy-surface-blue' },
          { label: 'In Shop (Open)', val: summary.open, cls: 'glossy-surface-indigo' },
          { label: 'AC Coaches', val: summary.ac, cls: 'glossy-surface-teal' },
          { label: 'Non-AC Coaches', val: summary.nonAc, cls: 'glossy-surface-purple' },
          { label: 'Ageing Overdue', val: summary.overdue, cls: 'glossy-surface-red' },
        ].map((s) => (
          <GlossyCard key={s.label} className={`${s.cls} text-white p-3.5 border-white/25`}>
            <div className="text-xs text-white/85 font-semibold">{s.label}</div>
            <div className="text-2xl font-extrabold font-mono tabular-nums mt-0.5">{s.val}</div>
          </GlossyCard>
        ))}
      </div>

      <DataTable
        title="Coach Position Register"
        fileName="CBR_Coach_Position"
        data={coaches}
        columns={columns}
        preparer={profile?.displayName}
        searchPlaceholder="Search coach number, type, supervisor..."
        onRowClick={(r) => setHistoryCoachNo(r.coachNumber)}
      />

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Coach ${editing.coachNumber}` : 'Add New Coach Visit'}
        subtitle="Transactional guard prevents duplicate open visits for the same coach number."
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className={LabelClass}>Coach Number *</label>
              <input
                type="text"
                required
                value={form.coachNumber}
                onChange={(e) => setForm({ ...form, coachNumber: e.target.value.toUpperCase() })}
                placeholder="e.g. SWR-21450"
                className={InputClass}
              />
            </div>
            <div>
              <label className={LabelClass}>Coach Type</label>
              <select value={form.coachType} onChange={(e) => setForm({ ...form, coachType: e.target.value })} className={InputClass}>
                {settings.coachTypes.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={LabelClass}>AC / Non-AC</label>
              <select value={form.acType} onChange={(e) => setForm({ ...form, acType: e.target.value as 'AC' | 'Non-AC' })} className={InputClass}>
                <option value="AC">AC</option>
                <option value="Non-AC">Non-AC</option>
              </select>
            </div>
            <div>
              <label className={LabelClass}>Programme</label>
              <select value={form.programme} onChange={(e) => setForm({ ...form, programme: e.target.value })} className={InputClass}>
                {settings.programmes.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className={LabelClass}>Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CoachCategory })} className={InputClass}>
                {COACH_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={LabelClass}>Supervisor</label>
              <select value={form.supervisorId} onChange={(e) => setForm({ ...form, supervisorId: e.target.value })} className={InputClass}>
                <option value="">Unassigned</option>
                {supervisors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className={LabelClass}>Incoming Date *</label>
              <input type="date" required value={form.incomingDate} onChange={(e) => setForm({ ...form, incomingDate: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Planned Lowering Date</label>
              <input type="date" value={form.plannedLoweringDate} onChange={(e) => setForm({ ...form, plannedLoweringDate: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Lifting Date</label>
              <input type="date" value={form.liftingDate} onChange={(e) => setForm({ ...form, liftingDate: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Lowering Date</label>
              <input type="date" value={form.loweringDate} onChange={(e) => setForm({ ...form, loweringDate: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Dispatch Date (closes visit)</label>
              <input type="date" value={form.dispatchDate} onChange={(e) => setForm({ ...form, dispatchDate: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Stage</label>
              <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value as CoachStage })} className={InputClass}>
                {COACH_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>
            <div>
              <label className={LabelClass}>Percent Complete ({form.percentComplete}%)</label>
              <input type="range" min={0} max={100} value={form.percentComplete} onChange={(e) => setForm({ ...form, percentComplete: Number(e.target.value) })} className="w-full mt-2 accent-blue-600" />
            </div>
          </div>

          {form.programme === 'Conversion' && (
            <div>
              <label className={LabelClass}>Conversion Details</label>
              <input type="text" value={form.conversionDetails} onChange={(e) => setForm({ ...form, conversionDetails: e.target.value })} className={InputClass} />
            </div>
          )}
          {form.category === 'Ineffective' && (
            <div>
              <label className={LabelClass}>Ineffective Reason</label>
              <input type="text" value={form.ineffectiveReason} onChange={(e) => setForm({ ...form, ineffectiveReason: e.target.value })} className={InputClass} />
            </div>
          )}
          <div>
            <label className={LabelClass}>Remarks</label>
            <textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className={InputClass} />
          </div>

          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/60 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <PillButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</PillButton>
            <PillButton type="submit" variant="blue" disabled={saving}>{saving ? 'Saving...' : 'Save Coach'}</PillButton>
          </div>
        </form>
      </Modal>

      {/* Coach History Drawer Modal */}
      <Modal
        open={Boolean(historyCoachNo)}
        onClose={() => setHistoryCoachNo(null)}
        title={`Coach History · ${historyCoachNo || ''}`}
        subtitle="Unified lifecycle view: visits, allotted works, material indents, modifications, letters & audit trail."
        wide
      >
        {historyData && (
          <div className="space-y-5 text-sm">
            <section>
              <h4 className="font-bold text-slate-900 dark:text-white mb-2">Shop Visits ({historyData.visits.length})</h4>
              <div className="space-y-2">
                {historyData.visits.map((v) => (
                  <div key={v.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 bg-slate-50/60 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold">{v.coachType} ({v.acType}) · {v.programme} · {v.category}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 font-mono">
                        In: {formatDateDDMMYYYY(v.incomingDate)} · Lift: {formatDateDDMMYYYY(v.liftingDate)} · Lower: {formatDateDDMMYYYY(v.loweringDate)} · Dispatch: {formatDateDDMMYYYY(v.dispatchDate)}
                      </div>
                    </div>
                    <StatusBadge status={v.stage} />
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h4 className="font-bold text-slate-900 dark:text-white mb-2">Allotted Works ({historyData.coachWorks.length})</h4>
              {historyData.coachWorks.length === 0 ? (
                <p className="text-xs text-slate-500">No work allotments linked to this coach.</p>
              ) : (
                <div className="space-y-1.5">
                  {historyData.coachWorks.map((w) => (
                    <div key={w.id} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span><strong className="font-mono">{formatDateDDMMYYYY(w.date)}</strong> · {w.workTitles.join(', ')} ({w.supervisorName})</span>
                      <StatusBadge status={w.status} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h4 className="font-bold text-slate-900 dark:text-white mb-2">Material Indents ({historyData.coachIndents.length})</h4>
              {historyData.coachIndents.length === 0 ? (
                <p className="text-xs text-slate-500">No material indents linked.</p>
              ) : (
                <div className="space-y-1.5">
                  {historyData.coachIndents.map((i) => (
                    <div key={i.id} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span><strong className="font-mono">{i.indentNumber}</strong> · {i.description} (Bal: {i.balance} {i.unit})</span>
                      <StatusBadge status={i.status} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h4 className="font-bold text-slate-900 dark:text-white mb-2">Modifications ({historyData.coachMods.length}) & Letters ({historyData.coachDocs.length})</h4>
              <div className="space-y-1.5 text-xs">
                {historyData.coachMods.map((m) => {
                  const cs = m.coachStatuses.find((x) => x.coachNumber === historyCoachNo);
                  return (
                    <div key={m.id} className="rounded-lg border border-teal-200 dark:border-teal-800 px-3 py-2 flex items-center justify-between gap-2">
                      <span><strong className="font-mono">{m.instructionNumber}</strong> · {m.subject}</span>
                      <StatusBadge status={cs?.status || 'Pending'} />
                    </div>
                  );
                })}
                {historyData.coachDocs.map((d) => (
                  <div key={d.id} className="rounded-lg border border-indigo-200 dark:border-indigo-800 px-3 py-2 flex items-center justify-between gap-2">
                    <span><strong className="font-mono">{d.letterNumber}</strong> · {d.subject}</span>
                    <StatusBadge status={d.status} />
                  </div>
                ))}
                {historyData.coachMods.length === 0 && historyData.coachDocs.length === 0 && (
                  <p className="text-slate-500">No linked modifications or letters.</p>
                )}
              </div>
            </section>

            {historyData.logs.length > 0 && (
              <section>
                <h4 className="font-bold text-slate-900 dark:text-white mb-2">Change History ({historyData.logs.length})</h4>
                <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  {historyData.logs.slice(0, 10).map((l) => (
                    <div key={l.id}>
                      <span className="font-mono">{formatDateTimeIST(l.createdAt)}</span> · <strong>{l.actorName || l.actorEmail}</strong>: {l.summary}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(archiveTarget)}
        title="Archive Coach Record"
        message={`Archive coach ${archiveTarget?.coachNumber}? The record will be preserved in audit history instead of permanently erased.`}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={async () => {
          if (archiveTarget) {
            await archiveRecord('coaches', archiveTarget.id, `coach ${archiveTarget.coachNumber}`);
            setArchiveTarget(null);
          }
        }}
      />
    </div>
  );
};
