import React, { useMemo, useState } from 'react';
import { Archive, Edit3, ExternalLink, FileText, Plus, Wrench } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import {
  DOC_CATEGORIES,
  DocumentRecord,
  ModCoachStatus,
  ModificationRecord,
} from '../../types/cbr';
import { formatDateDDMMYYYY, getTodayIST, isValidSafeUrl } from '../../lib/date';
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

export const ModificationsView: React.FC = () => {
  const { profile } = useAuth();
  const { modifications, coaches, settings, saveModification, archiveRecord } = useShopData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ModificationRecord | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ModificationRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    instructionNumber: '',
    date: getTodayIST(),
    subject: '',
    source: 'RDSO' as ModificationRecord['source'],
    coachTypes: [] as string[],
    coachStatuses: [] as ModCoachStatus[],
    description: '',
    attachmentUrl: '',
    remarks: '',
  });
  const [newCoachNo, setNewCoachNo] = useState('');

  const openCreate = () => {
    setEditing(null);
    setForm({
      instructionNumber: '',
      date: getTodayIST(),
      subject: '',
      source: 'RDSO',
      coachTypes: [],
      coachStatuses: [],
      description: '',
      attachmentUrl: '',
      remarks: '',
    });
    setModalOpen(true);
  };

  const openEdit = (m: ModificationRecord) => {
    setEditing(m);
    setForm({
      instructionNumber: m.instructionNumber,
      date: m.date,
      subject: m.subject,
      source: m.source,
      coachTypes: m.coachTypes || [],
      coachStatuses: m.coachStatuses || [],
      description: m.description || '',
      attachmentUrl: m.attachmentUrl || '',
      remarks: m.remarks || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveModification({ id: editing?.id, ...form });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const compliance = useMemo(() => {
    let total = 0, done = 0, pending = 0;
    modifications.forEach((m) => {
      m.coachStatuses.forEach((cs) => {
        total++;
        if (cs.status === 'Completed') done++;
        else pending++;
      });
    });
    return { total, done, pending, pct: total ? Math.round((done / total) * 100) : 0 };
  }, [modifications]);

  const columns: DataColumn<ModificationRecord>[] = [
    {
      key: 'instructionNumber',
      label: 'Instruction No',
      render: (r) => <span className="font-mono font-bold text-teal-700 dark:text-teal-400">{r.instructionNumber}</span>,
      exportValue: (r) => r.instructionNumber,
    },
    {
      key: 'date',
      label: 'Date',
      render: (r) => <span className="font-mono text-xs">{formatDateDDMMYYYY(r.date)}</span>,
      exportValue: (r) => formatDateDDMMYYYY(r.date),
      sortValue: (r) => r.date,
    },
    {
      key: 'source',
      label: 'Source',
      filterOptions: ['RCF', 'RDSO', 'HQ', 'Other'],
      render: (r) => <span className="font-semibold text-xs">{r.source}</span>,
      exportValue: (r) => r.source,
    },
    {
      key: 'subject',
      label: 'Subject',
      render: (r) => <span className="max-w-[260px] truncate block text-xs">{r.subject}</span>,
      exportValue: (r) => r.subject,
    },
    {
      key: 'compliance',
      label: 'Coach Compliance',
      align: 'right',
      render: (r) => {
        const done = r.coachStatuses.filter((c) => c.status === 'Completed').length;
        return <span className="font-mono font-bold text-xs tabular-nums">{done} / {r.coachStatuses.length}</span>;
      },
      exportValue: (r) => `${r.coachStatuses.filter((c) => c.status === 'Completed').length}/${r.coachStatuses.length}`,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => {
        const done = r.coachStatuses.every((c) => c.status === 'Completed');
        return <StatusBadge status={r.coachStatuses.length === 0 ? 'Not Started' : done ? 'Completed' : 'Pending'} />;
      },
      exportValue: (r) => (r.coachStatuses.every((c) => c.status === 'Completed') ? 'Completed' : 'Pending'),
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          {isValidSafeUrl(r.attachmentUrl) && (
            <a href={r.attachmentUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg text-teal-600 hover:bg-teal-50 dark:text-teal-400" title="Open attachment link">
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          <button type="button" onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50" title="Edit"><Edit3 className="w-4 h-4" /></button>
          <button type="button" onClick={() => setArchiveTarget(r)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50" title="Archive"><Archive className="w-4 h-4" /></button>
        </div>
      ),
      exportValue: () => '',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Wrench className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            Modifications
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            RCF, RDSO, and HQ technical modification instructions with per-coach compliance status.
          </p>
        </div>
        <PillButton variant="teal" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          New Modification
        </PillButton>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Instructions', val: modifications.length, cls: 'glossy-surface-teal' },
          { label: 'Compliance Rate', val: `${compliance.pct}%`, cls: 'glossy-surface-green' },
          { label: 'Completed Coaches', val: compliance.done, cls: 'glossy-surface-blue' },
          { label: 'Pending Coaches', val: compliance.pending, cls: 'glossy-surface-gold' },
        ].map((s) => (
          <GlossyCard key={s.label} className={`${s.cls} text-white p-3.5 border-white/25`}>
            <div className="text-xs text-white/85 font-semibold">{s.label}</div>
            <div className="text-2xl font-extrabold font-mono tabular-nums mt-0.5">{s.val}</div>
          </GlossyCard>
        ))}
      </div>

      <DataTable title="Modification Instructions" fileName="CBR_Modifications" data={modifications} columns={columns} preparer={profile?.displayName} onRowClick={openEdit} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${editing.instructionNumber}` : 'New Modification Instruction'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={LabelClass}>Instruction No *</label>
              <input type="text" required value={form.instructionNumber} onChange={(e) => setForm({ ...form, instructionNumber: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Date *</label>
              <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Source</label>
              <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as ModificationRecord['source'] })} className={InputClass}>
                <option value="RCF">RCF</option>
                <option value="RDSO">RDSO</option>
                <option value="HQ">HQ</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className={LabelClass}>Subject *</label>
            <input type="text" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={InputClass} />
          </div>
          <div>
            <label className={LabelClass}>Applicable Coach Types</label>
            <div className="flex flex-wrap gap-2">
              {settings.coachTypes.map((ct) => {
                const active = form.coachTypes.includes(ct);
                return (
                  <button
                    key={ct}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        coachTypes: active ? prev.coachTypes.filter((x) => x !== ct) : [...prev.coachTypes, ct],
                      }))
                    }
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${active ? 'bg-teal-600 text-white border-teal-600' : 'border-slate-300 dark:border-slate-700'}`}
                  >
                    {ct}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Coach compliance list */}
          <div>
            <label className={LabelClass}>Per-Coach Implementation Status</label>
            <div className="flex gap-2 mb-2">
              <select value={newCoachNo} onChange={(e) => setNewCoachNo(e.target.value)} className={InputClass}>
                <option value="">Select coach to add...</option>
                {coaches.map((c) => <option key={c.id} value={c.coachNumber}>{c.coachNumber}</option>)}
              </select>
              <PillButton
                type="button"
                variant="teal"
                size="sm"
                onClick={() => {
                  if (!newCoachNo || form.coachStatuses.some((c) => c.coachNumber === newCoachNo)) return;
                  setForm((prev) => ({
                    ...prev,
                    coachStatuses: [...prev.coachStatuses, { coachNumber: newCoachNo, status: 'Pending', completionDate: '' }],
                  }));
                  setNewCoachNo('');
                }}
              >
                Add Coach
              </PillButton>
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {form.coachStatuses.map((cs, idx) => (
                <div key={cs.coachNumber} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                  <span className="font-mono font-bold">{cs.coachNumber}</span>
                  <select
                    value={cs.status}
                    onChange={(e) => {
                      const next = [...form.coachStatuses];
                      next[idx] = { ...cs, status: e.target.value as ModCoachStatus['status'] };
                      setForm({ ...form, coachStatuses: next });
                    }}
                    className={InputClass}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                  <input
                    type="date"
                    value={cs.completionDate || ''}
                    onChange={(e) => {
                      const next = [...form.coachStatuses];
                      next[idx] = { ...cs, completionDate: e.target.value };
                      setForm({ ...form, coachStatuses: next });
                    }}
                    className={InputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, coachStatuses: prev.coachStatuses.filter((_, i) => i !== idx) }))}
                    className="text-red-600 font-semibold text-right hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LabelClass}>Attachment Document Link (URL)</label>
              <input type="url" value={form.attachmentUrl} onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })} placeholder="https://..." className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Remarks</label>
              <input type="text" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className={InputClass} />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <PillButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</PillButton>
            <PillButton type="submit" variant="teal" disabled={saving}>{saving ? 'Saving...' : 'Save Modification'}</PillButton>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(archiveTarget)}
        title="Archive Modification"
        message={`Archive modification ${archiveTarget?.instructionNumber}?`}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={async () => {
          if (archiveTarget) {
            await archiveRecord('modifications', archiveTarget.id, `modification ${archiveTarget.instructionNumber}`);
            setArchiveTarget(null);
          }
        }}
      />
    </div>
  );
};

export const DocumentsView: React.FC = () => {
  const { profile } = useAuth();
  const { documents, coaches, saveDocument, archiveRecord } = useShopData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentRecord | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<DocumentRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    letterNumber: '',
    date: getTodayIST(),
    subject: '',
    department: '',
    category: DOC_CATEGORIES[0] as string,
    coachNumber: '',
    plNumber: '',
    fileUrl: '',
    fileType: 'PDF' as 'PDF' | 'Word' | 'Excel' | 'Link',
    status: 'Pending' as DocumentRecord['status'],
    remarks: '',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      letterNumber: '',
      date: getTodayIST(),
      subject: '',
      department: '',
      category: DOC_CATEGORIES[0],
      coachNumber: '',
      plNumber: '',
      fileUrl: '',
      fileType: 'PDF',
      status: 'Pending',
      remarks: '',
    });
    setModalOpen(true);
  };

  const openEdit = (d: DocumentRecord) => {
    setEditing(d);
    setForm({
      letterNumber: d.letterNumber,
      date: d.date,
      subject: d.subject,
      department: d.department || '',
      category: d.category,
      coachNumber: d.coachNumber || '',
      plNumber: d.plNumber || '',
      fileUrl: d.fileUrl || '',
      fileType: d.fileType || 'PDF',
      status: d.status,
      remarks: d.remarks || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveDocument({ id: editing?.id, ...form });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns: DataColumn<DocumentRecord>[] = [
    {
      key: 'letterNumber',
      label: 'Letter No',
      render: (r) => <span className="font-mono font-bold text-indigo-700 dark:text-indigo-400">{r.letterNumber}</span>,
      exportValue: (r) => r.letterNumber,
    },
    {
      key: 'date',
      label: 'Date',
      render: (r) => <span className="font-mono text-xs">{formatDateDDMMYYYY(r.date)}</span>,
      exportValue: (r) => formatDateDDMMYYYY(r.date),
      sortValue: (r) => r.date,
    },
    {
      key: 'category',
      label: 'Category',
      filterOptions: [...DOC_CATEGORIES],
      render: (r) => <span className="text-xs font-semibold">{r.category}</span>,
      exportValue: (r) => r.category,
    },
    {
      key: 'subject',
      label: 'Subject',
      render: (r) => <span className="max-w-[260px] truncate block text-xs">{r.subject}</span>,
      exportValue: (r) => r.subject,
    },
    {
      key: 'coachNumber',
      label: 'Coach / PL',
      render: (r) => <span className="font-mono text-xs">{r.coachNumber || r.plNumber || '—'}</span>,
      exportValue: (r) => `${r.coachNumber || ''} ${r.plNumber || ''}`.trim(),
    },
    {
      key: 'fileType',
      label: 'Type',
      render: (r) => <span className="text-xs">{r.fileType || 'Link'}</span>,
      exportValue: (r) => r.fileType || 'Link',
    },
    {
      key: 'status',
      label: 'Status',
      filterOptions: ['Pending', 'Action Taken', 'Closed'],
      render: (r) => <StatusBadge status={r.status} />,
      exportValue: (r) => r.status,
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          {isValidSafeUrl(r.fileUrl) && (
            <a href={r.fileUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50" title="Open link">
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          <button type="button" onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50" title="Edit"><Edit3 className="w-4 h-4" /></button>
          <button type="button" onClick={() => setArchiveTarget(r)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50" title="Archive"><Archive className="w-4 h-4" /></button>
        </div>
      ),
      exportValue: () => '',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Documents & Letters
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Save document links (Google Drive / E-office URLs) until Firebase Storage is enabled on the plan.
          </p>
        </div>
        <PillButton variant="indigo" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Add Letter / Doc
        </PillButton>
      </div>

      <DataTable
        title="Documents & Letters Register"
        fileName="CBR_Documents"
        data={documents}
        columns={columns}
        preparer={profile?.displayName}
        searchPlaceholder="Search letter no, subject, dept, coach, PL..."
        onRowClick={openEdit}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${editing.letterNumber}` : 'Add Document / Letter'} wide>
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={LabelClass}>Letter Number *</label>
              <input type="text" required value={form.letterNumber} onChange={(e) => setForm({ ...form, letterNumber: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Date *</label>
              <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={InputClass}>
                {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={LabelClass}>Subject *</label>
            <input type="text" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={InputClass} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={LabelClass}>Department</label>
              <input type="text" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Coach Number</label>
              <select value={form.coachNumber} onChange={(e) => setForm({ ...form, coachNumber: e.target.value })} className={InputClass}>
                <option value="">None</option>
                {coaches.map((c) => <option key={c.id} value={c.coachNumber}>{c.coachNumber}</option>)}
              </select>
            </div>
            <div>
              <label className={LabelClass}>PL Number</label>
              <input type="text" value={form.plNumber} onChange={(e) => setForm({ ...form, plNumber: e.target.value })} className={InputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className={LabelClass}>Document Link (URL)</label>
              <input type="url" value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} placeholder="https://drive.google.com/..." className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>File Type</label>
              <select value={form.fileType} onChange={(e) => setForm({ ...form, fileType: e.target.value as 'PDF' | 'Word' | 'Excel' | 'Link' })} className={InputClass}>
                <option value="PDF">PDF</option>
                <option value="Word">Word</option>
                <option value="Excel">Excel</option>
                <option value="Link">Link</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LabelClass}>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as DocumentRecord['status'] })} className={InputClass}>
                <option value="Pending">Pending</option>
                <option value="Action Taken">Action Taken</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
            <div>
              <label className={LabelClass}>Remarks</label>
              <input type="text" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className={InputClass} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <PillButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</PillButton>
            <PillButton type="submit" variant="indigo" disabled={saving}>{saving ? 'Saving...' : 'Save Document'}</PillButton>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(archiveTarget)}
        title="Archive Document"
        message={`Archive letter ${archiveTarget?.letterNumber}?`}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={async () => {
          if (archiveTarget) {
            await archiveRecord('documents', archiveTarget.id, `letter ${archiveTarget.letterNumber}`);
            setArchiveTarget(null);
          }
        }}
      />
    </div>
  );
};
