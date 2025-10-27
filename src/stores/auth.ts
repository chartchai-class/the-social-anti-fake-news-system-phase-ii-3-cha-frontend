import { defineStore } from 'pinia'
import axios from 'axios'
import type { AxiosInstance } from 'axios'
import type { User } from '@/types'

interface RegisterPayload {
  firstname: string
  lastname: string
  email: string
  password: string
  profileImageUrl?: string | null
}

const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
  withCredentials: false,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: null as string | null,
    user: null as User | null,
  }),
  getters: {
    currentUserName(): string {
      if (!this.user) {
        return ''
      }
      const fullName = `${this.user.firstname} ${this.user.lastname}`.trim()
      return fullName || this.user.email
    },
    isAdmin(): boolean {
      return this.user?.roles.includes('ADMIN') ?? false
    },
  },
  actions: {
    login(email: string, password: string) {
      return apiClient
        .post('/api/v1/auth/authenticate', {
          username: email,
          password: password,
        })
        .then((response) => {
          this.token = response.data.access_token
          this.user = response.data.user
          localStorage.setItem('access_token', this.token as string)
          localStorage.setItem('user', JSON.stringify(this.user))
          // axios.defaults.headers.common['Authorization'] = `Bearer ${this.token}`
          return response
        })
    },
    register(payload: RegisterPayload) {
      return apiClient.post('/api/v1/auth/register', payload)
    },
    logout() {
      console.log('logout')
      this.token = null
      this.user = null
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
    },
    reload(token: string, user: User) {
      this.token = token
      this.user = user
    },
  },
})
