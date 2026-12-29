import React, { useMemo, useState } from 'react';
import { Archive, Edit3, Package, Plus, ReceiptText } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import { IndentRecord } from '../../types/cbr';
import { formatDateDDMMYYYY, getTodayIST } from '../../lib/date';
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

export const MaterialView: React.FC = () => {
  const { profile } = useAuth();
  const { indents, coaches, saveIndent, addIndentReceipt, archiveRecord } = useShopData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IndentRecord | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<IndentRecord | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<IndentRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    indentNumber: '',
    indentType: 'S1313' as 'S1313' | 'S1302',
    plNumber: '',
    description: '',
    unit: 'Nos',
    indentQty: 10,
    indentDate: getTodayIST(),
    coachNumber: '',
    approvalStage: 'Initiated',
    poNumber: '',
    remarks: '',
  });

  const [rcpForm, setRcpForm] = useState({
    qty: 1,
    date: getTodayIST(),
    idnNumber: '',
    idnDate: '',
    remarks: '',
  });

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      indentNumber: '',
      indentType: 'S1313',
      plNumber: '',
      description: '',
      unit: 'Nos',
      indentQty: 10,
      indentDate: getTodayIST(),
      coachNumber: '',
      approvalStage: 'Initiated',
      poNumber: '',
      remarks: '',
    });
    setModalOpen(true);
  };

  const openEdit = (ind: IndentRecord) => {
    setEditing(ind);
    setError('');
    setForm({
      indentNumber: ind.indentNumber,
      indentType: ind.indentType,
      plNumber: ind.plNumber,
      description: ind.description,
      unit: ind.unit,
      indentQty: ind.indentQty,
      indentDate: ind.indentDate,
      coachNumber: ind.coachNumber || '',
      approvalStage: ind.approvalStage || 'Initiated',
      poNumber: ind.poNumber || '',
      remarks: ind.remarks || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await saveIndent({
        id: editing?.id,
        ...form,
        indentQty: Number(form.indentQty),
        receipts: editing?.receipts || [],
      });
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save indent.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptTarget) return;
    setSaving(true);
    try {
      await addIndentReceipt(receiptTarget, {
        qty: Number(rcpForm.qty),
        date: rcpForm.date,
        idnNumber: rcpForm.idnNumber.trim(),
        idnDate: rcpForm.idnDate,
        remarks: rcpForm.remarks,
      });
      setReceiptTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const stats = useMemo(() => {
    const pendingIdns = indents.reduce(
      (sum, i) => sum + (i.receipts || []).filter((r) => !r.idnNumber?.trim()).length,
      0,
    );
    return {
      total: indents.length,
      pending: indents.filter((i) => i.status === 'Pending').length,
      partial: indents.filter((i) => i.status === 'Partially Received').length,
      completed: indents.filter((i) => i.status === 'Completed').length,
      pendingIdns,
    };
  }, [indents]);

  const columns: DataColumn<IndentRecord>[] = [
    {
      key: 'indentNumber',
      label: 'Indent No',
      render: (r) => <span className="font-mono font-bold text-orange-700 dark:text-orange-400">{r.indentNumber}</span>,
      exportValue: (r) => r.indentNumber,
    },
    {
      key: 'indentType',
      label: 'Type',
      filterOptions: ['S1313', 'S1302'],
      render: (r) => <span className="font-mono text-xs font-semibold">{r.indentType}</span>,
      exportValue: (r) => r.indentType,
    },
    {
      key: 'plNumber',
      label: 'PL No',
      render: (r) => <span className="font-mono text-xs">{r.plNumber}</span>,
      exportValue: (r) => r.plNumber,
    },
    {
      key: 'description',
      label: 'Description',
      render: (r) => <span className="max-w-[220px] truncate block">{r.description}</span>,
      exportValue: (r) => r.description,
    },
    {
      key: 'coachNumber',
      label: 'Coach',
      render: (r) => <span className="font-mono text-xs">{r.coachNumber || '—'}</span>,
      exportValue: (r) => r.coachNumber || '',
    },
    {
      key: 'indentQty',
      label: 'Qty',
      align: 'right',
      render: (r) => <span className="font-mono tabular-nums">{r.indentQty} {r.unit}</span>,
      exportValue: (r) => `${r.indentQty} ${r.unit}`,
      sortValue: (r) => r.indentQty,
    },
    {
      key: 'totalReceived',
      label: 'Received',
      align: 'right',
      render: (r) => <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{r.totalReceived}</span>,
      exportValue: (r) => r.totalReceived,
      sortValue: (r) => r.totalReceived,
    },
    {
      key: 'balance',
      label: 'Balance',
      align: 'right',
      render: (r) => <span className={`font-mono font-bold tabular-nums ${r.balance > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-600'}`}>{r.balance}</span>,
      exportValue: (r) => r.balance,
      sortValue: (r) => r.balance,
    },
    {
      key: 'indentDate',
      label: 'Indent Date',
      defaultHidden: true,
      render: (r) => <span className="font-mono">{formatDateDDMMYYYY(r.indentDate)}</span>,
      exportValue: (r) => formatDateDDMMYYYY(r.indentDate),
      sortValue: (r) => r.indentDate,
    },
    {
      key: 'status',
      label: 'Status',
      filterOptions: ['Pending', 'Partially Received', 'Completed'],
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
          <button
            type="button"
            onClick={() => {
              setReceiptTarget(r);
              setRcpForm({ qty: Math.max(1, r.balance), date: getTodayIST(), idnNumber: '', idnDate: '', remarks: '' });
            }}
            title="Add receipt / IDN"
            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
          >
            <ReceiptText className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(r)}
            title="Edit indent"
            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setArchiveTarget(r)}
            title="Archive indent"
            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/60"
          >
            <Archive className="w-4 h-4" />
          </button>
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
            <Package className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            Material Management
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Stock (S1313) & Non-stock (S1302) indents, multiple receipts, IDN tracking, and live balances.
          </p>
        </div>
        <PillButton variant="orange" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          New Indent
        </PillButton>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total Indents', val: stats.total, cls: 'glossy-surface-orange' },
          { label: 'Pending', val: stats.pending, cls: 'glossy-surface-gold' },
          { label: 'Partially Received', val: stats.partial, cls: 'glossy-surface-blue' },
          { label: 'Completed', val: stats.completed, cls: 'glossy-surface-green' },
          { label: 'Receipts Missing IDN', val: stats.pendingIdns, cls: 'glossy-surface-red' },
        ].map((s) => (
          <GlossyCard key={s.label} className={`${s.cls} text-white p-3.5 border-white/25`}>
            <div className="text-xs text-white/85 font-semibold">{s.label}</div>
            <div className="text-2xl font-extrabold font-mono tabular-nums mt-0.5">{s.val}</div>
          </GlossyCard>
        ))}
      </div>

      <DataTable
        title="Material Indents & Receipts"
        fileName="CBR_Material_Indents"
        data={indents}
        columns={columns}
        preparer={profile?.displayName}
        searchPlaceholder="Search indent no, PL number, description, coach..."
        onRowClick={(r) => {
          setReceiptTarget(r);
          setRcpForm({ qty: Math.max(1, r.balance), date: getTodayIST(), idnNumber: '', idnDate: '', remarks: '' });
        }}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${editing.indentNumber}` : 'Create Material Indent'} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className={LabelClass}>Indent Number (Unique) *</label>
              <input type="text" required value={form.indentNumber} onChange={(e) => setForm({ ...form, indentNumber: e.target.value.toUpperCase() })} className={InputClass} placeholder="S1313/26-27/450" />
            </div>
            <div>
              <label className={LabelClass}>Indent Type</label>
              <select value={form.indentType} onChange={(e) => setForm({ ...form, indentType: e.target.value as 'S1313' | 'S1302' })} className={InputClass}>
                <option value="S1313">Stock (S1313)</option>
                <option value="S1302">Non-Stock (S1302)</option>
              </select>
            </div>
            <div>
              <label className={LabelClass}>PL Number *</label>
              <input type="text" required value={form.plNumber} onChange={(e) => setForm({ ...form, plNumber: e.target.value })} className={InputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className={LabelClass}>Description *</label>
              <input type="text" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Coach Number</label>
              <select value={form.coachNumber} onChange={(e) => setForm({ ...form, coachNumber: e.target.value })} className={InputClass}>
                <option value="">General Stock</option>
                {coaches.filter((c) => c.isOpen).map((c) => <option key={c.id} value={c.coachNumber}>{c.coachNumber}</option>)}
              </select>
            </div>
            <div>
              <label className={LabelClass}>Indent Qty *</label>
              <input type="number" min={1} required value={form.indentQty} onChange={(e) => setForm({ ...form, indentQty: Number(e.target.value) })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Unit</label>
              <input type="text" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Indent Date *</label>
              <input type="date" required value={form.indentDate} onChange={(e) => setForm({ ...form, indentDate: e.target.value })} className={InputClass} />
            </div>
            <div>
              <label className={LabelClass}>Approval Stage</label>
              <select value={form.approvalStage} onChange={(e) => setForm({ ...form, approvalStage: e.target.value })} className={InputClass}>
                <option value="Initiated">Initiated</option>
                <option value="Accounts Vetting">Accounts Vetting</option>
                <option value="PO Placed">PO Placed</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
            <div>
              <label className={LabelClass}>PO Number</label>
              <input type="text" value={form.poNumber} onChange={(e) => setForm({ ...form, poNumber: e.target.value })} className={InputClass} />
            </div>
          </div>
          <div>
            <label className={LabelClass}>Remarks</label>
            <textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className={InputClass} />
          </div>
          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
          <div className="flex justify-end gap-3">
            <PillButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</PillButton>
            <PillButton type="submit" variant="orange" disabled={saving}>{saving ? 'Saving...' : 'Save Indent'}</PillButton>
          </div>
        </form>
      </Modal>

      {/* Receipt / IDN Modal */}
      <Modal
        open={Boolean(receiptTarget)}
        onClose={() => setReceiptTarget(null)}
        title={`Receipts & IDN · ${receiptTarget?.indentNumber || ''}`}
        subtitle={receiptTarget ? `${receiptTarget.description} · Indent Qty: ${receiptTarget.indentQty} ${receiptTarget.unit} · Balance: ${receiptTarget.balance} ${receiptTarget.unit}` : ''}
        wide
      >
        {receiptTarget && (
          <div className="space-y-5">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
                Recorded Receipts ({receiptTarget.receipts?.length || 0})
              </h4>
              {(!receiptTarget.receipts || receiptTarget.receipts.length === 0) ? (
                <p className="text-xs text-slate-500">No receipts recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {receiptTarget.receipts.map((rc) => (
                    <div key={rc.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs flex flex-wrap justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold">{rc.qty} {receiptTarget.unit}</span> received on <span className="font-mono">{formatDateDDMMYYYY(rc.date)}</span>
                        {rc.remarks && <span className="text-slate-500"> · {rc.remarks}</span>}
                      </div>
                      <div>
                        {rc.idnNumber ? (
                          <StatusBadge status={`IDN ${rc.idnNumber}`} />
                        ) : (
                          <StatusBadge status="Pending IDN" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleAddReceipt} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Record New Receipt</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LabelClass}>Receipt Quantity *</label>
                  <input type="number" min={1} required value={rcpForm.qty} onChange={(e) => setRcpForm({ ...rcpForm, qty: Number(e.target.value) })} className={InputClass} />
                </div>
                <div>
                  <label className={LabelClass}>Receipt Date *</label>
                  <input type="date" required value={rcpForm.date} onChange={(e) => setRcpForm({ ...rcpForm, date: e.target.value })} className={InputClass} />
                </div>
                <div>
                  <label className={LabelClass}>IDN Number (leave blank if pending)</label>
                  <input type="text" value={rcpForm.idnNumber} onChange={(e) => setRcpForm({ ...rcpForm, idnNumber: e.target.value })} className={InputClass} />
                </div>
                <div>
                  <label className={LabelClass}>IDN Date</label>
                  <input type="date" value={rcpForm.idnDate} onChange={(e) => setRcpForm({ ...rcpForm, idnDate: e.target.value })} className={InputClass} />
                </div>
              </div>
              <div>
                <label className={LabelClass}>Remarks</label>
                <input type="text" value={rcpForm.remarks} onChange={(e) => setRcpForm({ ...rcpForm, remarks: e.target.value })} className={InputClass} />
              </div>
              <div className="flex justify-end gap-3">
                <PillButton type="button" variant="secondary" onClick={() => setReceiptTarget(null)}>Close</PillButton>
                <PillButton type="submit" variant="green" disabled={saving}>Record Receipt</PillButton>
              </div>
            </form>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(archiveTarget)}
        title="Archive Indent"
        message={`Archive indent ${archiveTarget?.indentNumber}?`}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={async () => {
          if (archiveTarget) {
            await archiveRecord('indents', archiveTarget.id, `indent ${archiveTarget.indentNumber}`);
            setArchiveTarget(null);
          }
        }}
      />
    </div>
  );
};
