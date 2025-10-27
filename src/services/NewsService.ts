import { type AxiosResponse } from 'axios'
import apiClient from './AxiosClient'
import type { New } from '@/types'

export default {
  getNews(perPage: number, page: number) {
    return apiClient.get('/api/v1/news?limit=' + perPage + '&_page=' + page)
  },
  getNew(id: number) {
    return apiClient.get('/api/v1/news/' + id)
  },
  saveNews(news: New) {
    return apiClient.post('/api/v1/news', news)
  },
  deleteNews(id: number) {
    return apiClient.delete('/api/v1/news/' + id)
  },
  getNewsByKeyword(
    keyword: string,
    perPage: number,
    page: number
  ): Promise<AxiosResponse<New[]>> {
    return apiClient.get<New[]>(`/api/v1/news?topic=${keyword}&limit=${perPage}&_page=${page}`)
  },
};

