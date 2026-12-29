/**
 * Security Rules verification specification for CBR Shop Management.
 * Covers the 12 adversarial cases defined in security_spec.md.
 */
export const SECURITY_TEST_CASES = [
  { id: 1, name: 'Unapproved user read /coaches', expect: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified admin email write /masters/settings', expect: 'PERMISSION_DENIED' },
  { id: 3, name: 'Self-signup with role=Administrator approved=true', expect: 'PERMISSION_DENIED' },
  { id: 4, name: 'Staff elevates own role to SSE', expect: 'PERMISSION_DENIED' },
  { id: 5, name: 'Staff lists /staff to read colleague phone numbers', expect: 'PERMISSION_DENIED' },
  { id: 6, name: 'Staff reads another user leave request', expect: 'PERMISSION_DENIED' },
  { id: 7, name: 'Staff shadow-updates priority on assigned work', expect: 'PERMISSION_DENIED' },
  { id: 8, name: 'Supervisor injects unknown ghost field into /coaches', expect: 'PERMISSION_DENIED' },
  { id: 9, name: 'Supervisor injects 1.5KB junk document ID', expect: 'PERMISSION_DENIED' },
  { id: 10, name: 'Supervisor forges client updatedAt timestamp', expect: 'PERMISSION_DENIED' },
  { id: 11, name: 'Supervisor updates or deletes /auditLogs entry', expect: 'PERMISSION_DENIED' },
  { id: 12, name: 'Supervisor creates coach with percentComplete=150', expect: 'PERMISSION_DENIED' },
] as const;
