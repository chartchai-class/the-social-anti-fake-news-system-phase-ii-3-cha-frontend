import apiClient from '@/services/AxiosClient'
import type { User } from '@/types'
import type { AxiosResponse } from 'axios'

export default {
  getUsers(page: number, size: number, keyword: string): Promise<AxiosResponse<User[]>> {
    return apiClient.get('/api/v1/users', {
      params: {
        page: page,
        size: size,
        keyword: keyword
      }
    })
  },

  upgradeUserToMember(userId: number): Promise<AxiosResponse<User>> {
    return apiClient.put(`/api/v1/users/${userId}/upgrade`);
  },

  downgradeUserToReader(userId: number): Promise<AxiosResponse<User>> {
    return apiClient.put(`/api/v1/users/${userId}/downgrade`);
  }
};

  getCurrentUser(token: string): Promise<AxiosResponse<User>> {
    return apiClient.get('/api/v1/users/me', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
  }
}
