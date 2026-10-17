import { Routes, Route } from 'react-router-dom';
import { useLayoutEffect  } from 'react';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProtectedRoute from './components/ProtectedRoute';
import CourtsListPage from './pages/CourtsListPage';
import BookingPage from './pages/BookingPage';
import MyBookingsPage from './pages/MyBookingsPage';
import NotificationsPage from './pages/NotificationsPage';
import MyCourtBookingsPage from './pages/MyCourtBookingsPage';
import RequestMatchPage from './pages/RequestMatchPage';
import ProfilePage from './pages/ProfilePage';
import LeaderboardPage from './pages/LeaderboardPage';
import RegisterMatchPage from './pages/RegisterMatchPage';
import MyCourtPage from './pages/MyCourtsPage';
import CreateBookingPage from "./pages/CreateBookingPage";
import AvailabilityPage from './pages/AvailabilityPage'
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

function AppRoutes() {
  const { isLoading, startRequest, endRequest } = useLoading();

  useLayoutEffect(() => {
    attachLoadingInterceptors(startRequest, endRequest);
  }, [startRequest, endRequest]);

  return (
    <>
      <DiagonalLinesBackground />
      <InfinityPageLoader show={isLoading} />
      {/* Mounted μία φορά εδώ, κάνει μόνο του polling - δεν χρειάζεται να μπει σε καμία σελίδα ξεχωριστά */}
      <AttendanceConfirmModal />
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
          path="/courts/:id/book"
          element={
            <ProtectedRoute>
              <BookingPage />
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
          path="/courts/:id/availability"
          element={
            <ProtectedRoute>
              <AvailabilityPage />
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
