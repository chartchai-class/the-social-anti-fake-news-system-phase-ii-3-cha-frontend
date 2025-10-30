import { type AxiosResponse } from 'axios';
import apiClient from './AxiosClient';
import type { CommentDTO } from '@/types';

const API_URL = '/api/v1/news';

export default {
  getComments(newsId: string, page = 1, limit = 3): Promise<AxiosResponse<CommentDTO[]>> {
    return apiClient.get(`${API_URL}/${newsId}/comments`, {
      params: { _page: page, limit },
    });
  },

  deleteComment(newsId: string, commentId: number): Promise<AxiosResponse<void>> {
    return apiClient.put(`${API_URL}/${newsId}/comments/${commentId}`);
  },


  getAllComments(): Promise<AxiosResponse<CommentDTO[]>> {
    return apiClient.get(`${API_URL}/comments`);
  },

  getDeletedComments(newsId?: number, page = 1, limit = 10): Promise<AxiosResponse<CommentDTO[]>> {
    const params: Record<string, any> = { _page: page, limit };
    if (newsId) params.newsId = newsId;
    return apiClient.get(`${API_URL}/comments/deleted`, { params });
  },
};
