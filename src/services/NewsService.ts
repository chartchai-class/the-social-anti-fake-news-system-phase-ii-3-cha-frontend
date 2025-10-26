import axios from 'axios';
import type { New } from '@/types';
import type { AxiosResponse } from 'axios';

/**
 * This client points directly to the Vercel mock API
 * and does NOT use the interceptor.
 */
const apiClient = axios.create({
  baseURL: 'https://db-news-theta.vercel.app/api', // Your mock API URL
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

// This is a default export, which will fix the error in your router
export default {
  /**
   * Fetches the list of news from the mock API.
   */
  getNews(perPage: number, page: number): Promise<AxiosResponse<New[]>> {
    return apiClient.get('/news', {
      params: { _limit: perPage, _page: page }
    });
  },

  /**
   * Fetches a single news item from the mock API.
   */
  getNew(id: number): Promise<AxiosResponse<New>> {
    return apiClient.get(`/news/${id}`);
  },
};

