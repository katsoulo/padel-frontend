import { useLayoutEffect  } from 'react';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProtectedRoute from './components/ProtectedRoute';
import CourtsListPage from './pages/CourtsListPage';
import MyBookingsPage from './pages/MyBookingsPage';
import NotificationsPage from './pages/NotificationsPage';
import MyCourtBookingsPage from './pages/MyCourtBookingsPage';
import RequestMatchPage from './pages/RequestMatchPage';
import ProfilePage from './pages/ProfilePage';
import LeaderboardPage from './pages/LeaderboardPage';
import RegisterMatchPage from './pages/RegisterMatchPage';
import MyCourtPage from './pages/MyCourtsPage';
import CreateBookingPage from "./pages/CreateBookingPage";
import OpenMatchesPage from './pages/OpenMatchesPage'
import BookingDetailPage from './pages/BookingDetailPage';
import MyLeaguesPage from './pages/MyLeaguesPage';
import LeagueManagePage from "./pages/LeagueManagePage";
import { LoadingProvider, useLoading } from './context/LoadingContext';
import { attachLoadingInterceptors } from './api/client';
import InfinityPageLoader from './components/InfinityPageLoader';
import DiagonalLinesBackground from './components/DiagonalLinesBackground';
// Global popup που ελέγχει περιοδικά για εκκρεμή αιτήματα επιβεβαίωσης παρουσίας
// (owner -> player) και εμφανίζεται πάνω από ΟΠΟΙΑΔΗΠΟΤΕ σελίδα, όχι μόνο στις ειδοποιήσεις
import AttendanceConfirmModal from './components/AttendanceConfirmModal';
import { Routes, Route, useLocation } from 'react-router-dom';
import PageFooter from './components/PageFooter';

function AppRoutes() {
  const { isLoading, startRequest, endRequest } = useLoading();

  useLayoutEffect(() => {
    attachLoadingInterceptors(startRequest, endRequest);
  }, [startRequest, endRequest]);

  const { pathname } = useLocation();
    // Οι σελίδες σύνδεσης/εγγραφής έχουν ήδη δικό τους footer, η Νέα Κράτηση έχει σταθερή κάτω μπάρα
  const showFooter = !['/', '/login', '/register', '/bookings/new'].includes(pathname);

  return (
    <>
      <DiagonalLinesBackground />
      <InfinityPageLoader show={isLoading} />
      {/* Mounted μία φορά εδώ, κάνει μόνο του polling - δεν χρειάζεται να μπει σε καμία σελίδα ξεχωριστά */}
      <AttendanceConfirmModal />
      <div className="relative min-h-screen">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path='/dashboard'
            element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>} />
          <Route
            path="/courts"
            element={
              <ProtectedRoute>
                <CourtsListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-court-bookings"
            element={
              <ProtectedRoute allowedRole="OWNER">
                <MyCourtBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings/new"
            element={
              <ProtectedRoute allowedRole="OWNER">
                <CreateBookingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-leagues"
            element={
              <ProtectedRoute allowedRole="OWNER">
                <MyLeaguesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/booking-detail"
            element={
              <ProtectedRoute>
                <BookingDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/matches/request"
            element={
              <ProtectedRoute>
                <RequestMatchPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/players/:id"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/leaderboard"
            element={
              <ProtectedRoute>
                <LeaderboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-courts"
            element={
              <ProtectedRoute allowedRole="OWNER">
                <MyCourtPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/matches/register"
            element={
              <ProtectedRoute>
                <RegisterMatchPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/matches/open"
            element={
              <ProtectedRoute>
                <OpenMatchesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/leagues/:id/manage"
            element={
              <ProtectedRoute>
                <LeagueManagePage />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<LoginPage />} />
        </Routes>
        {showFooter && (
          <div className="pointer-events-none absolute bottom-0 left-0 z-10 px-6 pb-4 sm:px-12">
            <PageFooter />
          </div>
        )}
      </div>
    </>
  );
}

function App() {
  return (
    <LoadingProvider>
      <AppRoutes />
    </LoadingProvider>
  );
}

export default App;
