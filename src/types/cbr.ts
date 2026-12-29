export type UserRole = 'Administrator' | 'SSE' | 'Supervisor' | 'Staff';

export type NavSection =
  | 'dashboard'
  | 'coaches'
  | 'materials'
  | 'works'
  | 'programme'
  | 'modifications'
  | 'documents'
  | 'attendance'
  | 'leave'
  | 'certificates'
  | 'safety'
  | 'reports'
  | 'settings';

export type ModuleAccent =
  | 'blue'
  | 'orange'
  | 'green'
  | 'purple'
  | 'teal'
  | 'indigo'
  | 'pink'
  | 'gold'
  | 'red';

export type CoachStage =
  | 'Components received'
  | 'Pre-survey'
  | 'Manufacture or repair'
  | 'Final assembly'
  | 'Inspection'
  | 'Rework'
  | 'Ready for dispatch';

export const COACH_STAGES: CoachStage[] = [
  'Components received',
  'Pre-survey',
  'Manufacture or repair',
  'Final assembly',
  'Inspection',
  'Rework',
  'Ready for dispatch',
];

export type CoachCategory =
  | 'Incoming'
  | 'Lifting'
  | 'Lowering'
  | 'Ineffective'
  | 'Conversion'
  | 'MLR';

export const COACH_CATEGORIES: CoachCategory[] = [
  'Incoming',
  'Lifting',
  'Lowering',
  'Ineffective',
  'Conversion',
  'MLR',
];

export type AttendanceCode = 'P' | 'A' | 'CL' | 'OL' | 'S' | 'OD' | 'T' | 'R';

export const ATTENDANCE_CODES: { code: AttendanceCode; label: string; color: string }[] = [
  { code: 'P', label: 'Present', color: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800' },
  { code: 'A', label: 'Absent', color: 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800' },
  { code: 'CL', label: 'Casual Leave', color: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800' },
  { code: 'OL', label: 'Other Leave', color: 'text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 border-purple-200 dark:border-purple-800' },
  { code: 'S', label: 'Sick', color: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800' },
  { code: 'OD', label: 'On Duty', color: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800' },
  { code: 'T', label: 'Training', color: 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800' },
  { code: 'R', label: 'Rest', color: 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700' },
];

export const DOC_CATEGORIES = [
  'RDSO',
  'RCF',
  'HQ',
  'CWM/AWM',
  'Stores',
  'Contract',
  'Inspection',
  'CAI & Manuals',
  'E-office',
  'Internal',
] as const;

export const SAFETY_RECORD_TYPES = [
  'PPE Issue',
  'Safety Meeting',
  'Accident/Near-Miss',
  'First Aid Box',
  'Non-Conformity',
  'Scrap DS-8',
] as const;

export type SafetyRecordType = (typeof SAFETY_RECORD_TYPES)[number];

export interface WorkMasterItem {
  code: string;
  title: string;
  safetyPrecautions: string;
  requiredPPE: string;
  requiresCertType?: string;
}

export const DEFAULT_WORK_MASTER: WorkMasterItem[] = [
  { code: '101', title: 'Roof ventilator', safetyPrecautions: 'Ensure safe ladder/scaffolding & overhead fall protection.', requiredPPE: 'Safety helmet, harness, gloves, safety shoes', requiresCertType: 'Working at Height' },
  { code: '102', title: 'Gutter moulding', safetyPrecautions: 'Check scaffolding lock before working along roofline.', requiredPPE: 'Safety helmet, harness, cut-resistant gloves', requiresCertType: 'Working at Height' },
  { code: '103', title: 'Destination board bracket', safetyPrecautions: 'Use welding screen and clear flammable material.', requiredPPE: 'Welding shield, leather gloves, apron, safety shoes', requiresCertType: 'Welder Competency' },
  { code: '104', title: 'Window bar', safetyPrecautions: 'Protect glass panels and grind away from adjacent bays.', requiredPPE: 'Goggles, gloves, ear plugs, safety shoes' },
  { code: '105', title: 'Foot board', safetyPrecautions: 'Chock coach wheels before working near step frame.', requiredPPE: 'Safety shoes, helmet, leather gloves' },
  { code: '106', title: 'Battery box', safetyPrecautions: 'Isolate electrical supply; prevent sparks near acid area.', requiredPPE: 'Acid-resistant gloves, face shield, insulated shoes', requiresCertType: 'Safety' },
  { code: '107', title: 'Main door', safetyPrecautions: 'Support door weight with clamps during hinge alignment.', requiredPPE: 'Gloves, safety shoes, goggles' },
  { code: '108', title: 'Shutter unit', safetyPrecautions: 'Inspect spring tension before removing shutter tracks.', requiredPPE: 'Goggles, leather gloves, safety shoes' },
  { code: '109', title: 'Berths strip and fit', safetyPrecautions: 'Two-person lift for upper berth frames.', requiredPPE: 'Gloves, dust mask, safety shoes' },
  { code: '111', title: 'Compreg flooring', safetyPrecautions: 'Use dust extraction when cutting compreg sheets.', requiredPPE: 'Dust mask, goggles, ear plugs, gloves' },
  { code: '112', title: 'PVC flooring', safetyPrecautions: 'Maintain ventilation during adhesive application.', requiredPPE: 'Chemical mask, nitrile gloves, safety shoes' },
  { code: '113', title: 'Door way plate', safetyPrecautions: 'Deburr sharp stainless edges before fitting.', requiredPPE: 'Cut-resistant gloves, goggles, safety shoes' },
  { code: '114', title: 'Interior panelling and ceiling', safetyPrecautions: 'Confirm electrical harness isolation before drilling.', requiredPPE: 'Goggles, dust mask, safety shoes, gloves' },
  { code: '116', title: 'Sliding door and rolling shutter', safetyPrecautions: 'Keep hands clear of rollers and pinch points.', requiredPPE: 'Gloves, safety shoes, goggles' },
  { code: '117', title: 'Lavatory stainless steel inlay', safetyPrecautions: 'Use welding screen and verify exhaust ventilation.', requiredPPE: 'Welding shield, gloves, apron, ear plugs', requiresCertType: 'Welder Competency' },
  { code: '118', title: 'Lavatory PVC flooring', safetyPrecautions: 'Ventilate closed lavatory during primer and welding.', requiredPPE: 'Respirator mask, gloves, knee pads, safety shoes' },
  { code: '119', title: 'Western commode', safetyPrecautions: 'Disinfect work area and confirm water line isolation.', requiredPPE: 'Nitrile gloves, safety goggles, gumboots/shoes' },
  { code: '120', title: 'Water service', safetyPrecautions: 'Depressurise overhead tanks before pipe dismantling.', requiredPPE: 'Gloves, goggles, non-slip safety shoes' },
  { code: '121', title: 'Flush out cock', safetyPrecautions: 'Test for leaks after re-assembly with tray below.', requiredPPE: 'Gloves, safety shoes' },
  { code: '122', title: 'Lavatory repairs', safetyPrecautions: 'Keep floor dry and use low-voltage hand lamps.', requiredPPE: 'Gloves, dust mask, safety shoes' },
  { code: '123', title: 'Commode chute', safetyPrecautions: 'Wear face protection during underframe chute removal.', requiredPPE: 'Face shield, nitrile gloves, safety helmet, shoes' },
  { code: '125', title: 'Electrical carpentry', safetyPrecautions: 'Verify power shutoff and lock-out tag-out before work.', requiredPPE: 'Insulated gloves, safety shoes, goggles', requiresCertType: 'Safety' },
  { code: '128', title: 'Bio digester tank', safetyPrecautions: 'Follow confined space / pit entry permit protocol.', requiredPPE: 'Helmet, harness, face shield, chemical gloves', requiresCertType: 'Safety' },
  { code: '129', title: 'Saw mill cutting', safetyPrecautions: 'Keep blade guard lowered and use push sticks.', requiredPPE: 'Ear muffs, goggles, dust mask, safety shoes' },
  { code: '130', title: 'Air exhauster', safetyPrecautions: 'Verify roof anchorage and isolate fan wiring.', requiredPPE: 'Safety helmet, harness, gloves, safety shoes', requiresCertType: 'Working at Height' },
  { code: '', title: 'Seat bracket', safetyPrecautions: 'Clamp firmly before drilling or tack welding.', requiredPPE: 'Goggles, gloves, safety shoes' },
  { code: '', title: 'Wire mesh', safetyPrecautions: 'Fold sharp cut ends immediately to avoid laceration.', requiredPPE: 'Cut-resistant gloves, goggles, safety shoes' },
  { code: '', title: 'Chequered sheet', safetyPrecautions: 'Use two-person carry or sheet trolley.', requiredPPE: 'Leather gloves, safety shoes, goggles' },
  { code: '', title: 'LHB door', safetyPrecautions: 'Check hydraulic damper lock before adjustment.', requiredPPE: 'Gloves, safety shoes, helmet' },
  { code: '', title: 'EPPFS', safetyPrecautions: 'Keep solvent containers sealed and grounded.', requiredPPE: 'Respirator mask, nitrile gloves, goggles' },
  { code: '', title: 'Painting and finishing', safetyPrecautions: 'Ensure cross-ventilation; no open sparks within 10 m.', requiredPPE: 'Organic vapour mask, goggles, nitrile gloves, apron' },
];

export interface AlertLimits {
  coachAgeingDays: number;
  idnPendingDays: number;
  modPendingDays: number;
  certExpiryWarningDays: number;
}

export interface HolidayItem {
  date: string; // YYYY-MM-DD
  name: string;
}

export interface ShopSettings {
  alertLimits: AlertLimits;
  coachTypes: string[];
  programmes: string[];
  squads: string[];
  leaveTypes: string[];
  certificateTypes: string[];
  holidays: HolidayItem[];
}

export const DEFAULT_SETTINGS: ShopSettings = {
  alertLimits: {
    coachAgeingDays: 15,
    idnPendingDays: 7,
    modPendingDays: 30,
    certExpiryWarningDays: 30,
  },
  coachTypes: ['LWSCN', 'LWACCN', 'LWACCW', 'LWS', 'LSLRD', 'WGSCN', 'WGACCN', 'GS', 'SLR', 'EOG', 'VP'],
  programmes: ['POH', 'MLR', 'IOH', 'Conversion', 'Other'],
  squads: ['Squad A - Shell', 'Squad B - Roof', 'Squad C - Floor', 'Squad D - Doors', 'Squad E - Lavatory', 'Squad F - Berth', 'Squad G - Mill', 'Squad H - Finish'],
  leaveTypes: ['Casual Leave', 'LAP', 'LHAP', 'Sick Leave', 'Special CL', 'On Duty'],
  certificateTypes: [
    'Welder Competency',
    'Safety',
    'First Aid',
    'Working at Height',
    'IMS Training',
    'Periodic Medical Fitness',
  ],
  holidays: [
    { date: '2026-12-25', name: 'Christmas Day' },
    { date: '2027-01-01', name: 'New Year Day' },
    { date: '2027-01-14', name: 'Makara Sankranti' },
    { date: '2027-01-26', name: 'Republic Day' },
  ],
};

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  approved: boolean;
  active: boolean;
  supervisorId?: string;
  staffId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CoachRecord {
  id: string;
  coachNumber: string;
  coachType: string;
  acType: 'AC' | 'Non-AC';
  programme: string;
  category: CoachCategory;
  incomingDate: string;
  plannedLoweringDate?: string;
  liftingDate?: string;
  loweringDate?: string;
  dispatchDate?: string;
  stage: CoachStage;
  percentComplete: number;
  supervisorId?: string;
  supervisorName?: string;
  conversionDetails?: string;
  ineffectiveReason?: string;
  remarks?: string;
  isOpen: boolean;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface IndentReceipt {
  id: string;
  qty: number;
  date: string;
  idnNumber?: string;
  idnDate?: string;
  remarks?: string;
}

export interface IndentRecord {
  id: string;
  indentNumber: string;
  indentType: 'S1313' | 'S1302';
  plNumber: string;
  description: string;
  unit: string;
  indentQty: number;
  indentDate: string;
  coachNumber?: string;
  approvalStage?: string;
  poNumber?: string;
  receipts: IndentReceipt[];
  totalReceived: number;
  balance: number;
  status: 'Pending' | 'Partially Received' | 'Completed';
  remarks?: string;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkRecord {
  id: string;
  date: string;
  coachId?: string;
  coachNumber: string;
  coachType?: string;
  supervisorId: string;
  supervisorName?: string;
  staffIds: string[];
  staffNames?: string[];
  assignedUids?: string[];
  workCodes?: string[];
  workTitles: string[];
  description?: string;
  targetDate: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Not Started' | 'In Progress' | 'Pending' | 'Completed' | 'Overdue';
  percentComplete: number;
  photoLinks?: string[];
  remarks?: string;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProgrammeRecord {
  id: string;
  month: string; // YYYY-MM
  date: string; // YYYY-MM-DD
  coachId?: string;
  coachNumber: string;
  coachType?: string;
  plannedAction: 'Lifting' | 'Lowering' | 'Dispatch';
  actualDate?: string;
  delayDays?: number;
  delayReason?: string;
  status: 'Planned' | 'Completed' | 'Delayed';
  supervisorId?: string;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ModCoachStatus {
  coachNumber: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  completionDate?: string;
}

export interface ModificationRecord {
  id: string;
  instructionNumber: string;
  date: string;
  subject: string;
  source: 'RCF' | 'RDSO' | 'HQ' | 'Other';
  coachTypes?: string[];
  coachStatuses: ModCoachStatus[];
  description?: string;
  attachmentUrl?: string;
  remarks?: string;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DocumentRecord {
  id: string;
  letterNumber: string;
  date: string;
  subject: string;
  department?: string;
  category: string;
  coachNumber?: string;
  plNumber?: string;
  fileUrl?: string;
  fileType?: 'PDF' | 'Word' | 'Excel' | 'Link';
  status: 'Pending' | 'Action Taken' | 'Closed';
  remarks?: string;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffMember {
  id: string;
  employeeId: string;
  name: string;
  designation: string;
  trade?: string;
  squad: string;
  roleType: 'Supervisor' | 'Staff';
  supervisorId?: string;
  supervisorName?: string;
  phone?: string;
  dateOfJoining?: string;
  userId?: string;
  active: boolean;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceDay {
  id: string; // YYYY-MM-DD
  date: string;
  locked: boolean;
  lockedBy?: string;
  lockedAt?: string;
  records: Record<string, AttendanceCode>;
  lateStaffIds?: string[];
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaveRecord {
  id: string;
  applicantId: string;
  applicantName: string;
  applicantRole: 'Supervisor' | 'Staff';
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason?: string;
  actingInChargeId?: string;
  actingInChargeName?: string;
  status: 'Applied' | 'Approved' | 'Rejected' | 'Cancelled';
  approvedBy?: string;
  approvedAt?: string;
  userId: string;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CertificateRecord {
  id: string;
  staffId: string;
  staffName: string;
  certType: string;
  number?: string;
  issuer?: string;
  issueDate?: string;
  expiryDate: string;
  fitnessStatus?: '' | 'Fit' | 'Unfit' | 'Temporary Unfit';
  fileUrl?: string;
  userId?: string;
  remarks?: string;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SafetyRecord {
  id: string;
  recordType: SafetyRecordType;
  date: string;
  title: string;
  referenceNo?: string;
  personOrArea?: string;
  actionItem?: string;
  targetDate?: string;
  status: 'Open' | 'In Progress' | 'Closed' | 'Completed';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  remarks?: string;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReportPreset {
  id: string;
  name: string;
  sections: string[];
  remarks?: Record<string, string>;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  entityType: string;
  entityId: string;
  action: 'create' | 'update' | 'archive' | 'approve' | 'lock' | 'seed';
  summary: string;
  actorUid: string;
  actorEmail?: string;
  actorName?: string;
  createdAt?: unknown;
}

export interface CriticalItem {
  id: string;
  item: string;
  type: 'Coach' | 'Work' | 'Material' | 'Pending IDN' | 'Modification' | 'Certificate';
  subject: string;
  reason: string;
  daysOverdue: number;
  severity: 'Critical' | 'High' | 'Medium';
  supervisor: string;
  targetModule: NavSection;
  targetId?: string;
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'ta.cwm.myss@gmail.com';
export const BOOTSTRAPPED_ADMIN_EMAILS = [
  'ta.cwm.myss@gmail.com',
  'diya.coaching.mysuru@gmail.com',
] as const;

export function isBootstrappedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return BOOTSTRAPPED_ADMIN_EMAILS.some((e) => e === normalized);
}
