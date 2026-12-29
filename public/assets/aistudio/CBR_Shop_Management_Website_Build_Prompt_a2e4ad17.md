# CBR Shop Management: Website Build Prompt

Central Workshop, Mysuru · 29 December 2026

## How to use this

Open **Google AI Studio**, choose **Build**, and paste **Part A** as a web app. When it offers to enable Firebase, approve it. Then paste the stage prompts in **Part B** one at a time, testing each before the next. Use sample data until railway IT approves cloud storage of official records. Attendance, leave, certificates and alert limits are proposed here, so correct them to match shop practice.

## Part A: Master prompt

### A1. Role and goal

Build **CBR Shop Management**, a responsive, installable web application (PWA) for the Carriage Body Repair shop, Central Workshop, Ashokapuram, Mysuru (South Western Railway). It replaces separate Excel files and registers. One entry must update the dashboard, coach history and meeting report. The most important feature is the Meeting Report Generator.

Stack: a Google AI Studio Build mode full-stack web app using React, TypeScript and Tailwind CSS, with a server side for protected actions. Use Cloud Firestore for data, Firebase Authentication for sign-in, Recharts, Framer Motion, and Excel and PDF export. Deploy to Cloud Run. Never put secret keys in browser code.

Design the Firestore collections before building screens. Use transactions to block duplicate indent numbers and duplicate open coach visits. Calculate balances and dashboard totals from the source records, and load large lists page by page.

File uploads need Firebase Storage, which the free Starter Tier does not include. Until it is enabled, save a link to each document instead of the file.

### A2. Visual design: colourful, 3D, glossy

- Background: soft gradient from pale sky blue to lavender in light mode; deep navy in dark mode.
- Cards: 16 px rounded corners, gradient fill, glossy top highlight, layered soft shadow, slight lift and tilt on hover.
- Buttons: raised 3D pill buttons that visibly press down when clicked.
- Module colours: Coach blue, Material orange, Work green, Programme purple, Modifications teal, Documents indigo, Staff pink, Reports gold.
- Status colours, always with a text label and icon: red Critical or Overdue, amber Pending or Due Soon, blue In Progress, green Completed or Valid, grey Not Started.
- Charts: glossy gradient bars and donuts with tooltips. Click any segment to open the matching records.
- Motion: count-up numbers, smooth page transitions, shimmer while loading. Respect the reduced-motion setting.
- Tables: keep flat, high-contrast and easy to read. Apply 3D effects to cards and buttons, not to table text.
- Font: Inter or a similar clear font, at least 14 px.

### A3. Layout and interaction

- Desktop: collapsible left sidebar with icons; top bar with global search (coach number, PL number, indent, letter, staff), date picker, notifications, theme switch and profile.
- Mobile: bottom bar (Home, Coaches, Work, Reports, More), large touch targets, tables turn into cards.
- Every table: search, column filters, sorting, pagination, sticky header, column chooser, Excel and PDF export.
- Every record: view, edit, history of changes. Ask for confirmation before delete, and archive instead of erasing.
- Show clear empty, loading, error and success states.

### A4. Roles and security

| Role | Can do |
| --- | --- |
| Administrator | Everything, including users, masters and backup |
| SSE / Shop In-charge | View all, approve leave and work, generate reports |
| Supervisor | Allot work, update progress, mark squad attendance, apply for leave |
| Staff | View own work, attendance and certificates, update permitted progress fields, apply for leave |

Enforce these rules with Firestore Security Rules and server-side checks, not only by hiding menus. Keep an audit log of who changed what and when. Offer email and password sign-in as well as Google Sign-In. Only accounts that the Administrator has approved may see any data.

### A5. Navigation

Dashboard, Coach Position, Material Management, Work Allotment, Coach Programme, Modifications, Documents, Staff and Attendance, Leave, Certificates, Safety and Quality, Reports, Settings and Masters.

### A6. Dashboard (micro detail)

Filters at top: date, supervisor, coach type. Every card and row opens its detail.

**Row 1, KPI cards:** coaches in shop, incoming today, lifted today, lowered today, MLR, ineffective, conversion, pending works, pending indents, staff present, certificates expiring.

**Row 2, Critical Items panel** (red glossy header, sorted by severity then age). Columns: item, type, coach or staff, reason, days overdue, responsible supervisor, action button. Default rules, editable in Settings:

- Coach older than 15 days in shop, or past its planned lowering date.
- Work past its target date.
- Material with a pending balance that affects a programmed coach.
- Receipt without an IDN for more than 7 days.
- Modification instruction not implemented after 30 days.
- Certificate expired, or expiring within 30 days.

**Row 3, Coach Position table:** coach number, type, AC or Non-AC, programme (POH, MLR, other), incoming date, lifting date, lowering date, stage, percent complete, ageing in days, supervisor, status. Beside it, a stage pipeline: Components received, Pre-survey, Manufacture or repair, Final assembly, Inspection, Rework, Ready for dispatch.

**Row 4:** today’s programme (planned, completed, balance), monthly planned versus actual chart, incoming versus outgoing trend.

**Row 5:** staff attendance donut and table by supervisor (strength, present, absent, leave, duty, late); supervisors on leave today and in the next 7 days, with the acting in-charge.

**Row 6:** certificates expiring in 30, 60 and 90 days; material position; modification compliance; recent letters; holidays and safety meetings coming up.

### A7. Modules and fields

**Coach Position.** Fields: coach number (required), coach type, AC or Non-AC, programme, category (incoming, lifting, lowering, ineffective, conversion, MLR), dates, conversion details, ineffective reason, stage, remarks. Rules: lifting date cannot precede incoming date; lowering cannot precede lifting; no duplicate open visit for one coach. Ageing = today minus incoming date, stopping at dispatch. Coach history page shows every visit, work, modification, material and letter.

**Material Management.** Indent number (unique), stock (S1313) or non-stock (S1302), PL number, description, unit, quantity, indent date, coach number, approval stage, PO number, receipt quantity and date, IDN number and date. Allow several receipts per indent. Balance = indent quantity minus total received. Status: Pending, Partially Received, Completed.

**Work Allotment.** Date (automatic), coach, type, supervisor, one or more staff, one or more works from the work master, description, target date, priority, status, percent, photos, remarks. Offer Copy previous day. Warn if a staff member is absent, on leave or lacks a required valid certificate.

**Coach Programme.** Monthly calendar that excludes Sundays and declared holidays. Drag coach numbers onto dates. Record actual lifting and lowering. Show planned, actual, balance, delay days and reason.

**Modifications.** Instruction number, date, subject, source (RCF, RDSO, HQ, other), coach types, coach numbers, description, attachment, status per coach, completion date.

**Documents.** Letter number, date, subject, department, category (RDSO, RCF, HQ, CWM or AWM, Stores, Contract, Inspection, CAI and manuals, E-office, Internal), coach, PL number, PDF, Word or Excel file, remarks. Search on all fields.

**Staff and Attendance.** Employee ID, name, designation, trade, squad, supervisor, phone, date of joining, active flag. Daily codes: Present, Absent, Casual Leave, Other Leave, Sick, On Duty, Training, Rest. Bulk mark a squad, then lock the day after SSE approval. Monthly muster sheet with totals.

**Leave.** Applicant, type, from, to, days, reason, acting in-charge (required for supervisors), status: Applied, Approved, Rejected, Cancelled. Show a leave calendar and warn about overlapping supervisor leave.

**Certificates.** Staff, certificate type (welder competency, safety, first aid, working at height, IMS training, periodic medical fitness), number, issuer, issue date, expiry date, file. Status: Valid, Due Soon, Expired. For medical records store only fitness status and due date.

**Safety and Quality.** PPE issue register, safety committee meetings and action items, accident and near-miss reports, first aid box checks, non-conformities with corrective action, scrap disposal (DS-8).

**Settings and Masters.** Users, roles, squads, coach types, programmes, work master, holidays, alert limits, leave types, certificate types, backup export.

### A8. Work master (seed data)

Codes are CBR/IMSR numbers: 101 Roof ventilator; 102 Gutter moulding; 103 Destination board bracket; 104 Window bar; 105 Foot board; 106 Battery box; 107 Main door; 108 Shutter unit; 109 Berths strip and fit; 111 Compreg flooring; 112 PVC flooring; 113 Door way plate; 114 Interior panelling and ceiling; 116 Sliding door and rolling shutter; 117 Lavatory stainless steel inlay; 118 Lavatory PVC flooring; 119 Western commode; 120 Water service; 121 Flush out cock; 122 Lavatory repairs; 123 Commode chute; 125 Electrical carpentry; 128 Bio digester tank; 129 Saw mill cutting; 130 Air exhauster.

Also add without codes: seat bracket, wire mesh, chequered sheet, LHB door, EPPFS, painting and finishing. Each work shows its safety precautions and required PPE, entered by the Administrator.

### A9. Meeting Report Generator

Choose date range, coach type, supervisor and sections by checkbox: coach summary; incoming, lifting, lowering; AC and Non-AC; ineffective and conversion; MLR; material; pending IDNs; work allotment; staff progress; planned versus actual; modification compliance; pending letters; critical items; attendance; supervisor leave; certificates.

Show a preview with summary figures first, then charts and tables. Allow a remarks box per section, saved presets such as Daily Meeting, and download as A4 PDF and multi-sheet Excel with date, preparer and page numbers.

### A10. Quality checks

Dates in DD/MM/YYYY, India time. Totals on the dashboard, module pages and report must match. Include realistic but fictitious sample data: 40 coaches, 8 supervisors, 60 staff, 100 work entries. Never use real names or phone numbers.

## Part B: Stage prompts

1. Using the master prompt, build only the design system, login, roles, navigation, masters and Firestore collections with Security Rules.
2. Add Coach Position and coach history, with validations and sample data.
3. Add Work Allotment and Coach Programme.
4. Add Staff and Attendance, Leave and Certificates.
5. Add Material Management, Modifications, Documents and Safety and Quality.
6. Complete the Dashboard and Critical Items using live data from all modules.
7. Add the Meeting Report Generator with PDF and Excel export.
8. Test every role on desktop and mobile. Check that totals match, staff cannot see restricted data, and fix any faults found.
