import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import { useTheme } from './hooks/useTheme'

function PlaceholderDashboard() {
  return (
    <div style={{ background: '#0f172a', minHeight: '100vh', color: '#e2e8f0', padding: 40 }}>
      <h1 style={{ color: '#38bdf8' }}>◈ SentinelForge</h1>
      <p style={{ color: '#94a3b8' }}>Day 1 complete — Dashboard coming in Day 2.</p>
    </div>
  )
}

function AppInner() {
  useTheme()
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <PlaceholderDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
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
