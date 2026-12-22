import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import { useTheme } from './hooks/useTheme'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'

// Code-split: each page is its own chunk — only downloaded when first visited
const Dashboard      = lazy(() => import('./pages/Dashboard'))
const SecurityEvents = lazy(() => import('./pages/SecurityEvents'))
const Incidents      = lazy(() => import('./pages/Incidents'))
const IncidentDetail = lazy(() => import('./pages/IncidentDetail'))
const AiAnalysis     = lazy(() => import('./pages/AiAnalysis'))
const AuditLogs      = lazy(() => import('./pages/AuditLogs'))
const Vulnerabilities = lazy(() => import('./pages/Vulnerabilities'))
const Checklist      = lazy(() => import('./pages/Checklist'))

function RouteFallback() {
  return (
    <div className="sf-route-fallback">
      <span className="sf-route-fallback-logo">◈ SentinelForge</span>
      <div className="sf-route-fallback-track">
        <div className="sf-route-fallback-bar" />
      </div>
    </div>
  )
}

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>
}

function AppInner() {
  useTheme()
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/dashboard"       element={<Protected><Dashboard /></Protected>} />
          <Route path="/security-events" element={<Protected><SecurityEvents /></Protected>} />
          <Route path="/incidents"       element={<Protected><Incidents /></Protected>} />
          <Route path="/incidents/:id"   element={<Protected><IncidentDetail /></Protected>} />
          <Route path="/ai-analysis"     element={<Protected><AiAnalysis /></Protected>} />
          <Route path="/audit-logs"      element={<Protected><AuditLogs /></Protected>} />
          <Route path="/vulnerabilities" element={<Protected><Vulnerabilities /></Protected>} />
          <Route path="/checklist"       element={<Protected><Checklist /></Protected>} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  )
}
