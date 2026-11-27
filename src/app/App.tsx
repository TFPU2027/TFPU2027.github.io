import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { CourseProvider } from '../hooks/useCourse';
import { Loading, Empty } from '../components/Feedback';
import Layout from './Layout';
import PwaStatus from './PwaStatus';
const AuthPage = lazy(() => import('../features/auth/AuthPage'));
const AccountGate = lazy(() => import('../features/auth/AccountGate'));
const Dashboard = lazy(() => import('../features/dashboard/Dashboard'));
const Materials = lazy(() => import('../features/materials/Materials'));
const Calendar = lazy(() => import('../features/calendar/Calendar'));
const Announcements = lazy(() => import('../features/announcements/Announcements'));
const Consultations = lazy(() => import('../features/courses/Consultations'));
const Assignments = lazy(() => import('../features/assignments/Assignments'));
const Records = lazy(() => import('../features/grades/Records'));
const Studio = lazy(() => import('../features/studio3d/Studio'));
const Profile = lazy(() => import('../features/profile/Profile'));
const Settings = lazy(() => import('../features/settings/Settings'));
const ContentEditor = lazy(() => import('../features/admin/ContentEditor'));
const Review = lazy(() => import('../features/admin/Review'));
const Attendance = lazy(() => import('../features/admin/Attendance'));
const Users = lazy(() => import('../features/admin/Users'));
const Courses = lazy(() => import('../features/admin/Courses'));
const Import = lazy(() => import('../features/admin/Import'));
const Audit = lazy(() => import('../features/admin/Audit'));
function Protected() {
  const { user, profile, loading, registering } = useAuth();
  if (loading || registering) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile || profile.status !== 'approved') return <AccountGate />;
  return <Outlet />;
}
function RoleGate({ admin = false }: { admin?: boolean }) {
  const { profile } = useAuth();
  return (admin ? profile?.role === 'administrator' : profile?.role !== 'student') ? (
    <Outlet />
  ) : (
    <Navigate to="/" replace />
  );
}
export default function App() {
  return (
    <HashRouter>
      <PwaStatus />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage />} />
          <Route path="/reset" element={<AuthPage />} />
          <Route element={<Protected />}>
            <Route element={<Layout />}>
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
              <Route element={<RoleGate admin />}>
                <Route path="/admin/users" element={<Users />} />
                <Route path="/admin/courses" element={<Courses />} />
                <Route path="/admin/import" element={<Import />} />
                <Route path="/admin/audit" element={<Audit />} />
              </Route>
              <Route
                element={
                  <CourseProvider>
                    <Outlet />
                  </CourseProvider>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="/materials" element={<Materials />} />
                <Route path="/materials/:chapterId" element={<Materials />} />
                <Route path="/materials/:chapterId/:itemId" element={<Materials />} />
                <Route path="/calendar" element={<Calendar />} />
                <Route path="/announcements" element={<Announcements />} />
                <Route path="/consultations" element={<Consultations />} />
                <Route path="/assignments" element={<Assignments />} />
                <Route path="/assignments/:id" element={<Assignments />} />
                <Route path="/grades" element={<Records />} />
                <Route path="/attendance" element={<Records />} />
                <Route path="/studio" element={<Studio />} />
                <Route element={<RoleGate />}>
                  <Route path="/manage" element={<ContentEditor />} />
                  <Route path="/review" element={<Review />} />
                  <Route path="/attendance-manage" element={<Attendance />} />
                </Route>
              </Route>
              <Route path="*" element={<Empty>Stranica nije pronađena.</Empty>} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
