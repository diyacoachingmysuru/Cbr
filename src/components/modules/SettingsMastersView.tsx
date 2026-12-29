import React, { useState } from 'react';
import { Database, Download, Loader2, Plus, Settings, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useShopData } from '../../context/ShopDataContext';
import { ShopSettings, UserRole, WorkMasterItem } from '../../types/cbr';
import { formatDateDDMMYYYY, formatDateTimeIST, getTodayIST } from '../../lib/date';
import { GlossyCard, InputClass, LabelClass, PillButton, StatusBadge } from '../ui/Primitives';

export const SettingsMastersView: React.FC = () => {
  const { isRealAdmin, effectiveRole } = useAuth();
  const {
    settings,
    workMaster,
    users,
    auditLogs,
    coaches,
    indents,
    works,
    programmes,
    modifications,
    documents,
    staff,
    leaves,
    certificates,
    safety,
    seeded,
    seeding,
    seedWorkshopData,
    saveSettings,
    saveWorkMaster,
    updateUserAccess,
  } = useShopData();

  const canAdmin = isRealAdmin && effectiveRole === 'Administrator';
  const [tab, setTab] = useState<'alerts' | 'masters' | 'workMaster' | 'users' | 'audit' | 'backup'>('alerts');

  const [draftSettings, setDraftSettings] = useState<ShopSettings>(settings);
  const [draftWM, setDraftWM] = useState<WorkMasterItem[]>(workMaster);
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => setDraftSettings(settings), [settings]);
  React.useEffect(() => setDraftWM(workMaster), [workMaster]);

  const handleBackupExport = () => {
    const payload = {
      exportedAtIST: formatDateDDMMYYYY(getTodayIST()),
      settings,
      workMaster,
      coaches,
      indents,
      works,
      programmes,
      modifications,
      documents,
      staff,
      leaves,
      certificates,
      safety,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CBR_Shop_Backup_${getTodayIST()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-slate-600 dark:text-slate-300" />
          Settings & Masters
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Alert thresholds, holidays, CBR/IMSR work master safety/PPE rules, user role approvals, audit trail & backup.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {([
          ['alerts', 'Alert Limits & Holidays'],
          ['masters', 'Shop Masters'],
          ['workMaster', 'Work Master (CBR/IMSR)'],
          ['users', 'Users & Roles'],
          ['audit', 'Audit Log'],
          ['backup', 'Backup & Sample Data'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              tab === id
                ? 'glossy-surface-blue text-white border-transparent'
                : 'bg-white/80 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'alerts' && (
        <GlossyCard className="p-5 space-y-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">Critical Item Alert Rules</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={LabelClass}>Coach Ageing Limit (days)</label>
                <input
                  type="number"
                  min={1}
                  disabled={!canAdmin}
                  value={draftSettings.alertLimits.coachAgeingDays}
                  onChange={(e) => setDraftSettings({ ...draftSettings, alertLimits: { ...draftSettings.alertLimits, coachAgeingDays: Number(e.target.value) } })}
                  className={InputClass}
                />
              </div>
              <div>
                <label className={LabelClass}>Receipt Without IDN (days)</label>
                <input
                  type="number"
                  min={1}
                  disabled={!canAdmin}
                  value={draftSettings.alertLimits.idnPendingDays}
                  onChange={(e) => setDraftSettings({ ...draftSettings, alertLimits: { ...draftSettings.alertLimits, idnPendingDays: Number(e.target.value) } })}
                  className={InputClass}
                />
              </div>
              <div>
                <label className={LabelClass}>Modification Overdue (days)</label>
                <input
                  type="number"
                  min={1}
                  disabled={!canAdmin}
                  value={draftSettings.alertLimits.modPendingDays}
                  onChange={(e) => setDraftSettings({ ...draftSettings, alertLimits: { ...draftSettings.alertLimits, modPendingDays: Number(e.target.value) } })}
                  className={InputClass}
                />
              </div>
              <div>
                <label className={LabelClass}>Cert Expiry Warning (days)</label>
                <input
                  type="number"
                  min={1}
                  disabled={!canAdmin}
                  value={draftSettings.alertLimits.certExpiryWarningDays}
                  onChange={(e) => setDraftSettings({ ...draftSettings, alertLimits: { ...draftSettings.alertLimits, certExpiryWarningDays: Number(e.target.value) } })}
                  className={InputClass}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">Declared Holidays (Excluded from Coach Programme)</h3>
            <div className="space-y-2 max-w-lg mb-3">
              {draftSettings.holidays.map((h) => (
                <div key={h.date} className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                  <span><strong className="font-mono">{formatDateDDMMYYYY(h.date)}</strong> · {h.name}</span>
                  {canAdmin && (
                    <button
                      type="button"
                      onClick={() => setDraftSettings({ ...draftSettings, holidays: draftSettings.holidays.filter((x) => x.date !== h.date) })}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {canAdmin && (
              <div className="flex flex-wrap gap-2 max-w-lg">
                <input type="date" value={newHolidayDate} onChange={(e) => setNewHolidayDate(e.target.value)} className={`${InputClass} flex-1`} />
                <input type="text" value={newHolidayName} onChange={(e) => setNewHolidayName(e.target.value)} placeholder="Holiday name" className={`${InputClass} flex-1`} />
                <PillButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (!newHolidayDate || !newHolidayName.trim()) return;
                    setDraftSettings({
                      ...draftSettings,
                      holidays: [...draftSettings.holidays, { date: newHolidayDate, name: newHolidayName.trim() }].sort((a, b) => a.date.localeCompare(b.date)),
                    });
                    setNewHolidayDate('');
                    setNewHolidayName('');
                  }}
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </PillButton>
              </div>
            )}
          </div>

          {canAdmin && (
            <div className="flex justify-end">
              <PillButton
                variant="blue"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  try { await saveSettings(draftSettings); } finally { setSaving(false); }
                }}
              >
                Save Settings & Holidays
              </PillButton>
            </div>
          )}
        </GlossyCard>
      )}

      {tab === 'masters' && (
        <GlossyCard className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {[
            { label: 'Coach Types (comma separated)', key: 'coachTypes' as const },
            { label: 'Programmes (comma separated)', key: 'programmes' as const },
            { label: 'Squads (comma separated)', key: 'squads' as const },
            { label: 'Leave Types (comma separated)', key: 'leaveTypes' as const },
            { label: 'Certificate Types (comma separated)', key: 'certificateTypes' as const },
          ].map((item) => (
            <div key={item.key}>
              <label className={LabelClass}>{item.label}</label>
              <textarea
                rows={2}
                disabled={!canAdmin}
                value={draftSettings[item.key].join(', ')}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    [item.key]: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className={InputClass}
              />
            </div>
          ))}
          {canAdmin && (
            <div className="md:col-span-2 flex justify-end">
              <PillButton variant="blue" onClick={() => saveSettings(draftSettings)}>Save Masters</PillButton>
            </div>
          )}
        </GlossyCard>
      )}

      {tab === 'workMaster' && (
        <GlossyCard className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              CBR / IMSR Work Master ({draftWM.length} items)
            </h3>
            {canAdmin && (
              <PillButton variant="green" size="sm" onClick={() => saveWorkMaster(draftWM)}>
                Save Work Master
              </PillButton>
            )}
          </div>
          <div className="overflow-x-auto max-h-[60vh] border border-slate-200 dark:border-slate-700 rounded-xl">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 font-bold">
                <tr>
                  <th className="px-3 py-2">Code</th>
                  <th className="px-3 py-2">Work Title</th>
                  <th className="px-3 py-2">Safety Precautions</th>
                  <th className="px-3 py-2">Required PPE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {draftWM.map((item, idx) => (
                  <tr key={`${item.code}_${item.title}_${idx}`}>
                    <td className="px-3 py-2 font-mono font-bold text-emerald-700 dark:text-emerald-400">{item.code || '—'}</td>
                    <td className="px-3 py-2 font-semibold whitespace-nowrap">{item.title}</td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        disabled={!canAdmin}
                        value={item.safetyPrecautions}
                        onChange={(e) => {
                          const next = [...draftWM];
                          next[idx] = { ...item, safetyPrecautions: e.target.value };
                          setDraftWM(next);
                        }}
                        className="w-full rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        disabled={!canAdmin}
                        value={item.requiredPPE}
                        onChange={(e) => {
                          const next = [...draftWM];
                          next[idx] = { ...item, requiredPPE: e.target.value };
                          setDraftWM(next);
                        }}
                        className="w-full rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlossyCard>
      )}

      {tab === 'users' && (
        <GlossyCard className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Registered Users & Approval Gate</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800 text-xs font-bold">
                <tr>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Email</th>
                  <th className="px-3 py-2.5">Role</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {users.map((u) => (
                  <tr key={u.uid}>
                    <td className="px-4 py-2.5 font-semibold">{u.displayName}</td>
                    <td className="px-3 py-2.5 font-mono text-xs">{u.email}</td>
                    <td className="px-3 py-2.5">
                      <select
                        disabled={!canAdmin}
                        value={u.role}
                        onChange={(e) => updateUserAccess(u, { role: e.target.value as UserRole })}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
                      >
                        <option value="Administrator">Administrator</option>
                        <option value="SSE">SSE</option>
                        <option value="Supervisor">Supervisor</option>
                        <option value="Staff">Staff</option>
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={u.approved ? (u.active ? 'Valid' : 'Closed') : 'Pending'} />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {canAdmin && (
                        <PillButton
                          variant={u.approved ? 'secondary' : 'green'}
                          size="sm"
                          onClick={() => updateUserAccess(u, { approved: !u.approved })}
                        >
                          {u.approved ? 'Revoke' : 'Approve'}
                        </PillButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlossyCard>
      )}

      {tab === 'audit' && (
        <GlossyCard className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Immutable Audit Log ({auditLogs.length})</h3>
          </div>
          <div className="overflow-x-auto max-h-[60vh]">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 font-bold">
                <tr>
                  <th className="px-4 py-2">Timestamp (IST)</th>
                  <th className="px-3 py-2">User</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Module</th>
                  <th className="px-4 py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2 font-mono whitespace-nowrap">{formatDateTimeIST(l.createdAt)}</td>
                    <td className="px-3 py-2">{l.actorName || l.actorEmail}</td>
                    <td className="px-3 py-2 font-semibold capitalize">{l.action}</td>
                    <td className="px-3 py-2 font-mono">{l.entityType}</td>
                    <td className="px-4 py-2">{l.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlossyCard>
      )}

      {tab === 'backup' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <GlossyCard className="p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Full Workshop Backup (JSON)</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Export all current workshop masters, coaches, works, indents, modifications, letters, staff, leave, certificates & safety records.
            </p>
            <PillButton variant="indigo" onClick={handleBackupExport}>
              <Download className="w-4 h-4" />
              Download JSON Backup
            </PillButton>
          </GlossyCard>

          <GlossyCard className="p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Sample Workshop Dataset</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {seeded
                ? 'Fictitious sample data (40 coaches, 8 supervisors, 60 staff, 100 works) has already been loaded.'
                : 'Load fictitious sample data once to test all dashboards, charts, filters, and meeting reports.'}
            </p>
            {canAdmin && (
              <PillButton variant="gold" onClick={seedWorkshopData} disabled={seeded || seeding}>
                {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                {seeded ? 'Already Loaded' : seeding ? 'Loading...' : 'Load Sample Data'}
              </PillButton>
            )}
          </GlossyCard>
        </div>
      )}
    </div>
  );
};
