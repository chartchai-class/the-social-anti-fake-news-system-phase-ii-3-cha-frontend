import apiClient from '@/services/AxiosClient'; // Import the new client
import type { User } from '@/types'; // We will define this in types.ts
import type { AxiosResponse } from 'axios';

export default {
  getUsers(page: number, size: number, keyword: string): Promise<AxiosResponse<User[]>> {
    return apiClient.get('/users', {
      params: {
        page: page,
        size: size,
        keyword: keyword
      }
    });
  },

  upgradeUserToMember(userId: number): Promise<AxiosResponse<User>> {
    return apiClient.put(`/users/${userId}/upgrade`);
  }
};

