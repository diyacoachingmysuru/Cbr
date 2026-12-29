import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ShopDataProvider } from './context/ShopDataContext';
import { AuthScreen, PendingApprovalScreen } from './components/auth/AuthGate';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './components/modules/DashboardView';
import { CoachPositionView } from './components/modules/CoachPositionView';
import { MaterialView } from './components/modules/MaterialView';
import { WorkAllotmentView } from './components/modules/WorkAllotmentView';
import { ProgrammeView } from './components/modules/ProgrammeView';
import { DocumentsView, ModificationsView } from './components/modules/ModificationsAndDocsView';
import { StaffAttendanceView } from './components/modules/StaffAttendanceView';
import { CertificatesView, LeaveView } from './components/modules/LeaveAndCertsView';
import { SafetyQualityView } from './components/modules/SafetyQualityView';
import { MeetingReportView } from './components/modules/MeetingReportView';
import { SettingsMastersView } from './components/modules/SettingsMastersView';
import { ErrorBoundary } from './components/ui/Primitives';
import { getTodayIST } from './lib/date';
import { NavSection } from './types/cbr';

const WorkspaceApp: React.FC = () => {
  const { authReady, profileLoading, user, isApproved, effectiveRole } = useAuth();
  const [active, setActive] = useState<NavSection>('dashboard');
  const [selectedDate, setSelectedDate] = useState(getTodayIST());
  const [coachHistoryNo, setCoachHistoryNo] = useState<string | undefined>(undefined);

  if (!authReady || (user && profileLoading)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          {!authReady ? 'Loading CBR Shop Management...' : 'Verifying workshop access...'}
        </p>
      </div>
    );
  }

  if (!user) return <AuthScreen />;
  if (!isApproved) return <PendingApprovalScreen />;

  const openCoachHistory = (coachNo: string) => {
    setCoachHistoryNo(coachNo);
    setActive('coaches');
  };

  const restrictedForStaff = new Set<NavSection>(['materials', 'programme', 'modifications', 'documents', 'attendance', 'reports', 'settings']);
  const safeActive = effectiveRole === 'Staff' && restrictedForStaff.has(active) ? 'dashboard' : active;

  return (
    <ShopDataProvider>
      <AppShell
        active={safeActive}
        onNavigate={setActive}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        onGlobalOpenCoach={openCoachHistory}
      >
        {safeActive === 'dashboard' && (
          <DashboardView
            selectedDate={selectedDate}
            onNavigate={setActive}
            onOpenCoach={openCoachHistory}
          />
        )}
        {safeActive === 'coaches' && (
          <CoachPositionView
            selectedDate={selectedDate}
            initialCoachNo={coachHistoryNo}
            onClearInitial={() => setCoachHistoryNo(undefined)}
          />
        )}
        {safeActive === 'materials' && <MaterialView />}
        {safeActive === 'works' && <WorkAllotmentView selectedDate={selectedDate} />}
        {safeActive === 'programme' && <ProgrammeView />}
        {safeActive === 'modifications' && <ModificationsView />}
        {safeActive === 'documents' && <DocumentsView />}
        {safeActive === 'attendance' && <StaffAttendanceView selectedDate={selectedDate} />}
        {safeActive === 'leave' && <LeaveView />}
        {safeActive === 'certificates' && <CertificatesView />}
        {safeActive === 'safety' && <SafetyQualityView />}
        {safeActive === 'reports' && <MeetingReportView />}
        {safeActive === 'settings' && <SettingsMastersView />}
      </AppShell>
    </ShopDataProvider>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WorkspaceApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
