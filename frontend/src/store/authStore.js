import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../utils/api'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      isAuthenticated: false,

      login: async (email, password) => {
        const form = new URLSearchParams()
        form.append('username', email)
        form.append('password', password)
        const { data } = await api.post('/auth/login', form, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        })
        set({ token: data.access_token, user: data.user, isAuthenticated: true })
        return data.user
      },

      register: async (email, username, password) => {
        const { data } = await api.post('/auth/register', { email, username, password })
        return data
      },

      logout: () => set({ token: null, user: null, isAuthenticated: false }),

      fetchMe: async () => {
        try {
          const { data } = await api.get('/auth/me')
          set({ user: data, isAuthenticated: true })
        } catch {
          set({ token: null, user: null, isAuthenticated: false })
        }
      },
    }),
    { name: 'envflow-auth', partialize: (s) => ({ token: s.token, user: s.user, isAuthenticated: s.isAuthenticated }) }
  )
)
