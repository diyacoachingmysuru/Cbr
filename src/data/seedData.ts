import {
  AttendanceCode,
  CoachCategory,
  CoachStage,
  DEFAULT_SETTINGS,
  DEFAULT_WORK_MASTER,
  DOC_CATEGORIES,
  SafetyRecordType,
} from '../types/cbr';
import { addDaysISO, getTodayIST, isSunday, sanitizeId } from '../lib/date';

const FIRST_NAMES = [
  'Arjun', 'Raghav', 'Mahesh', 'Santosh', 'Naveen', 'Prakash', 'Harish', 'Deepak',
  'Kiran', 'Shankar', 'Vinay', 'Mohan', 'Ramesh', 'Suresh', 'Dinesh', 'Ganesh',
  'Nitin', 'Pavan', 'Rohit', 'Chetan', 'Anand', 'Bharath', 'Karthik', 'Girish',
  'Ashok', 'Rajesh', 'Vikram', 'Sudhir', 'Umesh', 'Yogesh', 'Prasad', 'Manoj',
  'Satish', 'Kishore', 'Lokesh', 'Vasant', 'Surya', 'Devaraj', 'Hemant', 'Nikhil',
];

const LAST_NAMES = [
  'Rao', 'Nair', 'Gowda', 'Kulkarni', 'Shetty', 'Menon', 'Bhat', 'Joshi',
  'Murthy', 'Patil', 'Desai', 'Iyer', 'Hegde', 'Verma', 'Kamble', 'Nayak',
];

const TRADES = ['Carpenter', 'Welder', 'Fitter', 'Painter', 'Trimmer', 'Sheet Metal', 'Machinist', 'Plumber'];
const COACH_TYPES = ['LWSCN', 'LWACCN', 'LWACCW', 'LWS', 'LSLRD', 'WGSCN', 'WGACCN', 'GS', 'SLR'];

function pickName(i: number): string {
  return `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 3 + Math.floor(i / FIRST_NAMES.length)) % LAST_NAMES.length]}`;
}

export interface GeneratedSeed {
  supervisors: Record<string, unknown>[];
  staff: Record<string, unknown>[];
  coaches: Record<string, unknown>[];
  openCoachLocks: Record<string, unknown>[];
  works: Record<string, unknown>[];
  indents: Record<string, unknown>[];
  indentLocks: Record<string, unknown>[];
  programmes: Record<string, unknown>[];
  modifications: Record<string, unknown>[];
  documents: Record<string, unknown>[];
  attendanceDays: Record<string, unknown>[];
  leaves: Record<string, unknown>[];
  certificates: Record<string, unknown>[];
  safety: Record<string, unknown>[];
  presets: Record<string, unknown>[];
}

export function buildSampleSeedData(adminUid: string): GeneratedSeed {
  const today = getTodayIST();
  const month = today.slice(0, 7);

  // 8 Supervisors
  const supervisors = Array.from({ length: 8 }, (_, i) => {
    const id = `sup_${String(i + 1).padStart(2, '0')}`;
    const squad = DEFAULT_SETTINGS.squads[i];
    return {
      id,
      employeeId: `SWR-MYS-S${101 + i}`,
      name: `SSE/JE ${pickName(i)}`,
      designation: i < 2 ? 'SSE (CBR)' : 'JE (CBR)',
      trade: i % 2 === 0 ? 'Mechanical' : 'Carriage Body',
      squad,
      roleType: 'Supervisor',
      supervisorId: '',
      supervisorName: '',
      phone: `98000-001${String(i + 10).padStart(2, '0')}`,
      dateOfJoining: `${2008 + (i % 10)}-${String((i % 9) + 1).padStart(2, '0')}-15`,
      userId: '',
      active: true,
      archived: false,
      createdBy: adminUid,
    };
  });

  // 60 Staff distributed across 8 squads
  const staff = Array.from({ length: 60 }, (_, i) => {
    const supIdx = i % 8;
    const sup = supervisors[supIdx];
    const id = `stf_${String(i + 1).padStart(3, '0')}`;
    return {
      id,
      employeeId: `SWR-MYS-T${2001 + i}`,
      name: pickName(i + 8),
      designation: i % 4 === 0 ? 'Tech-I' : i % 3 === 0 ? 'Tech-II' : 'Tech-III',
      trade: TRADES[i % TRADES.length],
      squad: sup.squad as string,
      roleType: 'Staff',
      supervisorId: sup.id as string,
      supervisorName: sup.name as string,
      phone: `98000-02${String(i + 10).padStart(3, '0')}`,
      dateOfJoining: `${2012 + (i % 11)}-${String((i % 12) + 1).padStart(2, '0')}-01`,
      userId: '',
      active: true,
      archived: false,
      createdBy: adminUid,
    };
  });

  // 40 Coaches (30 open in shop, 10 recently dispatched for trend charts)
  const stages: CoachStage[] = [
    'Components received',
    'Pre-survey',
    'Manufacture or repair',
    'Final assembly',
    'Inspection',
    'Rework',
    'Ready for dispatch',
  ];

  const coaches: Record<string, unknown>[] = [];
  const openCoachLocks: Record<string, unknown>[] = [];

  for (let i = 0; i < 40; i++) {
    const id = `coach_${String(i + 1).padStart(3, '0')}`;
    const cType = COACH_TYPES[i % COACH_TYPES.length];
    const isAC = cType.includes('AC');
    const isOpen = i < 30;
    const coachNumber = `SWR-${21000 + i * 17}`;
    const sup = supervisors[i % 8];

    // Varied ageing so critical rules trigger cleanly
    let incomingOffset: number;
    if (isOpen) {
      if (i < 5) incomingOffset = -(18 + i * 3); // overdue >15 days
      else if (i < 8) incomingOffset = 0; // incoming today!
      else incomingOffset = -(1 + (i % 14));
    } else {
      incomingOffset = -(20 + (i % 14));
    }

    const incomingDate = addDaysISO(today, incomingOffset);
    const liftingDate = i < 2 ? today : incomingOffset <= -2 ? addDaysISO(incomingDate, 2) : '';
    const plannedLoweringDate =
      i < 4
        ? addDaysISO(today, -(2 + i))
        : isOpen
        ? addDaysISO(incomingDate, 12)
        : addDaysISO(incomingDate, 11);
    const loweringDate =
      !isOpen
        ? addDaysISO(incomingDate, 11)
        : i >= 8 && i <= 10
        ? today
        : i >= 22 && i < 26
        ? addDaysISO(today, -1)
        : '';
    const dispatchDate = !isOpen ? addDaysISO(today, -(i - 29)) : '';

    let programme = 'POH';
    let category: CoachCategory = 'Incoming';
    if (i % 9 === 0) {
      programme = 'MLR';
      category = 'MLR';
    } else if (i % 11 === 0) {
      programme = 'Conversion';
      category = 'Conversion';
    } else if (i === 4 || i === 13) {
      category = 'Ineffective';
    } else if (liftingDate === today) {
      category = 'Lifting';
    } else if (loweringDate === today) {
      category = 'Lowering';
    }

    const stage = !isOpen ? 'Ready for dispatch' : stages[i % stages.length];
    const percentComplete = !isOpen
      ? 100
      : Math.min(95, Math.max(10, (stages.indexOf(stage) + 1) * 14 + (i % 6)));

    coaches.push({
      id,
      coachNumber,
      coachType: cType,
      acType: isAC ? 'AC' : 'Non-AC',
      programme,
      category,
      incomingDate,
      plannedLoweringDate,
      liftingDate,
      loweringDate,
      dispatchDate,
      stage,
      percentComplete,
      supervisorId: sup.id as string,
      supervisorName: sup.name as string,
      conversionDetails: programme === 'Conversion' ? 'Convert vestibule frame & LED destination panel' : '',
      ineffectiveReason: category === 'Ineffective' ? 'Awaiting sole-bar structural plate & bogie bolster clearance' : '',
      remarks: i < 4 ? 'Critical follow-up required in morning meeting.' : 'Routine shop repair in progress.',
      isOpen,
      archived: false,
      createdBy: adminUid,
    });

    if (isOpen) {
      const lockKey = sanitizeId(coachNumber.toUpperCase());
      openCoachLocks.push({
        key: lockKey,
        refId: id,
        createdBy: adminUid,
      });
    }
  }

  // 100 Work Allotment entries
  const works: Record<string, unknown>[] = Array.from({ length: 100 }, (_, i) => {
    const coach = coaches[i % 30];
    const sup = supervisors[i % 8];
    const wm = DEFAULT_WORK_MASTER[i % DEFAULT_WORK_MASTER.length];
    const s1 = staff[i % 60];
    const s2 = staff[(i + 7) % 60];
    const dateOffset = i < 20 ? 0 : -(1 + (i % 7));
    const date = addDaysISO(today, dateOffset);
    const isOverdue = i < 12;
    const isCompleted = !isOverdue && i % 3 === 0;
    const targetDate = isOverdue ? addDaysISO(today, -(1 + (i % 5))) : addDaysISO(today, 2 + (i % 6));
    const status = isCompleted
      ? 'Completed'
      : isOverdue
      ? 'Overdue'
      : i % 5 === 0
      ? 'Pending'
      : i % 7 === 0
      ? 'Not Started'
      : 'In Progress';

    return {
      id: `wrk_${String(i + 1).padStart(3, '0')}`,
      date,
      coachId: coach.id as string,
      coachNumber: coach.coachNumber as string,
      coachType: coach.coachType as string,
      supervisorId: sup.id as string,
      supervisorName: sup.name as string,
      staffIds: [s1.id as string, s2.id as string],
      staffNames: [s1.name as string, s2.name as string],
      assignedUids: [],
      workCodes: wm.code ? [wm.code] : [],
      workTitles: [wm.title],
      description: `${wm.title} inspection and repair on bay ${(i % 6) + 1}.`,
      targetDate,
      priority: isOverdue ? 'Critical' : i % 4 === 0 ? 'High' : i % 3 === 0 ? 'Medium' : 'Low',
      status,
      percentComplete: isCompleted ? 100 : isOverdue ? 45 : 30 + (i % 55),
      photoLinks: [],
      remarks: isOverdue ? 'Material delay flagged to SSE.' : '',
      archived: false,
      createdBy: adminUid,
    };
  });

  // 24 Material Indents (mix of S1313 stock and S1302 non-stock)
  const matItems = [
    { desc: 'Stainless steel inlay sheet 1.2mm', unit: 'Sqm', pl: '30640112' },
    { desc: 'Compreg flooring board 12mm', unit: 'Nos', pl: '30641208' },
    { desc: 'PVC flooring roll anti-skid 2mm', unit: 'Mtr', pl: '30642345' },
    { desc: 'Bio-digester retention tank rubber gasket', unit: 'Set', pl: '30645801' },
    { desc: 'LHB sliding door roller carriage', unit: 'Nos', pl: '30647720' },
    { desc: 'Western commode SS assembly', unit: 'Nos', pl: '30648814' },
    { desc: 'Roof ventilator louver frame', unit: 'Nos', pl: '30649905' },
    { desc: 'Shutter unit spring tension box', unit: 'Nos', pl: '30650112' },
    { desc: 'Aluminium gutter moulding 4m', unit: 'Len', pl: '30651204' },
    { desc: 'Berth cushion foam fire-retardant', unit: 'Nos', pl: '30652398' },
    { desc: 'Flush out cock brass 25mm', unit: 'Nos', pl: '30653411' },
    { desc: 'Air exhauster roof cowl', unit: 'Nos', pl: '30654567' },
  ];

  const indents: Record<string, unknown>[] = [];
  const indentLocks: Record<string, unknown>[] = [];

  for (let i = 0; i < 24; i++) {
    const id = `ind_${String(i + 1).padStart(3, '0')}`;
    const m = matItems[i % matItems.length];
    const isStock = i % 2 === 0;
    const indentNumber = `${isStock ? 'S1313' : 'S1302'}/26-27/${String(401 + i)}`;
    const indentQty = 20 + (i % 6) * 10;
    const indentDate = addDaysISO(today, -(6 + i));
    const coach = coaches[i % 15];

    const receipts: Record<string, unknown>[] = [];
    if (i % 4 === 0) {
      // Completed
      receipts.push({
        id: `rcp_${i}_1`,
        qty: indentQty,
        date: addDaysISO(today, -3),
        idnNumber: `IDN/MYS/${900 + i}`,
        idnDate: addDaysISO(today, -2),
        remarks: 'Full quantity accepted',
      });
    } else if (i % 3 === 0) {
      // Partial with missing IDN > 7 days for first few!
      const q1 = Math.floor(indentQty / 2);
      receipts.push({
        id: `rcp_${i}_1`,
        qty: q1,
        date: addDaysISO(today, i < 10 ? -11 : -4),
        idnNumber: i < 10 ? '' : `IDN/MYS/${800 + i}`,
        idnDate: i < 10 ? '' : addDaysISO(today, -3),
        remarks: i < 10 ? 'Awaiting IDN from Stores' : 'Part supply',
      });
    }

    const totalReceived = receipts.reduce((s, r) => s + Number(r.qty || 0), 0);
    const balance = Math.max(0, indentQty - totalReceived);
    const status = totalReceived === 0 ? 'Pending' : balance === 0 ? 'Completed' : 'Partially Received';

    indents.push({
      id,
      indentNumber,
      indentType: isStock ? 'S1313' : 'S1302',
      plNumber: m.pl,
      description: m.desc,
      unit: m.unit,
      indentQty,
      indentDate,
      coachNumber: coach.coachNumber as string,
      approvalStage: status === 'Completed' ? 'Closed' : i % 2 === 0 ? 'PO Placed' : 'Accounts Vetting',
      poNumber: i % 3 !== 1 ? `PO/SWR/26/${1200 + i}` : '',
      receipts,
      totalReceived,
      balance,
      status,
      remarks: balance > 0 ? 'Impacts programmed coach schedule' : '',
      archived: false,
      createdBy: adminUid,
    });

    indentLocks.push({
      key: sanitizeId(indentNumber.toUpperCase()),
      refId: id,
      createdBy: adminUid,
    });
  }

  // 22 Coach Programme entries across current month (skip Sundays & holidays)
  const holidaySet = new Set(DEFAULT_SETTINGS.holidays.map((h) => h.date));
  const workingDates: string[] = [];
  for (let d = 1; d <= 28; d++) {
    const dt = `${month}-${String(d).padStart(2, '0')}`;
    if (!isSunday(dt) && !holidaySet.has(dt)) workingDates.push(dt);
  }
  const actions: ('Lifting' | 'Lowering' | 'Dispatch')[] = ['Lifting', 'Lowering', 'Dispatch'];
  const programmes = Array.from({ length: 22 }, (_, i) => {
    const dt = i < 4 ? today : workingDates[i % workingDates.length];
    const coach = coaches[i % 25];
    const completed = i % 3 === 0;
    const delayed = !completed && dt < today;
    return {
      id: `prg_${String(i + 1).padStart(3, '0')}`,
      month,
      date: dt,
      coachId: coach.id as string,
      coachNumber: coach.coachNumber as string,
      coachType: coach.coachType as string,
      plannedAction: actions[i % 3],
      actualDate: completed ? dt : '',
      delayDays: delayed ? 2 + (i % 4) : 0,
      delayReason: delayed ? 'Awaiting material / paint booth clearance' : '',
      status: completed ? 'Completed' : delayed ? 'Delayed' : 'Planned',
      supervisorId: coach.supervisorId as string,
      archived: false,
      createdBy: adminUid,
    };
  });

  // 10 Modifications
  const modSources: ('RCF' | 'RDSO' | 'HQ' | 'Other')[] = ['RCF', 'RDSO', 'HQ', 'Other'];
  const modSubjects = [
    'Emergency egress window latch reinforcement',
    'Bio-toilet retention tank splash guard retrofit',
    'LED destination board bracket standardisation',
    'Roof air exhauster vibration pad replacement',
    'LHB vestibule handrail anti-slip sleeve',
    'Battery box ventilation louver upgrade',
    'Fire-retardant PVC seam sealant revision',
    'Sliding door hydraulic damper bracket fix',
    'Lavatory SS inlay corner drain modification',
    'Berth safety rail lock pin upgrade',
  ];
  const modifications = modSubjects.map((subject, i) => ({
    id: `mod_${String(i + 1).padStart(2, '0')}`,
    instructionNumber: `${modSources[i % 4]}/MI/2026/${104 + i}`,
    date: addDaysISO(today, i < 4 ? -(35 + i * 5) : -(8 + i * 2)),
    subject,
    source: modSources[i % 4],
    coachTypes: [COACH_TYPES[i % 5], COACH_TYPES[(i + 2) % 6]],
    coachStatuses: [0, 1, 2, 3].map((k) => ({
      coachNumber: coaches[(i * 2 + k) % 24].coachNumber as string,
      status: (k === 0 || i > 5) ? 'Completed' : k === 1 ? 'In Progress' : 'Pending',
      completionDate: (k === 0 || i > 5) ? addDaysISO(today, -2) : '',
    })),
    description: `Apply workshop technical circular procedure for ${subject.toLowerCase()}.`,
    attachmentUrl: 'https://indianrailways.gov.in',
    remarks: i < 4 ? 'Pending compliance past 30 days on marked coaches.' : '',
    archived: false,
    createdBy: adminUid,
  }));

  // 16 Documents & Letters
  const documents = Array.from({ length: 16 }, (_, i) => {
    const cat = DOC_CATEGORIES[i % DOC_CATEGORIES.length];
    return {
      id: `doc_${String(i + 1).padStart(3, '0')}`,
      letterNumber: `SWR/MYS/CBR/${2026}/${300 + i}`,
      date: addDaysISO(today, -(i * 2 + 1)),
      subject: `${cat} circular regarding ${modSubjects[i % modSubjects.length].toLowerCase()}`,
      department: cat === 'Stores' ? 'Stores Dept' : 'Mechanical / CWM',
      category: cat,
      coachNumber: coaches[i % 20].coachNumber as string,
      plNumber: i % 2 === 0 ? matItems[i % matItems.length].pl : '',
      fileUrl: 'https://indianrailways.gov.in',
      fileType: (['PDF', 'Word', 'Excel', 'Link'] as const)[i % 4],
      status: (i < 6 ? 'Pending' : i < 11 ? 'Action Taken' : 'Closed') as 'Pending' | 'Action Taken' | 'Closed',
      remarks: i < 4 ? 'Reply due before weekly review meeting.' : '',
      archived: false,
      createdBy: adminUid,
    };
  });

  // 10 days Attendance ending today
  const attendanceDays: Record<string, unknown>[] = [];
  const allEmployees = [...supervisors, ...staff];
  for (let d = 9; d >= 0; d--) {
    const date = addDaysISO(today, -d);
    if (isSunday(date)) continue;
    const records: Record<string, AttendanceCode> = {};
    const lateStaffIds: string[] = [];
    allEmployees.forEach((emp, idx) => {
      const id = emp.id as string;
      const hash = (idx * 7 + d * 13) % 29;
      if (hash === 0) records[id] = 'A';
      else if (hash === 1) records[id] = 'CL';
      else if (hash === 2) records[id] = 'S';
      else if (hash === 3) records[id] = 'OD';
      else if (hash === 4) records[id] = 'OL';
      else if (hash === 5) records[id] = 'T';
      else if (hash === 6) records[id] = 'R';
      else records[id] = 'P';
      if (records[id] === 'P' && (idx + d) % 19 === 0) lateStaffIds.push(id);
    });
    attendanceDays.push({
      id: date,
      date,
      locked: d > 1,
      lockedBy: d > 1 ? 'SSE (CBR)' : '',
      lockedAt: d > 1 ? `${date}T17:30:00Z` : '',
      records,
      lateStaffIds,
      updatedBy: adminUid,
    });
  }

  // 10 Leave Applications (including 2 supervisors on leave today / next 7 days!)
  const leaves = [
    {
      id: 'lve_001',
      applicantId: supervisors[1].id,
      applicantName: supervisors[1].name,
      applicantRole: 'Supervisor',
      leaveType: 'Casual Leave',
      fromDate: today,
      toDate: addDaysISO(today, 2),
      days: 3,
      reason: 'Family function at Bengaluru',
      actingInChargeId: supervisors[2].id,
      actingInChargeName: supervisors[2].name,
      status: 'Approved',
      approvedBy: 'SSE In-charge',
      approvedAt: addDaysISO(today, -2),
      userId: adminUid,
      archived: false,
      createdBy: adminUid,
    },
    {
      id: 'lve_002',
      applicantId: supervisors[4].id,
      applicantName: supervisors[4].name,
      applicantRole: 'Supervisor',
      leaveType: 'LAP',
      fromDate: addDaysISO(today, 2),
      toDate: addDaysISO(today, 6),
      days: 5,
      reason: 'Personal travel',
      actingInChargeId: supervisors[5].id,
      actingInChargeName: supervisors[5].name,
      status: 'Approved',
      approvedBy: 'SSE In-charge',
      approvedAt: addDaysISO(today, -1),
      userId: adminUid,
      archived: false,
      createdBy: adminUid,
    },
    ...Array.from({ length: 8 }, (_, i) => {
      const emp = staff[i * 4];
      return {
        id: `lve_${String(i + 3).padStart(3, '0')}`,
        applicantId: emp.id,
        applicantName: emp.name,
        applicantRole: 'Staff',
        leaveType: DEFAULT_SETTINGS.leaveTypes[i % DEFAULT_SETTINGS.leaveTypes.length],
        fromDate: addDaysISO(today, i - 2),
        toDate: addDaysISO(today, i),
        days: 3,
        reason: 'Personal / medical leave request',
        actingInChargeId: '',
        actingInChargeName: '',
        status: i < 4 ? 'Applied' : i < 7 ? 'Approved' : 'Rejected',
        approvedBy: i >= 4 ? 'SSE In-charge' : '',
        approvedAt: i >= 4 ? addDaysISO(today, -1) : '',
        userId: adminUid,
        archived: false,
        createdBy: adminUid,
      };
    }),
  ];

  // 28 Certificates & Periodic Medical Fitness (expiry across expired, 30, 60, 90, valid)
  const certificates = Array.from({ length: 28 }, (_, i) => {
    const emp = staff[i % 60];
    const cType = DEFAULT_SETTINGS.certificateTypes[i % DEFAULT_SETTINGS.certificateTypes.length];
    const isMedical = cType === 'Periodic Medical Fitness';
    let expiryOffset = 180;
    if (i < 4) expiryOffset = -(5 + i * 7); // expired
    else if (i < 9) expiryOffset = 6 + i * 2; // within 30 days
    else if (i < 14) expiryOffset = 38 + (i % 5) * 4; // 31-60 days
    else if (i < 19) expiryOffset = 66 + (i % 5) * 4; // 61-90 days
    else expiryOffset = 140 + i * 5;

    return {
      id: `crt_${String(i + 1).padStart(3, '0')}`,
      staffId: emp.id as string,
      staffName: emp.name as string,
      certType: cType,
      number: isMedical ? `PME-${2600 + i}` : `CERT/MYS/${500 + i}`,
      issuer: isMedical ? 'Railway Hospital Mysuru' : 'BTC Mysuru / SWR',
      issueDate: addDaysISO(today, expiryOffset - 365),
      expiryDate: addDaysISO(today, expiryOffset),
      fitnessStatus: isMedical ? (i === 1 ? 'Temporary Unfit' : 'Fit') : '',
      fileUrl: '',
      userId: '',
      remarks: isMedical ? 'Fitness status and due date recorded only.' : '',
      archived: false,
      createdBy: adminUid,
    };
  });

  // 18 Safety & Quality records
  const safetyTypes: SafetyRecordType[] = [
    'PPE Issue',
    'Safety Meeting',
    'Accident/Near-Miss',
    'First Aid Box',
    'Non-Conformity',
    'Scrap DS-8',
  ];
  const safety = Array.from({ length: 18 }, (_, i) => {
    const rType = safetyTypes[i % safetyTypes.length];
    return {
      id: `saf_${String(i + 1).padStart(3, '0')}`,
      recordType: rType,
      date: addDaysISO(today, i % 6 === 1 ? (4 + i) : -(i * 2)),
      title:
        rType === 'Safety Meeting'
          ? `Shop Safety Committee Review #${20 + i}`
          : rType === 'PPE Issue'
          ? `Issued welding gloves & goggles — Batch ${i + 1}`
          : rType === 'Accident/Near-Miss'
          ? `Loose scaffolding clamp noticed at Bay ${(i % 5) + 1}`
          : rType === 'First Aid Box'
          ? `Monthly First Aid Box inspection — Zone ${(i % 3) + 1}`
          : rType === 'Non-Conformity'
          ? `PVC seam weld gap observed on ${coaches[i % 15].coachNumber}`
          : `DS-8 disposal lot — ferrous & SS offcuts`,
      referenceNo: `SAF/26/${400 + i}`,
      personOrArea: DEFAULT_SETTINGS.squads[i % 8],
      actionItem: 'Verify corrective action during SSE morning round.',
      targetDate: addDaysISO(today, 3 + (i % 7)),
      status: (i < 5 ? 'Open' : i < 10 ? 'In Progress' : 'Completed') as 'Open' | 'In Progress' | 'Closed' | 'Completed',
      severity: (i % 5 === 0 ? 'Critical' : i % 4 === 0 ? 'High' : i % 3 === 0 ? 'Medium' : 'Low') as 'Low' | 'Medium' | 'High' | 'Critical',
      remarks: '',
      archived: false,
      createdBy: adminUid,
    };
  });

  // 2 Report Presets
  const presets = [
    {
      id: 'preset_daily_meeting',
      name: 'Daily Meeting',
      sections: [
        'coachSummary',
        'movement',
        'acNonAc',
        'criticalItems',
        'workAllotment',
        'plannedVsActual',
        'attendance',
        'supervisorLeave',
        'material',
        'pendingIdns',
      ],
      remarks: {
        criticalItems: 'Prioritise overdue coaches and pending IDNs above 7 days.',
      },
      createdBy: adminUid,
    },
    {
      id: 'preset_weekly_sse',
      name: 'Weekly SSE Review',
      sections: [
        'coachSummary',
        'movement',
        'acNonAc',
        'ineffectiveConversion',
        'mlr',
        'material',
        'pendingIdns',
        'workAllotment',
        'staffProgress',
        'plannedVsActual',
        'modifications',
        'pendingLetters',
        'criticalItems',
        'attendance',
        'supervisorLeave',
        'certificates',
      ],
      remarks: {},
      createdBy: adminUid,
    },
  ];

  return {
    supervisors,
    staff,
    coaches,
    openCoachLocks,
    works,
    indents,
    indentLocks,
    programmes,
    modifications,
    documents,
    attendanceDays,
    leaves,
    certificates,
    safety,
    presets,
  };
}
