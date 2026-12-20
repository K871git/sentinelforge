import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import { useTheme } from './hooks/useTheme'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard from './pages/Dashboard'
import SecurityEvents from './pages/SecurityEvents'
import Incidents from './pages/Incidents'
import AiAnalysis from './pages/AiAnalysis'

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>
}

function AppInner() {
  useTheme()
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/dashboard"       element={<Protected><Dashboard /></Protected>} />
        <Route path="/security-events" element={<Protected><SecurityEvents /></Protected>} />
        <Route path="/incidents"       element={<Protected><Incidents /></Protected>} />
        <Route path="/ai-analysis"     element={<Protected><AiAnalysis /></Protected>} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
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
