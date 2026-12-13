import React, { lazy, Suspense } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import ErrorBoundary from './components/ErrorBoundary';
import { EmptyState, ErrorState, LoadingState } from './components/ui';
import { Toaster } from 'react-hot-toast';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const NoticeBoard = lazy(() => import('./pages/NoticeBoard'));
const FeedbackPage = lazy(() => import('./pages/FeedbackPage'));
const SkillsPage = lazy(() => import('./pages/SkillsPage'));
const RoomBooking = lazy(() => import('./pages/RoomBooking'));
const GrievancePage = lazy(() => import('./pages/GrievancePage'));
const AttendancePage = lazy(() => import('./features/Attendance'));
const SchedulePage = lazy(() => import('./pages/SchedulePage'));
const DepartmentsPage = lazy(() => import('./pages/DepartmentsPage'));
const DepartmentDetailPage = lazy(() => import('./pages/DepartmentDetailPage'));
const CourseDetailPage = lazy(() => import('./pages/CourseDetailPage'));
const AdminUploadPage = lazy(() => import('./pages/UserManagement'));
const AcademicsPage = lazy(() => import('./pages/AcademicsPage'));
const FeesPage = lazy(() => import('./pages/FeesPage'));
const AdmissionsPage = lazy(() => import('./pages/AdmissionsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const AdmissionApplyPage = lazy(() => import('./pages/AdmissionApplyPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const OTPVerification = lazy(() => import('./pages/OTPVerification'));
const SetPasswordPage = lazy(() => import('./pages/SetPasswordPage'));
import type { PageType, UserRole } from './types';

import './styles/tokens.css';
import './components/ui/ui.css';
import './styles/global.css';
import './styles/pages.css';
import './styles/auth.css';
import './styles/landing.css';
import './styles/admissionApply.css';
import './styles/dashboard.css';
import './styles/departments.css';
import './styles/courseDetail.css';
import './styles/usermanagement.css';
import './styles/responsive.css';
import './styles/sidebar.css';
import './styles/mobile-polish.css';
import './styles/macos.css';

const pageAccess: Record<PageType, UserRole[]> = {
  dashboard: ['admin', 'teacher', 'student'],
  schedule: ['admin', 'teacher', 'student'],
  notices: ['admin', 'teacher', 'student'],
  feedback: ['admin', 'teacher', 'student'],
  skills: ['admin', 'student'],
  rooms: ['admin', 'teacher', 'student'],
  grievances: ['admin', 'teacher', 'student'],
  attendance: ['admin', 'teacher', 'student'],
  academics: ['admin', 'teacher', 'student'],
  fees: ['admin', 'student'],
  admissions: ['admin'],
  admin_upload: ['admin'],
  departments: ['admin', 'teacher'],
  department_detail: ['admin', 'teacher'],
  course_detail: ['admin', 'teacher'],
  profile: ['admin', 'teacher', 'student'],
  notifications: ['admin', 'teacher', 'student'],
};

const pages: Record<PageType, React.ReactNode> = {
  dashboard: <Dashboard />,
  schedule: <SchedulePage />,
  departments: <DepartmentsPage />,
  department_detail: <DepartmentDetailPage />,
  course_detail: <CourseDetailPage />,
  notices: <NoticeBoard />,
  feedback: <FeedbackPage />,
  skills: <SkillsPage />,
  rooms: <RoomBooking />,
  grievances: <GrievancePage />,
  attendance: <AttendancePage />,
  academics: <AcademicsPage />,
  fees: <FeesPage />,
  admissions: <AdmissionsPage />,
  admin_upload: <AdminUploadPage />,
  profile: <ProfilePage />,
  notifications: <NotificationsPage />,
};

const PageRenderer: React.FC = () => {
  const { currentPage, setCurrentPage, dataLoading, dataError, refreshAppData } = useApp();
  const { currentUser, isDemoSession } = useAuth();
  const role = currentUser?.role || 'student';
  const isAllowed = pageAccess[currentPage].includes(role);

  React.useEffect(() => {
    if (!isAllowed) {
      setCurrentPage('dashboard');
    }
  }, [isAllowed, setCurrentPage]);

  if (!isAllowed) {
    return (
      <div className="page app-route-guard">
        <h2>Access Restricted</h2>
        <p>Redirecting to your dashboard.</p>
      </div>
    );
  }

  if (dataLoading) return <LoadingState rows={6} />;
  if (dataError) return <ErrorState title="Campus records unavailable" description={dataError} onRetry={() => void refreshAppData()} />;
  if (!isDemoSession && ['academics', 'fees'].includes(currentPage)) {
    return <EmptyState title="This service is not available yet" description="Your campus has not connected this service. Please contact the academic office for assistance." />;
  }
  return <ErrorBoundary key={currentPage}><Suspense fallback={<LoadingState rows={5} />}>{pages[currentPage]}</Suspense></ErrorBoundary>;
};

const AppLayout: React.FC = () => {
  const { sidebarCollapsed, sidebarOpen, currentPage } = useApp();
  const { isDemoSession, logout } = useAuth();
  React.useEffect(() => {
    const main = document.getElementById('main-content');
    main?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [currentPage]);
  return (
    <div className={`app ${sidebarCollapsed ? 'app--sidebar-collapsed' : ''}`}>
      <a href="#main-content" className="skip-link" onClick={(event) => {
        event.preventDefault(); document.getElementById('main-content')?.focus();
      }}>
        Skip to main content
      </a>
      <Sidebar />
      <div className="app__main" inert={sidebarOpen}>
        <Header />
        <main id="main-content" tabIndex={-1} className="app__content">
          {isDemoSession && <div className="demo-notice"><span><strong>Demo workspace</strong><span className="demo-notice__detail"> &middot; Sample records. Changes stay in this browser tab.</span></span><button type="button" onClick={logout}>Exit demo</button></div>}
          <PageRenderer />
        </main>
      </div>
    </div>
  );
};

const AuthRouter: React.FC = () => {
  const { authStep, retrySessionRestore, setAuthStep } = useAuth();

  switch (authStep) {
    case 'loading':
      return <div className="auth-page" aria-busy="true" aria-label="Loading Smart Campus" />;
    case 'restore_error':
      return <div className="auth-page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, minHeight: '100dvh', padding: 24 }}>
        <ErrorState title="Connection interrupted" description="Your session could not be checked right now. Reconnect and try again."
          onRetry={() => void retrySessionRestore()} />
        <button type="button" className="campus-inline-link" onClick={() => setAuthStep('login')}>Sign in instead</button>
      </div>;
    case 'landing':
      return <LandingPage />;
    case 'apply':
      return <AdmissionApplyPage />;
    case 'login':
      return <LoginPage />;
    case 'signup':
      return <SignupPage />;
    case 'otp':
      return <OTPVerification />;
    case 'password':
      return <SetPasswordPage />;
    case 'authenticated':
      return (
        <AppProvider>
          <AppLayout />
        </AppProvider>
      );
    default:
      return <LoginPage />;
  }
};

const App: React.FC = () => {
  React.useEffect(() => {
    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      syncTouch: false,
      lerp: 0.12,
      prevent: (node) => Boolean(node.closest('.sidebar, .ui-modal, .notifications-dropdown, .header__search-dropdown, [data-lenis-prevent]')),
    });
    return () => lenis.destroy();
  }, []);

  return (
  <AuthProvider>
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: 'var(--color-surface-elevated)',
          color: 'var(--color-text-primary)',
          border: '1px solid var(--color-border)',
          fontSize: '13.5px',
          fontWeight: 500,
          boxShadow: 'var(--shadow-md)',
        },
      }}
    />
    <ErrorBoundary><Suspense fallback={<div className="auth-page"><LoadingState /></div>}><AuthRouter /></Suspense></ErrorBoundary>
  </AuthProvider>
  );
};

export default App;
