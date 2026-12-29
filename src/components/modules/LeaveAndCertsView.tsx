import React, { useMemo, useState } from 'react';
import { AlertTriangle, Award, CalendarOff, Check, Plus, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import { CertificateRecord, LeaveRecord } from '../../types/cbr';
import { daysBetween, formatDateDDMMYYYY, getTodayIST } from '../../lib/date';
import { DataColumn, DataTable } from '../ui/DataTable';
import {
  GlossyCard,
  InputClass,
  LabelClass,
  Modal,
  PillButton,
  StatusBadge,
} from '../ui/Primitives';

export const LeaveView: React.FC = () => {
  const { effectiveRole, profile, user } = useAuth();
  const { leaves, staff, supervisors, settings, saveLeave, decideLeave } = useShopData();

  const canApprove = effectiveRole === 'SSE' || effectiveRole === 'Administrator';
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    applicantId: '',
    leaveType: settings.leaveTypes[0] || 'Casual Leave',
    fromDate: getTodayIST(),
    toDate: getTodayIST(),
    reason: '',
    actingInChargeId: '',
  });

  const selectedApplicant = useMemo(() => staff.find((s) => s.id === form.applicantId), [staff, form.applicantId]);

  const overlappingSupervisors = useMemo(() => {
    if (!selectedApplicant || selectedApplicant.roleType !== 'Supervisor') return [];
    return leaves.filter(
      (l) =>
        l.applicantRole === 'Supervisor' &&
        l.applicantId !== selectedApplicant.id &&
        (l.status === 'Approved' || l.status === 'Applied') &&
        l.fromDate <= form.toDate &&
        l.toDate >= form.fromDate,
    );
  }, [selectedApplicant, leaves, form.fromDate, form.toDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.toDate < form.fromDate) {
      setError('To date cannot be before From date.');
      return;
    }
    const isSup = selectedApplicant?.roleType === 'Supervisor';
    if (isSup && !form.actingInChargeId) {
      setError('Acting in-charge is mandatory for supervisor leave applications.');
      return;
    }
    setSaving(true);
    try {
      const days = Math.max(1, daysBetween(form.fromDate, form.toDate) + 1);
      const acting = supervisors.find((s) => s.id === form.actingInChargeId);
      await saveLeave({
        applicantId: selectedApplicant?.id || user?.uid || 'self',
        applicantName: selectedApplicant?.name || profile?.displayName || user?.email || 'Staff',
        applicantRole: selectedApplicant?.roleType || 'Staff',
        leaveType: form.leaveType,
        fromDate: form.fromDate,
        toDate: form.toDate,
        days,
        reason: form.reason,
        actingInChargeId: acting?.id || '',
        actingInChargeName: acting?.name || '',
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns: DataColumn<LeaveRecord>[] = [
    { key: 'applicantName', label: 'Applicant', render: (r) => <span className="font-semibold">{r.applicantName}</span>, exportValue: (r) => r.applicantName },
    { key: 'applicantRole', label: 'Role', filterOptions: ['Supervisor', 'Staff'], render: (r) => r.applicantRole, exportValue: (r) => r.applicantRole },
    { key: 'leaveType', label: 'Type', filterOptions: settings.leaveTypes, render: (r) => r.leaveType, exportValue: (r) => r.leaveType },
    { key: 'fromDate', label: 'From', render: (r) => <span className="font-mono text-xs">{formatDateDDMMYYYY(r.fromDate)}</span>, exportValue: (r) => formatDateDDMMYYYY(r.fromDate), sortValue: (r) => r.fromDate },
    { key: 'toDate', label: 'To', render: (r) => <span className="font-mono text-xs">{formatDateDDMMYYYY(r.toDate)}</span>, exportValue: (r) => formatDateDDMMYYYY(r.toDate) },
    { key: 'days', label: 'Days', align: 'right', render: (r) => <span className="font-mono font-bold">{r.days}</span>, exportValue: (r) => r.days },
    { key: 'actingInChargeName', label: 'Acting In-charge', render: (r) => r.actingInChargeName || '—', exportValue: (r) => r.actingInChargeName || '' },
    { key: 'status', label: 'Status', filterOptions: ['Applied', 'Approved', 'Rejected', 'Cancelled'], render: (r) => <StatusBadge status={r.status} />, exportValue: (r) => r.status },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          {canApprove && r.status === 'Applied' && (
            <>
              <button type="button" onClick={() => decideLeave(r, 'Approved')} className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50" title="Approve"><Check className="w-4 h-4" /></button>
              <button type="button" onClick={() => decideLeave(r, 'Rejected')} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50" title="Reject"><X className="w-4 h-4" /></button>
            </>
          )}
          {r.status === 'Applied' && r.userId === user?.uid && (
            <button type="button" onClick={() => decideLeave(r, 'Cancelled')} className="text-xs font-semibold text-slate-500 hover:underline px-1.5">Cancel</button>
          )}
        </div>
      ),
      exportValue: () => '',
    },
  ];

  const today = getTodayIST();
  const activeSupLeaves = leaves.filter((l) => l.applicantRole === 'Supervisor' && l.status === 'Approved' && l.toDate >= today);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarOff className="w-6 h-6 text-pink-600 dark:text-pink-400" />
            Leave Management
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Leave workflow with acting in-charge handover and overlapping supervisor leave alerts.
          </p>
        </div>
        <PillButton variant="pink" onClick={() => { setError(''); setModalOpen(true); }}>
          <Plus className="w-4 h-4" />
          Apply Leave
        </PillButton>
      </div>

      {activeSupLeaves.length > 0 && (
        <GlossyCard className="p-4 border-amber-200 dark:border-amber-800/70">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Supervisor Leave Calendar (Current & Upcoming)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {activeSupLeaves.map((lv) => (
              <div key={lv.id} className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-xs">
                <div className="font-bold text-slate-900 dark:text-white">{lv.applicantName} · {lv.leaveType}</div>
                <div className="font-mono text-slate-600 dark:text-slate-300 mt-0.5">{formatDateDDMMYYYY(lv.fromDate)} → {formatDateDDMMYYYY(lv.toDate)} ({lv.days}d)</div>
                <div className="font-semibold text-amber-800 dark:text-amber-300 mt-1">Acting: {lv.actingInChargeName || 'Unassigned'}</div>
              </div>
            ))}
          </div>
        </GlossyCard>
      )}

      <DataTable title="Leave Applications" fileName="CBR_Leave_Register" data={leaves} columns={columns} preparer={profile?.displayName} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Apply for Leave">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className={LabelClass}>Applicant</label>
            <select value={form.applicantId} onChange={(e) => setForm({ ...form, applicantId: e.target.value })} className={InputClass}>
              <option value="">Myself ({profile?.displayName || user?.email})</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.roleType})</option>)}
            </select>
          </div>
          <div>
            <label className={LabelClass}>Leave Type</label>
            <select value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })} className={InputClass}>
              {settings.leaveTypes.map((lt) => <option key={lt} value={lt}>{lt}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={LabelClass}>From *</label><input type="date" required value={form.fromDate} onChange={(e) => setForm({ ...form, fromDate: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>To *</label><input type="date" required value={form.toDate} onChange={(e) => setForm({ ...form, toDate: e.target.value })} className={InputClass} /></div>
          </div>
          {selectedApplicant?.roleType === 'Supervisor' && (
            <div>
              <label className={LabelClass}>Acting In-charge (Required for Supervisors) *</label>
              <select required value={form.actingInChargeId} onChange={(e) => setForm({ ...form, actingInChargeId: e.target.value })} className={InputClass}>
                <option value="">Select acting supervisor...</option>
                {supervisors.filter((s) => s.id !== selectedApplicant.id).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}
          {overlappingSupervisors.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/50 p-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Overlaps with supervisor leave: {overlappingSupervisors.map((o) => o.applicantName).join(', ')}</span>
            </div>
          )}
          <div>
            <label className={LabelClass}>Reason</label>
            <textarea rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className={InputClass} />
          </div>
          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
          <div className="flex justify-end gap-3">
            <PillButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</PillButton>
            <PillButton type="submit" variant="pink" disabled={saving}>{saving ? 'Submitting...' : 'Submit Application'}</PillButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const CertificatesView: React.FC = () => {
  const { effectiveRole, profile } = useAuth();
  const { certificates, staff, settings, saveCertificate } = useShopData();

  const canEdit = effectiveRole !== 'Staff';
  const today = getTodayIST();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CertificateRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    staffId: '',
    certType: settings.certificateTypes[0] || 'Welder Competency',
    number: '',
    issuer: '',
    issueDate: today,
    expiryDate: today,
    fitnessStatus: '' as CertificateRecord['fitnessStatus'],
    fileUrl: '',
    remarks: '',
  });

  const getStatus = (expiryDate: string): 'Expired' | 'Due Soon' | 'Valid' => {
    const rem = daysBetween(today, expiryDate);
    if (rem < 0) return 'Expired';
    if (rem <= settings.alertLimits.certExpiryWarningDays) return 'Due Soon';
    return 'Valid';
  };

  const buckets = useMemo(() => {
    let exp = 0, d30 = 0, d60 = 0, d90 = 0;
    certificates.forEach((c) => {
      const rem = daysBetween(today, c.expiryDate);
      if (rem < 0) exp++;
      else if (rem <= 30) d30++;
      else if (rem <= 60) d60++;
      else if (rem <= 90) d90++;
    });
    return { exp, d30, d60, d90 };
  }, [certificates, today]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = staff.find((s) => s.id === form.staffId);
    if (!emp) return;
    setSaving(true);
    try {
      await saveCertificate({
        id: editing?.id,
        ...form,
        staffName: emp.name,
        userId: emp.userId || '',
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns: DataColumn<CertificateRecord>[] = [
    { key: 'staffName', label: 'Staff Name', render: (r) => <span className="font-semibold">{r.staffName}</span>, exportValue: (r) => r.staffName },
    { key: 'certType', label: 'Certificate Type', filterOptions: settings.certificateTypes, render: (r) => r.certType, exportValue: (r) => r.certType },
    { key: 'number', label: 'Number', render: (r) => <span className="font-mono text-xs">{r.number || '—'}</span>, exportValue: (r) => r.number || '' },
    { key: 'issuer', label: 'Issuer', render: (r) => <span className="text-xs">{r.issuer || '—'}</span>, exportValue: (r) => r.issuer || '' },
    { key: 'expiryDate', label: 'Expiry / Due', render: (r) => <span className="font-mono text-xs">{formatDateDDMMYYYY(r.expiryDate)}</span>, exportValue: (r) => formatDateDDMMYYYY(r.expiryDate), sortValue: (r) => r.expiryDate },
    { key: 'fitnessStatus', label: 'Fitness', render: (r) => (r.fitnessStatus ? <StatusBadge status={r.fitnessStatus} /> : <span className="text-xs text-slate-400">—</span>), exportValue: (r) => r.fitnessStatus || '' },
    { key: 'status', label: 'Status', filterOptions: ['Expired', 'Due Soon', 'Valid'], render: (r) => <StatusBadge status={getStatus(r.expiryDate)} />, exportValue: (r) => getStatus(r.expiryDate) },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-6 h-6 text-pink-600 dark:text-pink-400" />
            Certificates & Medical Fitness
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            For medical records, only fitness status and due date are stored.
          </p>
        </div>
        {canEdit && (
          <PillButton variant="pink" onClick={() => { setEditing(null); setForm({ staffId: staff[0]?.id || '', certType: settings.certificateTypes[0], number: '', issuer: '', issueDate: today, expiryDate: today, fitnessStatus: '', fileUrl: '', remarks: '' }); setModalOpen(true); }}>
            <Plus className="w-4 h-4" />
            Add Certificate
          </PillButton>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <GlossyCard className="glossy-surface-red text-white p-3.5 border-white/25"><div className="text-xs text-white/85">Expired</div><div className="text-2xl font-extrabold font-mono">{buckets.exp}</div></GlossyCard>
        <GlossyCard className="glossy-surface-gold text-white p-3.5 border-white/25"><div className="text-xs text-white/85">Due in 0–30 Days</div><div className="text-2xl font-extrabold font-mono">{buckets.d30}</div></GlossyCard>
        <GlossyCard className="glossy-surface-blue text-white p-3.5 border-white/25"><div className="text-xs text-white/85">Due in 31–60 Days</div><div className="text-2xl font-extrabold font-mono">{buckets.d60}</div></GlossyCard>
        <GlossyCard className="glossy-surface-purple text-white p-3.5 border-white/25"><div className="text-xs text-white/85">Due in 61–90 Days</div><div className="text-2xl font-extrabold font-mono">{buckets.d90}</div></GlossyCard>
      </div>

      <DataTable
        title="Certificates & PME Register"
        fileName="CBR_Certificates"
        data={certificates}
        columns={columns}
        preparer={profile?.displayName}
        onRowClick={canEdit ? (r) => {
          setEditing(r);
          setForm({
            staffId: r.staffId,
            certType: r.certType,
            number: r.number || '',
            issuer: r.issuer || '',
            issueDate: r.issueDate || today,
            expiryDate: r.expiryDate,
            fitnessStatus: r.fitnessStatus || '',
            fileUrl: r.fileUrl || '',
            remarks: r.remarks || '',
          });
          setModalOpen(true);
        } : undefined}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Certificate' : 'Add Certificate'}>
        <form onSubmit={handleSave} className="space-y-3.5">
          <div><label className={LabelClass}>Staff *</label><select required value={form.staffId} onChange={(e) => setForm({ ...form, staffId: e.target.value })} className={InputClass}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.employeeId})</option>)}</select></div>
          <div><label className={LabelClass}>Certificate Type</label><select value={form.certType} onChange={(e) => setForm({ ...form, certType: e.target.value })} className={InputClass}>{settings.certificateTypes.map((ct) => <option key={ct} value={ct}>{ct}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={LabelClass}>Certificate No</label><input type="text" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>Issuer</label><input type="text" value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>Issue Date</label><input type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} className={InputClass} /></div>
            <div><label className={LabelClass}>Expiry / Due Date *</label><input type="date" required value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className={InputClass} /></div>
          </div>
          {form.certType === 'Periodic Medical Fitness' && (
            <div>
              <label className={LabelClass}>Fitness Status (No diagnoses stored)</label>
              <select value={form.fitnessStatus} onChange={(e) => setForm({ ...form, fitnessStatus: e.target.value as CertificateRecord['fitnessStatus'] })} className={InputClass}>
                <option value="Fit">Fit</option>
                <option value="Temporary Unfit">Temporary Unfit</option>
                <option value="Unfit">Unfit</option>
              </select>
            </div>
          )}
          <div><label className={LabelClass}>Document Link (URL)</label><input type="url" value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} className={InputClass} /></div>
          <div className="flex justify-end gap-3">
            <PillButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</PillButton>
            <PillButton type="submit" variant="pink" disabled={saving}>{saving ? 'Saving...' : 'Save Certificate'}</PillButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
