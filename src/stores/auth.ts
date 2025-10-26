import { defineStore } from 'pinia';
import type { AuthState, User } from '@/types';
import apiClient from '@/services/AxiosClient';
import { useRouter } from 'vue-router';

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: null, 
    user: null,
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
    isAdmin: (state) => state.user?.roles.includes('ADMIN') || false,
    currentUserName: (state) => state.user ? `${state.user.firstname} ${state.user.lastname}` : 'Guest',
  },

  actions: {
    loginSuccess(data: { access_token: string, user: User }) {
      this.token = data.access_token;
      this.user = data.user;
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
    },

    logout() {
      this.token = null;
      this.user = null;
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
    },

    reloadFromStorage() {
      const token = localStorage.getItem('access_token');
      const user = localStorage.getItem('user');
      
      if (token && user && user !== 'undefined' && user !== 'null') {
        try {
          this.token = token;
          this.user = JSON.parse(user);
        } catch (e) {
          console.error("Failed to parse user data from localStorage, logging out.");
          this.logout(); 
        }
      }
    },

    async login(credentials: { email: string, password: string }) {
      try {
        const response = await apiClient.post('/auth/authenticate', {
          email: credentials.email,
          password: credentials.password,
        });
        this.loginSuccess(response.data);
      } catch (error) {
        console.error('Login failed:', error);
        throw error; 
      }
    },
    
    async register(payload: any) {
      return apiClient.post('/auth/register', payload);
    }
  },
});

