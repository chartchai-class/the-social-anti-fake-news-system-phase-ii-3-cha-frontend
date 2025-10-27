import { type AxiosResponse } from 'axios'
import apiClient from './AxiosClient'
import type { New } from '@/types'

export default {
    getNews(perPage: number, page: number, status?: string, topic?: string): Promise<AxiosResponse<New[]>> {

        const params: Record<string, string | number> = {
          limit: perPage,
          _page: page,
        };

        if (status && status !== 'all') {
            const lowerStatus = status.toLowerCase();
            if (lowerStatus === 'fake news') {
                params.status = 'FAKE';
            } else if (lowerStatus === 'real news') {
                params.status = 'NOT_FAKE';
            }
        }

        if (topic) {
            params.topic = topic;
        }

        return apiClient.get('/api/v1/news', { params });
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
};

