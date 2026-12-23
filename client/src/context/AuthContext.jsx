import { useCallback, useEffect, useMemo, useState } from 'react'
import { ApiError, authApi, TOKEN_KEY } from '../api/api'
import { AuthContext } from './context'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))

  useEffect(() => {
    let active = true
    const token = localStorage.getItem(TOKEN_KEY)

    if (!token) {
      return () => {
        active = false
      }
    }

    authApi.me(token)
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser)
      })
      .catch((error) => {
        if (error instanceof ApiError && error.status === 401) {
          localStorage.removeItem(TOKEN_KEY)
        }
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const acceptSession = useCallback(({ token, user: currentUser }) => {
    localStorage.setItem(TOKEN_KEY, token)
    setUser(currentUser)
  }, [])

  const login = useCallback(async (credentials) => {
    const session = await authApi.login(credentials)
    acceptSession(session)
    return session.user
  }, [acceptSession])

  const register = useCallback(async (details) => {
    const session = await authApi.register(details)
    acceptSession(session)
    return session.user
  }, [acceptSession])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    login,
    register,
    logout,
  }), [user, loading, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
