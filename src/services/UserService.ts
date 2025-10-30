import apiClient from '@/services/AxiosClient'
import type { User } from '@/types'
import type { AxiosResponse } from 'axios'

export default {
  getUsers(page: number, size: number, keyword?: string, role?: string): Promise<AxiosResponse<User[]>> {

    const params: Record<string, string | number> = {
      page: page,
      size: size
    };

    if (keyword) {
      params.keyword = keyword;
    }
    if (role && role !== 'ALL') {
      params.role = role;
    }

    return apiClient.get('/api/v1/users', { params });
  },

  upgradeUserToMember(userId: number): Promise<AxiosResponse<User>> {
    return apiClient.put(`/api/v1/users/${userId}/upgrade`);
  },

  downgradeUserToReader(userId: number): Promise<AxiosResponse<User>> {
    return apiClient.put(`/api/v1/users/${userId}/downgrade`);
  },

  getCurrentUser(token: string): Promise<AxiosResponse<User>> {
    return apiClient.get('/api/v1/users/me', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
  }
}

