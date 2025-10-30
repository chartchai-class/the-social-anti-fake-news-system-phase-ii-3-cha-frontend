import { type AxiosResponse } from 'axios'
import apiClient from './AxiosClient'
import type { New } from '@/types'

export interface CreateNewsPayload {
    topic: string;
    shortDetail: string;
    fullDetail: string;
    imageNews?: string;
    status: 'FAKE' | 'NOT_FAKE' | 'UNDECIDED';
    reporter?: { id: number };
}

export default {
    getNews(perPage: number, page: number, status?: string, topic?: string): Promise<AxiosResponse<New[]>> {

        const params: Record<string, string | number> = {
            limit: perPage,
            _page: page,
        };

        if (status && status !== 'all') {
            params.status = status;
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

    createNews(payload: CreateNewsPayload) {
        return apiClient.post('/api/v1/news', payload)
    },
    
    deleteNews(id: number | string) { 
        return apiClient.delete('/api/v1/news/' + id)
    },

    getDeletedNews(limit: number, page: number): Promise<AxiosResponse<New[]>> {
        return apiClient.get<New[]>('/api/v1/news/deleted', {
            params: {
                _page: page,
                limit: limit
            }
        })
    },

    restoreNews(id: number | string): Promise<AxiosResponse<New>> {
        return apiClient.put<New>(`/api/v1/news/${id}/restore`, {})
    }
};

