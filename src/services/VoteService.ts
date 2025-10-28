import apiClient from './AxiosClient'


export default {
    saveVote(newsId: number, payload: {vote: 'NOT_FAKE' | 'FAKE',comment?: string | null,imageUrl?: string | string[] | null,}) {
        return apiClient.post(`/api/v1/news/${newsId}/votes`, payload)
    },
};