import { toast } from 'sonner'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '@/lib/api'
import type { LoginResponse, User } from '@/types/api'

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const expired = () => {
      setUser(null)
      toast.error('Session expirée. Reconnectez-vous.')
    }
    window.addEventListener('eduassist:expired', expired)
    const controller = new AbortController()
    const cleanup = () => {
      controller.abort()
      window.removeEventListener('eduassist:expired', expired)
    }
    const token = sessionStorage.getItem('eduassist_token')
    if (!token) {
      setLoading(false)
      return cleanup
    }
    void api
      .get<User>('/auth/me', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setUser(data)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        sessionStorage.removeItem('eduassist_token')
        setUser(null)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return cleanup
  }, [])

  const login = async (email: string, password: string) => {
    const { data } = await api.post<LoginResponse>('/auth/login', { email, password })
    sessionStorage.setItem('eduassist_token', data.accessToken)
    setUser(data.user)
    return data.user
  }

  const logout = () => {
    sessionStorage.removeItem('eduassist_token')
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth doit être utilisé dans AuthProvider')
  return context
}
