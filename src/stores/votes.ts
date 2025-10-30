import { defineStore } from "pinia"
import apiClient from "@/services/AxiosClient"
import { useAuthStore } from "@/stores/auth"

type BackendVote = "NOT_FAKE" | "FAKE"
type VoteChoice = "not_fake" | "fake"

export interface VoteItem {
  id?: string
  newsId: string
  name: string
  vote: VoteChoice
  comment?: string | null
  imageUrl?: string[] | null
  createdAt: string
}

export interface VoteSummary {
  notFake: number
  fake: number
  comments: VoteItem[]
}

export interface CastVotePayload {
  newsId: string
  vote: VoteChoice
  comment?: string
  imageUrl?: string[] | null
  createdAt: string
}


const createEmptySummary = (): VoteSummary => ({
  notFake: 0,
  fake: 0,
  comments: [],
})

const toVoteChoice = (value?: BackendVote | string | null): VoteChoice =>
  String(value).toUpperCase() === "NOT_FAKE" ? "not_fake" : "fake"

const normalizeImages = (value: unknown): string[] | null => {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string" && item.trim() !== "")
  }
  if (typeof value === "string" && value.trim() !== "") {
    return [value.trim()]
  }
  return null
}

const mapCommentDtoToVoteItem = (dto: any, fallbackName?: string): VoteItem => ({
  id: dto?.id != null ? String(dto.id) : undefined,
  newsId: dto?.newsId != null ? String(dto.newsId) : "",
  name: dto?.voterName ? String(dto.voterName) : fallbackName ?? "Anonymous",
  vote: toVoteChoice(dto?.vote),
  comment: dto?.comment ?? null,
  imageUrl: normalizeImages(dto?.imageUrl),
  createdAt: dto?.createdAt ?? new Date().toISOString(),
})

export const useVotesStore = defineStore("votes", {
  state: () => ({
    byId: {} as Record<string, VoteSummary>,
    loading: {} as Record<string, boolean>,
  }),
  getters: {
    summary: (state) => (id: string): VoteSummary =>
      state.byId[id] ?? createEmptySummary(),
    isLoading: (state) => (id: string): boolean => state.loading[id] ?? false,
  },
  actions: {
    async fetchSummary(newsId: string): Promise<VoteSummary> {
      this.loading[newsId] = true
      try {
        const { data } = await apiClient.get(`/api/v1/news/${newsId}`)
        let comments: VoteItem[] = []

        if (Array.isArray(data?.comments)) {
          comments = (data.comments as unknown[])
            .map((comment) => mapCommentDtoToVoteItem(comment))
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
            )
        }

        const summary: VoteSummary = {
          notFake: Number(data?.votesNotFake) || 0,
          fake: Number(data?.votesFake) || 0,
          comments,
        }

        this.byId[newsId] = summary
        return summary
      } catch (error) {
        throw error
      } finally {
        this.loading[newsId] = false
      }
    },
    async castVote(payload: CastVotePayload): Promise<VoteItem> {
      const auth = useAuthStore()
      const headers =
        auth.token != null ? { Authorization: `Bearer ${auth.token}` } : undefined

      const requestBody = {
        vote: payload.vote === "not_fake" ? "NOT_FAKE" : "FAKE",
        comment: payload.comment?.trim() || null,
        imageUrl:
          Array.isArray(payload.imageUrl) && payload.imageUrl.length > 0
            ? payload.imageUrl
            : null,
      }

      const { data } = await apiClient.post(
        `/api/v1/news/${payload.newsId}/votes`,
        requestBody,
        { headers },
      )

      const voteItem = mapCommentDtoToVoteItem(data)
      const existingSummary = this.byId[payload.newsId]

      const baseSummary = existingSummary
        ? {
            notFake: existingSummary.notFake,
            fake: existingSummary.fake,
            comments: [...existingSummary.comments],
          }
        : createEmptySummary()

      if (voteItem.vote === "not_fake") {
        baseSummary.notFake += 1
      } else {
        baseSummary.fake += 1
      }

      baseSummary.comments = [
        voteItem,
        ...baseSummary.comments.filter(
          (item) => (item.id ?? item.createdAt) !== (voteItem.id ?? voteItem.createdAt),
        ),
      ].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )

      this.byId[payload.newsId] = baseSummary
      return voteItem
    },
  },
})
