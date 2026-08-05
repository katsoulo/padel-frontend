import { Routes, Route} from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProtectedRoute from './components/ProtectedRoute';
import CourtsListPage from './pages/CourtsListPage';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path='/dashboard' 
        element = {
        <ProtectedRoute>
          <DashboardPage />
        </ProtectedRoute>} />
      <Route
        path = "/courts"
        element = {
          <ProtectedRoute>
            <CourtsListPage />
          </ProtectedRoute>
        }
      />
      <Route path="/" element={<LoginPage />} />
    </Routes>
  );
}

export default App;