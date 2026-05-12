import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ReportPage } from './pages/ReportPage';
import { IssuesPage } from './pages/IssuesPage';
import { AdminPage } from './pages/AdminPage';
import { Sidebar } from './components/Layout/Sidebar';
import './styles/globals.css';

// Wrapper that redirects to /auth if user is not logged in
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
};

const AppContent: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <>
      {/* Only show sidebar when logged in */}
      {isAuthenticated && <Sidebar />}
      <Routes>
        {/* Public route */}
        <Route path="/auth" element={
          isAuthenticated ? <Navigate to="/dashboard" replace /> : <AuthPage />
        } />

        {/* Protected routes */}
        <Route path="/dashboard" element={
          <ProtectedRoute><DashboardPage /></ProtectedRoute>
        } />
        <Route path="/report" element={
          <ProtectedRoute><ReportPage /></ProtectedRoute>
        } />
        <Route path="/issues" element={
          <ProtectedRoute><IssuesPage /></ProtectedRoute>
        } />
        <Route path="/issues/:issueId" element={
          <ProtectedRoute><IssuesPage /></ProtectedRoute>
        } />
        <Route path="/admin" element={
          <ProtectedRoute><AdminPage /></ProtectedRoute>
        } />

        {/* Root: go to dashboard if logged in, auth if not */}
        <Route path="/" element={
          <Navigate to={isAuthenticated ? "/dashboard" : "/auth"} replace />
        } />

        {/* Catch-all: redirect unknown routes */}
        <Route path="*" element={
          <Navigate to={isAuthenticated ? "/dashboard" : "/auth"} replace />
        } />
      </Routes>
    </>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
