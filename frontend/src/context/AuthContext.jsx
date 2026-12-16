import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/api/user')
      .then(res => setUser(res.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    await api.get('/sanctum/csrf-cookie')
    const res = await api.post('/api/login', { email, password })
    setUser(res.data.user)
    return res.data
  }

  const logout = async () => {
    await api.post('/api/logout')
    setUser(null)
  }

  const register = async (data) => {
    await api.get('/sanctum/csrf-cookie')
    const res = await api.post('/api/register', data)
    return res.data
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
