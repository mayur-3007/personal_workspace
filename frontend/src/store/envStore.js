import { create } from 'zustand'
import api from '../utils/api'

export const useEnvStore = create((set, get) => ({
  environments: [],
  activeEnv: null,
  loading: false,

  fetchEnvironments: async () => {
    set({ loading: true })
    try {
      const { data } = await api.get('/environments/')
      set({ environments: data })
      if (!get().activeEnv && data.length > 0) set({ activeEnv: data[0] })
    } finally {
      set({ loading: false })
    }
  },

  createEnvironment: async (name, description) => {
    const { data } = await api.post('/environments/', { name, description })
    set((s) => ({ environments: [data, ...s.environments], activeEnv: data }))
    return data
  },

  updateEnvironment: async (id, name, description) => {
    const { data } = await api.patch(`/environments/${id}`, { name, description })
    set((s) => ({
      environments: s.environments.map((e) => (e.id === id ? data : e)),
      activeEnv: s.activeEnv?.id === id ? data : s.activeEnv,
    }))
    return data
  },

  deleteEnvironment: async (id) => {
    await api.delete(`/environments/${id}`)
    set((s) => {
      const envs = s.environments.filter((e) => e.id !== id)
      return { environments: envs, activeEnv: s.activeEnv?.id === id ? (envs[0] || null) : s.activeEnv }
    })
  },

  setActiveEnv: (env) => set({ activeEnv: env }),
}))
