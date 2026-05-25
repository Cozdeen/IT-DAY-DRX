import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import UserDashboard from './pages/user/Dashboard';
import Assets from './pages/user/Assets';
import Complaints from './pages/user/Complaints';
import ComplaintDetail from './pages/user/ComplaintDetail';
import NewComplaint from './pages/user/NewComplaint';
import AdminDashboard from './pages/admin/AdminDashboard';
import Directory from './pages/admin/Directory';
import KanbanPage from './pages/admin/KanbanPage';
import Reports from './pages/admin/Reports';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                {/* User routes */}
                <Route path="/dashboard"         element={<UserDashboard />} />
                <Route path="/assets"            element={<Assets />} />
                <Route path="/complaints"        element={<Complaints />} />
                <Route path="/complaints/new"    element={<NewComplaint />} />
                <Route path="/complaints/:id"    element={<ComplaintDetail />} />

                {/* Admin / Dept Responsible routes */}
                <Route element={<ProtectedRoute roles={['ADMIN', 'DEPT_RESPONSIBLE']} />}>
                  <Route path="/admin"               element={<AdminDashboard />} />
                  <Route path="/admin/kanban"        element={<KanbanPage />} />
                  <Route path="/admin/directory"     element={<Directory />} />
                  <Route path="/admin/reports"       element={<Reports />} />
                </Route>

                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
