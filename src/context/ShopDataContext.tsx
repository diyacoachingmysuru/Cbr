import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AttendanceCode,
  AttendanceDay,
  AuditLog,
  CertificateRecord,
  CoachRecord,
  CriticalItem,
  DEFAULT_SETTINGS,
  DEFAULT_WORK_MASTER,
  DocumentRecord,
  IndentReceipt,
  IndentRecord,
  LeaveRecord,
  ModificationRecord,
  ProgrammeRecord,
  ReportPreset,
  SafetyRecord,
  ShopSettings,
  StaffMember,
  UserProfile,
  WorkMasterItem,
  WorkRecord,
} from '../types/cbr';
import {
  cleanUndefined,
  db,
  handleFirestoreError,
  OperationType,
  writeAuditLog,
} from '../lib/firebase';
import {
  addDaysISO,
  daysBetween,
  genId,
  getCoachAgeingDays,
  getTodayIST,
  sanitizeId,
} from '../lib/date';
import { buildSampleSeedData } from '../data/seedData';
import { useAuth } from './AuthContext';

interface ShopDataContextValue {
  loading: boolean;
  seeded: boolean;
  seeding: boolean;
  settings: ShopSettings;
  workMaster: WorkMasterItem[];
  users: UserProfile[];
  staff: StaffMember[];
  supervisors: StaffMember[];
  coaches: CoachRecord[];
  indents: IndentRecord[];
  works: WorkRecord[];
  programmes: ProgrammeRecord[];
  modifications: ModificationRecord[];
  documents: DocumentRecord[];
  attendanceDays: AttendanceDay[];
  leaves: LeaveRecord[];
  certificates: CertificateRecord[];
  safety: SafetyRecord[];
  presets: ReportPreset[];
  auditLogs: AuditLog[];
  criticalItems: CriticalItem[];
  refreshAll: () => Promise<void>;
  seedWorkshopData: () => Promise<void>;
  saveSettings: (next: ShopSettings) => Promise<void>;
  saveWorkMaster: (items: WorkMasterItem[]) => Promise<void>;
  saveCoach: (data: Omit<CoachRecord, 'id' | 'createdBy' | 'archived' | 'isOpen'> & { id?: string; isOpen?: boolean }) => Promise<void>;
  archiveRecord: (col: string, id: string, label: string) => Promise<void>;
  saveIndent: (data: Omit<IndentRecord, 'id' | 'createdBy' | 'archived' | 'totalReceived' | 'balance' | 'status'> & { id?: string }) => Promise<void>;
  addIndentReceipt: (indent: IndentRecord, receipt: Omit<IndentReceipt, 'id'>) => Promise<void>;
  saveWork: (data: Omit<WorkRecord, 'id' | 'createdBy' | 'archived'> & { id?: string }) => Promise<void>;
  updateWorkProgress: (work: WorkRecord, status: WorkRecord['status'], percentComplete: number, remarks: string) => Promise<void>;
  saveProgramme: (data: Omit<ProgrammeRecord, 'id' | 'createdBy' | 'archived'> & { id?: string }) => Promise<void>;
  saveModification: (data: Omit<ModificationRecord, 'id' | 'createdBy' | 'archived'> & { id?: string }) => Promise<void>;
  saveDocument: (data: Omit<DocumentRecord, 'id' | 'createdBy' | 'archived'> & { id?: string }) => Promise<void>;
  saveStaff: (data: Omit<StaffMember, 'id' | 'createdBy' | 'archived'> & { id?: string }) => Promise<void>;
  saveAttendance: (date: string, records: Record<string, AttendanceCode>, lateStaffIds: string[], lock?: boolean) => Promise<void>;
  saveLeave: (data: Omit<LeaveRecord, 'id' | 'createdBy' | 'archived' | 'status' | 'userId'> & { id?: string }) => Promise<void>;
  decideLeave: (leave: LeaveRecord, status: LeaveRecord['status']) => Promise<void>;
  saveCertificate: (data: Omit<CertificateRecord, 'id' | 'createdBy' | 'archived'> & { id?: string }) => Promise<void>;
  saveSafety: (data: Omit<SafetyRecord, 'id' | 'createdBy' | 'archived'> & { id?: string }) => Promise<void>;
  savePreset: (name: string, sections: string[], remarks: Record<string, string>) => Promise<void>;
  deletePreset: (id: string) => Promise<void>;
  updateUserAccess: (target: UserProfile, patch: Partial<Pick<UserProfile, 'role' | 'approved' | 'active'>>) => Promise<void>;
}

const ShopDataContext = createContext<ShopDataContextValue | null>(null);

export const ShopDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady, isApproved, effectiveRole, isRealAdmin, pushToast } = useAuth();
  const [loading, setLoading] = useState(true);
  const [seeded, setSeeded] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SETTINGS);
  const [workMaster, setWorkMaster] = useState<WorkMasterItem[]>(DEFAULT_WORK_MASTER);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [coaches, setCoaches] = useState<CoachRecord[]>([]);
  const [indents, setIndents] = useState<IndentRecord[]>([]);
  const [works, setWorks] = useState<WorkRecord[]>([]);
  const [programmes, setProgrammes] = useState<ProgrammeRecord[]>([]);
  const [modifications, setModifications] = useState<ModificationRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [attendanceDays, setAttendanceDays] = useState<AttendanceDay[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [safety, setSafety] = useState<SafetyRecord[]>([]);
  const [presets, setPresets] = useState<ReportPreset[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const isPrivileged = effectiveRole === 'Administrator' || effectiveRole === 'SSE' || effectiveRole === 'Supervisor';
  const isAdminOrSSE = effectiveRole === 'Administrator' || effectiveRole === 'SSE';
  const realIsPrivileged = isRealAdmin || effectiveRole === 'SSE' || effectiveRole === 'Supervisor';

  const safeList = useCallback(async <T,>(path: string, constraints: Parameters<typeof query>[1][]): Promise<T[]> => {
    try {
      const q = query(collection(db, path), ...constraints);
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
    } catch (err) {
      console.warn(`Read skipped or denied for ${path}:`, err);
      return [];
    }
  }, []);

  const refreshAll = useCallback(async () => {
    if (!authReady || !user || !isApproved) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [metaSnap, settingsSnap, wmSnap] = await Promise.all([
        getDoc(doc(db, 'meta', 'seedStatus')).catch(() => null),
        getDoc(doc(db, 'masters', 'settings')).catch(() => null),
        getDoc(doc(db, 'masters', 'workMaster')).catch(() => null),
      ]);

      setSeeded(Boolean(metaSnap && metaSnap.exists()));
      if (settingsSnap && settingsSnap.exists()) {
        const payload = settingsSnap.data().payload as Partial<ShopSettings>;
        setSettings({
          ...DEFAULT_SETTINGS,
          ...payload,
          alertLimits: { ...DEFAULT_SETTINGS.alertLimits, ...(payload?.alertLimits || {}) },
        });
      }
      if (wmSnap && wmSnap.exists()) {
        const items = (wmSnap.data().payload as { items?: WorkMasterItem[] })?.items;
        if (Array.isArray(items) && items.length > 0) setWorkMaster(items);
      }

      const [coachList, safetyList] = await Promise.all([
        safeList<CoachRecord>('coaches', [where('archived', '==', false), limit(150)]),
        safeList<SafetyRecord>('safety', [where('archived', '==', false), limit(100)]),
      ]);
      setCoaches(coachList);
      setSafety(safetyList);

      if (realIsPrivileged || isPrivileged) {
        const [
          staffList,
          indentList,
          workList,
          progList,
          modList,
          docList,
          attList,
          leaveList,
          certList,
          presetList,
        ] = await Promise.all([
          safeList<StaffMember>('staff', [where('archived', '==', false), limit(150)]),
          safeList<IndentRecord>('indents', [where('archived', '==', false), limit(150)]),
          safeList<WorkRecord>('works', [where('archived', '==', false), limit(250)]),
          safeList<ProgrammeRecord>('programmes', [where('archived', '==', false), limit(150)]),
          safeList<ModificationRecord>('modifications', [where('archived', '==', false), limit(100)]),
          safeList<DocumentRecord>('documents', [where('archived', '==', false), limit(120)]),
          safeList<AttendanceDay>('attendance', [limit(60)]),
          safeList<LeaveRecord>('leaves', [where('archived', '==', false), limit(100)]),
          safeList<CertificateRecord>('certificates', [where('archived', '==', false), limit(150)]),
          safeList<ReportPreset>('reportPresets', [limit(30)]),
        ]);
        setStaff(staffList);
        setIndents(indentList);
        setWorks(workList);
        setProgrammes(progList);
        setModifications(modList);
        setDocuments(docList);
        setAttendanceDays(attList);
        setLeaves(leaveList);
        setCertificates(certList);
        setPresets(presetList);

        if (isAdminOrSSE || isRealAdmin) {
          const [uList, aList] = await Promise.all([
            safeList<UserProfile>('users', [limit(100)]),
            safeList<AuditLog>('auditLogs', [limit(120)]),
          ]);
          setUsers(uList);
          setAuditLogs(
            aList.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))),
          );
        } else {
          setUsers([]);
          setAuditLogs([]);
        }
      } else {
        // Strict Staff-scoped queries matching Firestore Security Rules
        const [myWorks, myLeaves, myCerts, myStaff] = await Promise.all([
          safeList<WorkRecord>('works', [where('assignedUids', 'array-contains', user.uid), limit(50)]),
          safeList<LeaveRecord>('leaves', [where('userId', '==', user.uid), limit(50)]),
          safeList<CertificateRecord>('certificates', [where('userId', '==', user.uid), limit(50)]),
          safeList<StaffMember>('staff', [where('userId', '==', user.uid), limit(5)]),
        ]);
        setWorks(myWorks.filter((w) => !w.archived));
        setLeaves(myLeaves.filter((l) => !l.archived));
        setCertificates(myCerts.filter((c) => !c.archived));
        setStaff(myStaff.filter((s) => !s.archived));
        setIndents([]);
        setProgrammes([]);
        setModifications([]);
        setDocuments([]);
        setAttendanceDays([]);
        setPresets([]);
        setUsers([]);
        setAuditLogs([]);
      }
    } finally {
      setLoading(false);
    }
  }, [authReady, user, isApproved, isPrivileged, isAdminOrSSE, isRealAdmin, realIsPrivileged, safeList]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const supervisors = useMemo(
    () => staff.filter((s) => s.roleType === 'Supervisor' && s.active),
    [staff],
  );

  // Derived Critical Items engine driven by live settings
  const criticalItems = useMemo<CriticalItem[]>(() => {
    const today = getTodayIST();
    const limits = settings.alertLimits;
    const out: CriticalItem[] = [];

    // 1. Coaches older than threshold or past planned lowering date
    coaches.forEach((c) => {
      if (!c.isOpen) return;
      const age = getCoachAgeingDays(c.incomingDate, c.dispatchDate, today);
      const pastPlanned = c.plannedLoweringDate ? daysBetween(c.plannedLoweringDate, today) : 0;
      if (age > limits.coachAgeingDays || pastPlanned > 0) {
        const overdue = Math.max(age - limits.coachAgeingDays, pastPlanned, 1);
        out.push({
          id: `crit_coach_${c.id}`,
          item: c.coachNumber,
          type: 'Coach',
          subject: `${c.coachType} (${c.acType})`,
          reason:
            pastPlanned > 0
              ? `Past planned lowering date by ${pastPlanned}d (Age ${age}d)`
              : `In shop ${age} days (limit ${limits.coachAgeingDays}d)`,
          daysOverdue: overdue,
          severity: overdue >= 5 ? 'Critical' : 'High',
          supervisor: c.supervisorName || 'Unassigned',
          targetModule: 'coaches',
          targetId: c.id,
        });
      }
    });

    // 2. Works past target date
    works.forEach((w) => {
      if (w.status === 'Completed') return;
      const over = daysBetween(w.targetDate, today);
      if (over > 0) {
        out.push({
          id: `crit_work_${w.id}`,
          item: w.workTitles.join(', ').slice(0, 48),
          type: 'Work',
          subject: w.coachNumber,
          reason: `Work past target date (${w.status})`,
          daysOverdue: over,
          severity: over >= 4 || w.priority === 'Critical' ? 'Critical' : 'High',
          supervisor: w.supervisorName || 'Unassigned',
          targetModule: 'works',
          targetId: w.id,
        });
      }
    });

    // 3. Material with pending balance affecting a programmed coach
    const programmedCoaches = new Set(programmes.map((p) => p.coachNumber));
    indents.forEach((ind) => {
      if (ind.balance > 0 && ind.coachNumber && programmedCoaches.has(ind.coachNumber)) {
        const age = Math.max(1, daysBetween(ind.indentDate, today));
        out.push({
          id: `crit_mat_${ind.id}`,
          item: ind.indentNumber,
          type: 'Material',
          subject: ind.coachNumber,
          reason: `Balance ${ind.balance} ${ind.unit} pending for programmed coach`,
          daysOverdue: age,
          severity: age > 10 ? 'Critical' : 'Medium',
          supervisor: 'Material / Stores',
          targetModule: 'materials',
          targetId: ind.id,
        });
      }
      // 4. Receipt without IDN > threshold
      ind.receipts?.forEach((r) => {
        if (!r.idnNumber || !r.idnNumber.trim()) {
          const daysNoIdn = daysBetween(r.date, today);
          if (daysNoIdn > limits.idnPendingDays) {
            out.push({
              id: `crit_idn_${ind.id}_${r.id}`,
              item: `${ind.indentNumber}`,
              type: 'Pending IDN',
              subject: ind.coachNumber || ind.plNumber,
              reason: `Receipt of ${r.qty} ${ind.unit} without IDN for ${daysNoIdn}d`,
              daysOverdue: daysNoIdn - limits.idnPendingDays,
              severity: daysNoIdn > 14 ? 'Critical' : 'High',
              supervisor: 'Material / Stores',
              targetModule: 'materials',
              targetId: ind.id,
            });
          }
        }
      });
    });

    // 5. Modification instruction not implemented after threshold
    modifications.forEach((m) => {
      const pendingCoaches = m.coachStatuses.filter((cs) => cs.status !== 'Completed');
      if (pendingCoaches.length > 0) {
        const age = daysBetween(m.date, today);
        if (age > limits.modPendingDays) {
          out.push({
            id: `crit_mod_${m.id}`,
            item: m.instructionNumber,
            type: 'Modification',
            subject: `${pendingCoaches.length} coach(es)`,
            reason: `${m.subject.slice(0, 52)} (${age}d elapsed)`,
            daysOverdue: age - limits.modPendingDays,
            severity: age - limits.modPendingDays > 10 ? 'Critical' : 'High',
            supervisor: m.source,
            targetModule: 'modifications',
            targetId: m.id,
          });
        }
      }
    });

    // 6. Certificates expired or expiring within threshold
    certificates.forEach((cert) => {
      const remaining = daysBetween(today, cert.expiryDate);
      if (remaining <= limits.certExpiryWarningDays) {
        out.push({
          id: `crit_cert_${cert.id}`,
          item: cert.certType,
          type: 'Certificate',
          subject: cert.staffName,
          reason:
            remaining < 0
              ? `Expired ${Math.abs(remaining)} days ago`
              : `Expiring in ${remaining} day(s)`,
          daysOverdue: remaining < 0 ? Math.abs(remaining) : 0,
          severity: remaining < 0 ? 'Critical' : 'Medium',
          supervisor: 'Safety / Admin',
          targetModule: 'certificates',
          targetId: cert.id,
        });
      }
    });

    const sevRank = { Critical: 0, High: 1, Medium: 2 };
    return out.sort((a, b) => sevRank[a.severity] - sevRank[b.severity] || b.daysOverdue - a.daysOverdue);
  }, [coaches, works, indents, programmes, modifications, certificates, settings.alertLimits]);

  const commitBatchChunks = useCallback(async (ops: { path: string; id: string; data: Record<string, unknown> }[]) => {
    const CHUNK = 100;
    for (let i = 0; i < ops.length; i += CHUNK) {
      const slice = ops.slice(i, i + CHUNK);
      const batch = writeBatch(db);
      slice.forEach((op) => {
        batch.set(doc(db, op.path, op.id), {
          ...cleanUndefined(op.data),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      try {
        await batch.commit();
      } catch (err) {
        const cols = Array.from(new Set(slice.map((o) => o.path))).join(', ');
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`Batch failed for [${cols}]: ${msg}`);
      }
    }
  }, []);

  const seedWorkshopData = useCallback(async () => {
    if (!user || !isRealAdmin) {
      pushToast('Only Administrators can seed sample workshop data.', 'error');
      return;
    }
    setSeeding(true);
    let currentStep = 'meta/seedStatus';
    try {
      const sentinel = await getDoc(doc(db, 'meta', 'seedStatus'));
      if (sentinel.exists()) {
        pushToast('Sample workshop data is already loaded.', 'info');
        setSeeded(true);
        return;
      }

      const seed = buildSampleSeedData(user.uid);
      const ops: { path: string; id: string; data: Record<string, unknown> }[] = [];
      seed.supervisors.forEach((d) => ops.push({ path: 'staff', id: String(d.id), data: d }));
      seed.staff.forEach((d) => ops.push({ path: 'staff', id: String(d.id), data: d }));
      seed.coaches.forEach((d) => ops.push({ path: 'coaches', id: String(d.id), data: d }));
      seed.works.forEach((d) => ops.push({ path: 'works', id: String(d.id), data: d }));
      seed.indents.forEach((d) => ops.push({ path: 'indents', id: String(d.id), data: d }));
      seed.programmes.forEach((d) => ops.push({ path: 'programmes', id: String(d.id), data: d }));
      seed.modifications.forEach((d) => ops.push({ path: 'modifications', id: String(d.id), data: d }));
      seed.documents.forEach((d) => ops.push({ path: 'documents', id: String(d.id), data: d }));
      seed.attendanceDays.forEach((d) => ops.push({ path: 'attendance', id: String(d.id), data: d }));
      seed.leaves.forEach((d) => ops.push({ path: 'leaves', id: String(d.id), data: d }));
      seed.certificates.forEach((d) => ops.push({ path: 'certificates', id: String(d.id), data: d }));
      seed.safety.forEach((d) => ops.push({ path: 'safety', id: String(d.id), data: d }));
      seed.presets.forEach((d) => ops.push({ path: 'reportPresets', id: String(d.id), data: d }));

      currentStep = 'seed/records';
      await commitBatchChunks(ops);

      // Write uniqueness locks (no updatedAt per schema)
      currentStep = 'seed/locks';
      const lockBatch = writeBatch(db);
      seed.openCoachLocks.forEach((l) => {
        lockBatch.set(doc(db, 'openCoachLocks', String(l.key)), {
          ...l,
          createdAt: serverTimestamp(),
        });
      });
      seed.indentLocks.forEach((l) => {
        lockBatch.set(doc(db, 'indentLocks', String(l.key)), {
          ...l,
          createdAt: serverTimestamp(),
        });
      });
      await lockBatch.commit();

      currentStep = 'masters/settings';
      await setDoc(doc(db, 'masters', 'settings'), {
        key: 'settings',
        payload: DEFAULT_SETTINGS,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      currentStep = 'masters/workMaster';
      await setDoc(doc(db, 'masters', 'workMaster'), {
        key: 'workMaster',
        payload: { items: DEFAULT_WORK_MASTER },
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      currentStep = 'meta/seedStatus';
      await setDoc(doc(db, 'meta', 'seedStatus'), {
        key: 'seedStatus',
        payload: { seededAt: getTodayIST(), coaches: 40, supervisors: 8, staff: 60, works: 100 },
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      await writeAuditLog('seed', 'seedStatus', 'seed', 'Loaded fictitious sample data (40 coaches, 8 supervisors, 60 staff, 100 works)');
      pushToast('Sample workshop data loaded successfully!', 'success');
      await refreshAll();
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      pushToast(`Failed to load sample data (${currentStep}): ${detail}`, 'error');
      try {
        handleFirestoreError(error, OperationType.WRITE, currentStep);
      } catch {
        // Logged via handleFirestoreError; avoid unhandled rejection in button click handler.
      }
    } finally {
      setSeeding(false);
    }
  }, [user, isRealAdmin, commitBatchChunks, pushToast, refreshAll]);

  const saveSettings = useCallback(
    async (next: ShopSettings) => {
      if (!user) return;
      try {
        await setDoc(doc(db, 'masters', 'settings'), {
          key: 'settings',
          payload: next,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
        setSettings(next);
        await writeAuditLog('settings', 'settings', 'update', 'Updated shop settings, holidays, and alert limits');
        pushToast('Settings saved', 'success');
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'masters/settings');
      }
    },
    [user, pushToast],
  );

  const saveWorkMaster = useCallback(
    async (items: WorkMasterItem[]) => {
      if (!user) return;
      try {
        await setDoc(doc(db, 'masters', 'workMaster'), {
          key: 'workMaster',
          payload: { items },
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
        setWorkMaster(items);
        await writeAuditLog('workMaster', 'workMaster', 'update', `Updated work master (${items.length} entries)`);
        pushToast('Work master updated', 'success');
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'masters/workMaster');
      }
    },
    [user, pushToast],
  );

  // Coach save with transaction enforcing NO duplicate open visit for same coachNumber
  const saveCoach = useCallback<ShopDataContextValue['saveCoach']>(
    async (input) => {
      if (!user) return;
      const coachNo = input.coachNumber.trim().toUpperCase();
      if (!coachNo) throw new Error('Coach number is required.');
      if (input.liftingDate && input.liftingDate < input.incomingDate) {
        throw new Error('Lifting date cannot precede incoming date.');
      }
      if (input.loweringDate && input.liftingDate && input.loweringDate < input.liftingDate) {
        throw new Error('Lowering date cannot precede lifting date.');
      }
      const isOpen = input.dispatchDate ? false : input.isOpen ?? true;
      const id = input.id || genId('coach');
      const lockKey = sanitizeId(coachNo);

      try {
        await runTransaction(db, async (tx) => {
          const coachRef = doc(db, 'coaches', id);
          const lockRef = doc(db, 'openCoachLocks', lockKey);
          const existingSnap = await tx.get(coachRef);
          const lockSnap = await tx.get(lockRef);

          if (isOpen && lockSnap.exists() && lockSnap.data().refId !== id) {
            throw new Error(`Coach ${coachNo} already has an open visit in the shop.`);
          }

          if (existingSnap.exists()) {
            const oldNo = String(existingSnap.data().coachNumber || '').toUpperCase();
            const oldKey = sanitizeId(oldNo);
            if (oldKey !== lockKey) {
              tx.delete(doc(db, 'openCoachLocks', oldKey));
            }
            tx.update(coachRef, {
              ...cleanUndefined({ ...input, coachNumber: coachNo, isOpen }),
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(coachRef, {
              ...cleanUndefined({ ...input, coachNumber: coachNo, isOpen }),
              id,
              archived: false,
              createdBy: user.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          if (isOpen) {
            tx.set(lockRef, {
              key: lockKey,
              refId: id,
              createdBy: user.uid,
              createdAt: serverTimestamp(),
            });
          } else if (lockSnap.exists() && lockSnap.data().refId === id) {
            tx.delete(lockRef);
          }
        });

        await writeAuditLog('coach', id, input.id ? 'update' : 'create', `${input.id ? 'Updated' : 'Added'} coach ${coachNo} (${input.stage})`);
        pushToast(`Coach ${coachNo} saved`, 'success');
        await refreshAll();
      } catch (err) {
        if (err instanceof Error && err.message.includes('already has an open visit')) {
          pushToast(err.message, 'error');
          throw err;
        }
        handleFirestoreError(err, OperationType.WRITE, 'coaches');
      }
    },
    [user, pushToast, refreshAll],
  );

  // Indent save with transaction enforcing unique indent number
  const saveIndent = useCallback<ShopDataContextValue['saveIndent']>(
    async (input) => {
      if (!user) return;
      const indNo = input.indentNumber.trim().toUpperCase();
      if (!indNo) throw new Error('Indent number is required.');
      const totalReceived = (input.receipts || []).reduce((s, r) => s + Number(r.qty || 0), 0);
      const balance = Math.max(0, Number(input.indentQty) - totalReceived);
      const status: IndentRecord['status'] =
        totalReceived === 0 ? 'Pending' : balance === 0 ? 'Completed' : 'Partially Received';
      const id = input.id || genId('ind');
      const lockKey = sanitizeId(indNo);

      try {
        await runTransaction(db, async (tx) => {
          const ref = doc(db, 'indents', id);
          const lockRef = doc(db, 'indentLocks', lockKey);
          const existingSnap = await tx.get(ref);
          const lockSnap = await tx.get(lockRef);

          if (lockSnap.exists() && lockSnap.data().refId !== id) {
            throw new Error(`Indent number ${indNo} already exists.`);
          }

          if (existingSnap.exists()) {
            const oldKey = sanitizeId(String(existingSnap.data().indentNumber || '').toUpperCase());
            if (oldKey !== lockKey) tx.delete(doc(db, 'indentLocks', oldKey));
            tx.update(ref, {
              ...cleanUndefined({
                ...input,
                indentNumber: indNo,
                totalReceived,
                balance,
                status,
              }),
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(ref, {
              ...cleanUndefined({
                ...input,
                indentNumber: indNo,
                totalReceived,
                balance,
                status,
              }),
              id,
              archived: false,
              createdBy: user.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          tx.set(lockRef, {
            key: lockKey,
            refId: id,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
          });
        });

        await writeAuditLog('indent', id, input.id ? 'update' : 'create', `${input.id ? 'Updated' : 'Created'} indent ${indNo}`);
        pushToast(`Indent ${indNo} saved`, 'success');
        await refreshAll();
      } catch (err) {
        if (err instanceof Error && err.message.includes('already exists')) {
          pushToast(err.message, 'error');
          throw err;
        }
        handleFirestoreError(err, OperationType.WRITE, 'indents');
      }
    },
    [user, pushToast, refreshAll],
  );

  const addIndentReceipt = useCallback(
    async (indent: IndentRecord, receipt: Omit<IndentReceipt, 'id'>) => {
      if (!user) return;
      const nextReceipts = [...(indent.receipts || []), { ...receipt, id: genId('rcp') }];
      const totalReceived = nextReceipts.reduce((s, r) => s + Number(r.qty || 0), 0);
      const balance = Math.max(0, indent.indentQty - totalReceived);
      const status: IndentRecord['status'] =
        totalReceived === 0 ? 'Pending' : balance === 0 ? 'Completed' : 'Partially Received';
      try {
        await updateDoc(doc(db, 'indents', indent.id), {
          receipts: nextReceipts,
          totalReceived,
          balance,
          status,
          updatedAt: serverTimestamp(),
        });
        await writeAuditLog('indent', indent.id, 'update', `Recorded receipt of ${receipt.qty} ${indent.unit} on ${indent.indentNumber}`);
        pushToast('Receipt recorded', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `indents/${indent.id}`);
      }
    },
    [user, pushToast, refreshAll],
  );

  const archiveRecord = useCallback(
    async (col: string, id: string, label: string) => {
      try {
        if (col === 'coaches') {
          const c = coaches.find((x) => x.id === id);
          if (c?.isOpen) {
            await deleteDoc(doc(db, 'openCoachLocks', sanitizeId(c.coachNumber.toUpperCase()))).catch(() => {});
          }
          await updateDoc(doc(db, col, id), { archived: true, isOpen: false, updatedAt: serverTimestamp() });
        } else {
          await updateDoc(doc(db, col, id), { archived: true, updatedAt: serverTimestamp() });
        }
        await writeAuditLog(col, id, 'archive', `Archived ${label}`);
        pushToast(`${label} archived`, 'info');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `${col}/${id}`);
      }
    },
    [coaches, pushToast, refreshAll],
  );

  const saveWork = useCallback<ShopDataContextValue['saveWork']>(
    async (input) => {
      if (!user) return;
      const id = input.id || genId('wrk');
      try {
        if (input.id) {
          await updateDoc(doc(db, 'works', id), {
            ...cleanUndefined(input),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'works', id), {
            ...cleanUndefined(input),
            id,
            archived: false,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await writeAuditLog('work', id, input.id ? 'update' : 'create', `${input.id ? 'Updated' : 'Allotted'} work on ${input.coachNumber}`);
        pushToast('Work allotment saved', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'works');
      }
    },
    [user, pushToast, refreshAll],
  );

  const updateWorkProgress = useCallback(
    async (work: WorkRecord, status: WorkRecord['status'], percentComplete: number, remarks: string) => {
      try {
        await updateDoc(doc(db, 'works', work.id), {
          status,
          percentComplete,
          remarks,
          updatedAt: serverTimestamp(),
        });
        await writeAuditLog('work', work.id, 'update', `Updated progress for ${work.coachNumber} to ${percentComplete}% (${status})`);
        pushToast('Progress updated', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `works/${work.id}`);
      }
    },
    [pushToast, refreshAll],
  );

  const saveProgramme = useCallback<ShopDataContextValue['saveProgramme']>(
    async (input) => {
      if (!user) return;
      const id = input.id || genId('prg');
      try {
        if (input.id) {
          await updateDoc(doc(db, 'programmes', id), {
            ...cleanUndefined(input),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'programmes', id), {
            ...cleanUndefined(input),
            id,
            archived: false,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await writeAuditLog('programme', id, input.id ? 'update' : 'create', `Scheduled ${input.plannedAction} for ${input.coachNumber} on ${input.date}`);
        pushToast('Programme saved', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'programmes');
      }
    },
    [user, pushToast, refreshAll],
  );

  const saveModification = useCallback<ShopDataContextValue['saveModification']>(
    async (input) => {
      if (!user) return;
      const id = input.id || genId('mod');
      try {
        if (input.id) {
          await updateDoc(doc(db, 'modifications', id), { ...cleanUndefined(input), updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, 'modifications', id), {
            ...cleanUndefined(input),
            id,
            archived: false,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await writeAuditLog('modification', id, input.id ? 'update' : 'create', `Saved modification ${input.instructionNumber}`);
        pushToast('Modification saved', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'modifications');
      }
    },
    [user, pushToast, refreshAll],
  );

  const saveDocument = useCallback<ShopDataContextValue['saveDocument']>(
    async (input) => {
      if (!user) return;
      const id = input.id || genId('doc');
      try {
        if (input.id) {
          await updateDoc(doc(db, 'documents', id), { ...cleanUndefined(input), updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, 'documents', id), {
            ...cleanUndefined(input),
            id,
            archived: false,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await writeAuditLog('document', id, input.id ? 'update' : 'create', `Saved letter ${input.letterNumber}`);
        pushToast('Document saved', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'documents');
      }
    },
    [user, pushToast, refreshAll],
  );

  const saveStaff = useCallback<ShopDataContextValue['saveStaff']>(
    async (input) => {
      if (!user) return;
      const id = input.id || genId('stf');
      try {
        if (input.id) {
          await updateDoc(doc(db, 'staff', id), { ...cleanUndefined(input), updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, 'staff', id), {
            ...cleanUndefined(input),
            id,
            archived: false,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await writeAuditLog('staff', id, input.id ? 'update' : 'create', `Saved staff member ${input.name}`);
        pushToast('Staff record saved', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'staff');
      }
    },
    [user, pushToast, refreshAll],
  );

  const saveAttendance = useCallback(
    async (date: string, records: Record<string, AttendanceCode>, lateStaffIds: string[], lock = false) => {
      if (!user) return;
      try {
        const ref = doc(db, 'attendance', date);
        const snap = await getDoc(ref);
        const payload = {
          records,
          lateStaffIds,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
          ...(lock
            ? {
                locked: true,
                lockedBy: user.displayName || user.email || 'SSE',
                lockedAt: new Date().toISOString(),
              }
            : {}),
        };
        if (snap.exists()) {
          await updateDoc(ref, payload);
        } else {
          await setDoc(ref, {
            id: date,
            date,
            locked: lock,
            lockedBy: lock ? user.displayName || user.email || 'SSE' : '',
            lockedAt: lock ? new Date().toISOString() : '',
            records,
            lateStaffIds,
            updatedBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await writeAuditLog('attendance', date, lock ? 'lock' : 'update', `${lock ? 'Locked' : 'Saved'} attendance for ${date}`);
        pushToast(lock ? `Attendance locked for ${date}` : 'Attendance saved', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `attendance/${date}`);
      }
    },
    [user, pushToast, refreshAll],
  );

  const saveLeave = useCallback<ShopDataContextValue['saveLeave']>(
    async (input) => {
      if (!user) return;
      const id = input.id || genId('lve');
      try {
        await setDoc(doc(db, 'leaves', id), {
          ...cleanUndefined(input),
          id,
          status: 'Applied',
          userId: user.uid,
          archived: false,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await writeAuditLog('leave', id, 'create', `Applied ${input.leaveType} for ${input.applicantName}`);
        pushToast('Leave application submitted', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.CREATE, 'leaves');
      }
    },
    [user, pushToast, refreshAll],
  );

  const decideLeave = useCallback(
    async (leave: LeaveRecord, status: LeaveRecord['status']) => {
      if (!user) return;
      try {
        if (status === 'Cancelled' && leave.userId === user.uid && leave.status === 'Applied') {
          await updateDoc(doc(db, 'leaves', leave.id), {
            status: 'Cancelled',
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(doc(db, 'leaves', leave.id), {
            status,
            approvedBy: user.displayName || user.email || 'SSE',
            approvedAt: getTodayIST(),
            updatedAt: serverTimestamp(),
          });
        }
        await writeAuditLog('leave', leave.id, 'approve', `Marked leave for ${leave.applicantName} as ${status}`);
        pushToast(`Leave ${status.toLowerCase()}`, 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `leaves/${leave.id}`);
      }
    },
    [user, pushToast, refreshAll],
  );

  const saveCertificate = useCallback<ShopDataContextValue['saveCertificate']>(
    async (input) => {
      if (!user) return;
      const id = input.id || genId('crt');
      try {
        if (input.id) {
          await updateDoc(doc(db, 'certificates', id), { ...cleanUndefined(input), updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, 'certificates', id), {
            ...cleanUndefined(input),
            id,
            archived: false,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await writeAuditLog('certificate', id, input.id ? 'update' : 'create', `Saved ${input.certType} for ${input.staffName}`);
        pushToast('Certificate saved', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'certificates');
      }
    },
    [user, pushToast, refreshAll],
  );

  const saveSafety = useCallback<ShopDataContextValue['saveSafety']>(
    async (input) => {
      if (!user) return;
      const id = input.id || genId('saf');
      try {
        if (input.id) {
          await updateDoc(doc(db, 'safety', id), { ...cleanUndefined(input), updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, 'safety', id), {
            ...cleanUndefined(input),
            id,
            archived: false,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await writeAuditLog('safety', id, input.id ? 'update' : 'create', `Saved ${input.recordType}: ${input.title}`);
        pushToast('Safety & Quality record saved', 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'safety');
      }
    },
    [user, pushToast, refreshAll],
  );

  const savePreset = useCallback(
    async (name: string, sections: string[], remarks: Record<string, string>) => {
      if (!user) return;
      const id = genId('preset');
      try {
        await setDoc(doc(db, 'reportPresets', id), {
          id,
          name: name.slice(0, 100),
          sections,
          remarks,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await writeAuditLog('reportPreset', id, 'create', `Saved report preset "${name}"`);
        pushToast(`Preset "${name}" saved`, 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.CREATE, 'reportPresets');
      }
    },
    [user, pushToast, refreshAll],
  );

  const deletePreset = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'reportPresets', id));
        pushToast('Preset deleted', 'info');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `reportPresets/${id}`);
      }
    },
    [pushToast, refreshAll],
  );

  const updateUserAccess = useCallback(
    async (target: UserProfile, patch: Partial<Pick<UserProfile, 'role' | 'approved' | 'active'>>) => {
      try {
        await updateDoc(doc(db, 'users', target.uid), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        await writeAuditLog('user', target.uid, 'update', `Updated access for ${target.email}`);
        pushToast(`Updated ${target.displayName}`, 'success');
        await refreshAll();
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `users/${target.uid}`);
      }
    },
    [pushToast, refreshAll],
  );

  return (
    <ShopDataContext.Provider
      value={{
        loading,
        seeded,
        seeding,
        settings,
        workMaster,
        users,
        staff,
        supervisors,
        coaches,
        indents,
        works,
        programmes,
        modifications,
        documents,
        attendanceDays,
        leaves,
        certificates,
        safety,
        presets,
        auditLogs,
        criticalItems,
        refreshAll,
        seedWorkshopData,
        saveSettings,
        saveWorkMaster,
        saveCoach,
        archiveRecord,
        saveIndent,
        addIndentReceipt,
        saveWork,
        updateWorkProgress,
        saveProgramme,
        saveModification,
        saveDocument,
        saveStaff,
        saveAttendance,
        saveLeave,
        decideLeave,
        saveCertificate,
        saveSafety,
        savePreset,
        deletePreset,
        updateUserAccess,
      }}
    >
      {children}
    </ShopDataContext.Provider>
  );
};

export function useShopData(): ShopDataContextValue {
  const ctx = useContext(ShopDataContext);
  if (!ctx) throw new Error('useShopData must be used within ShopDataProvider');
  return ctx;
}
