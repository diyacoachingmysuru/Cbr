import React, { useMemo, useState } from 'react';
import { Archive, Edit3, Plus, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import { SAFETY_RECORD_TYPES, SafetyRecord, SafetyRecordType } from '../../types/cbr';
import { formatDateDDMMYYYY, getTodayIST } from '../../lib/date';
import { DataColumn, DataTable } from '../ui/DataTable';
import {
  ConfirmModal,
  InputClass,
  LabelClass,
  Modal,
  PillButton,
  StatusBadge,
} from '../ui/Primitives';

export const SafetyQualityView: React.FC = () => {
  const { effectiveRole, profile } = useAuth();
  const { safety, saveSafety, archiveRecord } = useShopData();

  const canEdit = effectiveRole !== 'Staff';
  const [typeTab, setTypeTab] = useState<'ALL' | SafetyRecordType>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SafetyRecord | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<SafetyRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    recordType: 'PPE Issue' as SafetyRecordType,
    date: getTodayIST(),
    title: '',
    referenceNo: '',
    personOrArea: '',
    actionItem: '',
    targetDate: '',
    status: 'Open' as SafetyRecord['status'],
    severity: 'Medium' as SafetyRecord['severity'],
    remarks: '',
  });

  const filtered = useMemo(
    () => (typeTab === 'ALL' ? safety : safety.filter((s) => s.recordType === typeTab)),
    [safety, typeTab],
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      recordType: typeTab === 'ALL' ? 'PPE Issue' : typeTab,
      date: getTodayIST(),
      title: '',
      referenceNo: '',
      personOrArea: '',
      actionItem: '',
      targetDate: '',
      status: 'Open',
      severity: 'Medium',
      remarks: '',
    });
    setModalOpen(true);
  };

  const openEdit = (r: SafetyRecord) => {
    setEditing(r);
    setForm({
      recordType: r.recordType,
      date: r.date,
      title: r.title,
      referenceNo: r.referenceNo || '',
      personOrArea: r.personOrArea || '',
      actionItem: r.actionItem || '',
      targetDate: r.targetDate || '',
      status: r.status,
      severity: r.severity,
      remarks: r.remarks || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSafety({ id: editing?.id, ...form });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns: DataColumn<SafetyRecord>[] = [
    { key: 'date', label: 'Date', render: (r) => <span className="font-mono text-xs">{formatDateDDMMYYYY(r.date)}</span>, exportValue: (r) => formatDateDDMMYYYY(r.date), sortValue: (r) => r.date },
    { key: 'recordType', label: 'Register', filterOptions: [...SAFETY_RECORD_TYPES], render: (r) => <span className="text-xs font-semibold">{r.recordType}</span>, exportValue: (r) => r.recordType },
    { key: 'title', label: 'Description', render: (r) => <span className="max-w-[260px] truncate block text-xs font-medium">{r.title}</span>, exportValue: (r) => r.title },
    { key: 'personOrArea', label: 'Squad / Area', render: (r) => <span className="text-xs">{r.personOrArea || '—'}</span>, exportValue: (r) => r.personOrArea || '' },
    { key: 'severity', label: 'Severity', filterOptions: ['Low', 'Medium', 'High', 'Critical'], render: (r) => <StatusBadge status={r.severity} />, exportValue: (r) => r.severity },
    { key: 'status', label: 'Status', filterOptions: ['Open', 'In Progress', 'Closed', 'Completed'], render: (r) => <StatusBadge status={r.status} />, exportValue: (r) => r.status },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) =>
        canEdit ? (
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"><Edit3 className="w-4 h-4" /></button>
            <button type="button" onClick={() => setArchiveTarget(r)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"><Archive className="w-4 h-4" /></button>
          </div>
        ) : null,
      exportValue: () => '',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-400" />
            Safety & Quality
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            PPE issue, safety meetings, accidents/near-miss, first aid box checks, NCRs, and DS-8 scrap disposal.
          </p>
        </div>
        {canEdit && (
          <PillButton variant="danger" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Add Entry
          </PillButton>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['ALL', ...SAFETY_RECORD_TYPES] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeTab(t)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              typeTab === t
                ? 'glossy-surface-red text-white border-transparent'
                : 'bg-white/80 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {t === 'ALL' ? 'All Registers' : t}
          </button>
        ))}
      </div>

      <DataTable title="Safety & Quality Register" fileName="CBR_Safety_Quality" data={filtered} columns={columns} preparer={profile?.displayName} onRowClick={canEdit ? openEdit : undefined} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Safety & Quality Record' : 'New Safety & Quality Record'} wide>
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={LabelClass}>Register Type</label>
              <select value={form.recordType} onChange={(e) => setForm({ ...form, recordType: e.target.value as SafetyRecordType })} className={InputClass}>
                {SAFETY_RECORD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div><label className={LabelClass}>Date *</label><input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>Reference No</label><input type="text" value={form.referenceNo} onChange={(e) => setForm({ ...form, referenceNo: e.target.value })} className={InputClass} /></div>
          </div>
          <div><label className={LabelClass}>Title / Description *</label><input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={InputClass} /></div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label className={LabelClass}>Person / Squad / Area</label><input type="text" value={form.personOrArea} onChange={(e) => setForm({ ...form, personOrArea: e.target.value })} className={InputClass} /></div>
            <div>
              <label className={LabelClass}>Severity</label>
              <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as SafetyRecord['severity'] })} className={InputClass}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label className={LabelClass}>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as SafetyRecord['status'] })} className={InputClass}>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={LabelClass}>Corrective Action Item</label><input type="text" value={form.actionItem} onChange={(e) => setForm({ ...form, actionItem: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>Target Date</label><input type="date" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} className={InputClass} /></div>
          </div>
          <div><label className={LabelClass}>Remarks</label><textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className={InputClass} /></div>
          <div className="flex justify-end gap-3">
            <PillButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</PillButton>
            <PillButton type="submit" variant="danger" disabled={saving}>{saving ? 'Saving...' : 'Save Record'}</PillButton>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(archiveTarget)}
        title="Archive Safety Record"
        message={`Archive "${archiveTarget?.title}"?`}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={async () => {
          if (archiveTarget) {
            await archiveRecord('safety', archiveTarget.id, archiveTarget.title);
            setArchiveTarget(null);
          }
        }}
      />
    </div>
  );
};
