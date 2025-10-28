<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import NewsService, { type CreateNewsPayload } from '@/services/NewsService'
import { useAuthStore } from '@/stores/auth'
import { useMessageStore } from '@/stores/message'

const router = useRouter()
const authStore = useAuthStore()
const messageStore = useMessageStore()

const topic = ref('')
const shortDetail = ref('')
const fullDetail = ref('')
const imageUrl = ref('')
const status = ref<'FAKE' | 'NOT_FAKE' | 'UNDECIDED'>('UNDECIDED')
const isSubmitting = ref(false)
const formError = ref<string | null>(null)

const hasAuthoringAccess = computed(() => {
  const roles = authStore.user?.roles ?? []
  return roles.includes('MEMBER') || roles.includes('ADMIN')
})

const cleanedImageUrl = computed(() => imageUrl.value.trim())

const isImageUrlValid = computed(() => {
  if (!cleanedImageUrl.value) return true
  try {
    // Validate URL format
    new URL(cleanedImageUrl.value)
    return true
  } catch {
    return false
  }
})

const imagePreviewUrl = computed(() => (isImageUrlValid.value ? cleanedImageUrl.value : ''))

const canSubmit = computed(() => {
  return (
    hasAuthoringAccess.value &&
    topic.value.trim().length > 0 &&
    shortDetail.value.trim().length > 0 &&
    fullDetail.value.trim().length > 0 &&
    isImageUrlValid.value &&
    !isSubmitting.value
  )
})

const resetForm = () => {
  topic.value = ''
  shortDetail.value = ''
  fullDetail.value = ''
  imageUrl.value = ''
  status.value = 'UNDECIDED'
  formError.value = null
}

const ensureAuthenticated = () => {
  if (!authStore.user) {
    messageStore.updateMessages('Please log in to add a news article.')
    setTimeout(() => messageStore.resetMessages(), 2000)
    router.replace({ name: 'login' })
    return false
  }
  if (!hasAuthoringAccess.value) {
    messageStore.updateMessages('You do not have permission to add a news article.')
    setTimeout(() => messageStore.resetMessages(), 2000)
    router.replace({ name: 'home-view' })
    return false
  }
  return true
}

const submitForm = async () => {
  formError.value = null
  if (!ensureAuthenticated()) {
    formError.value = 'Only members and admins can add a news article.'
    return
  }

  if (!canSubmit.value) {
    formError.value = 'Please complete all required fields before submitting.'
    return
  }

  const payload: CreateNewsPayload = {
    topic: topic.value.trim(),
    shortDetail: shortDetail.value.trim(),
    fullDetail: fullDetail.value.trim(),
    status: status.value,
  }

  if (cleanedImageUrl.value) {
    payload.imageNews = cleanedImageUrl.value
  }

  isSubmitting.value = true

  try {
    const response = await NewsService.createNews(payload)
    const createdNews = response.data
    messageStore.updateMessages('News created successfully!')
    setTimeout(() => messageStore.resetMessages(), 2000)

    if (createdNews?.id) {
      router.push({ name: 'news-detail-view', params: { id: createdNews.id } })
    } else {
      router.push({ name: 'home-view' })
    }
  } catch (error) {
    console.error('Failed to create news:', error)
    if (axios.isAxiosError(error)) {
      const statusCode = error.response?.status
      if (statusCode === 401) {
        formError.value = 'Session expired. Please log in again.'
        ensureAuthenticated()
      } else if (statusCode === 403) {
        formError.value = 'You do not have permission to add news.'
      } else {
        formError.value =
          'Could not create the news article right now. Please check your inputs and try again.'
      }
    } else {
      formError.value =
        'Could not create the news article right now. Please check your inputs and try again.'
    }
  } finally {
    isSubmitting.value = false
  }
}

onMounted(() => {
  ensureAuthenticated()
})
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-green-200">
    <div class="mx-auto max-w-5xl px-4 py-12">
      <div class="mb-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p class="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            Create New Article
          </p>
          <h1 class="mt-2 text-4xl font-extrabold text-slate-800">
            Add News
          </h1>
          <p class="mt-2 max-w-2xl text-slate-600">
            Share breaking stories with the community. Provide a concise summary, full details, and
            a representative image to make the article stand out.
          </p>
        </div>

        <button
          type="button"
          class="inline-flex items-center justify-center rounded-full bg-white/80 px-5 py-3 text-sm font-semibold text-emerald-600 shadow-lg shadow-emerald-500/20 transition-all duration-200 hover:bg-white hover:shadow-xl hover:shadow-emerald-500/30 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          @click="router.push({ name: 'home-view' })"
        >
          <svg class="mr-2 h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to News
        </button>
      </div>

      <form
        class="relative overflow-hidden rounded-3xl border border-white/70 bg-white/90 shadow-2xl shadow-emerald-500/20 backdrop-blur"
        @submit.prevent="submitForm"
      >
        <div
          class="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gradient-to-br from-emerald-200 via-emerald-400 to-teal-500 opacity-40 blur-3xl"
        ></div>

        <div class="relative grid gap-8 p-8 lg:grid-cols-[2fr_1fr]">
          <div class="space-y-6">
            <div>
              <label class="mb-2 block text-sm font-semibold text-slate-700">Headline *</label>
              <input
                v-model="topic"
                type="text"
                placeholder="Enter the news headline"
                class="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-base shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label class="mb-2 block text-sm font-semibold text-slate-700">Summary *</label>
              <textarea
                v-model="shortDetail"
                rows="3"
                placeholder="Provide a short summary for quick reading"
                class="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-base shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100"
              ></textarea>
            </div>

            <div>
              <label class="mb-2 block text-sm font-semibold text-slate-700">Full Details *</label>
              <textarea
                v-model="fullDetail"
                rows="8"
                placeholder="Write the full story here..."
                class="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-base shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100"
              ></textarea>
            </div>

            <div>
              <label class="mb-2 block text-sm font-semibold text-slate-700">Image URL</label>
              <input
                v-model="imageUrl"
                type="url"
                placeholder="https://example.com/image.jpg"
                class="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-base shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100"
              />
              <p v-if="!isImageUrlValid" class="mt-2 text-sm font-medium text-red-500">
                Please provide a valid image URL (including http/https).
              </p>
            </div>
          </div>

          <div class="flex flex-col gap-6">
            <div class="rounded-3xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50 p-6 shadow-inner">
              <h2 class="mb-3 text-lg font-semibold text-emerald-700">Image Preview</h2>
              <div
                class="flex h-56 w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-emerald-200 bg-white/80"
              >
                <img
                  v-if="imagePreviewUrl"
                  :src="imagePreviewUrl"
                  alt="News preview"
                  class="max-h-full max-w-full object-cover"
                />
                <div v-else class="flex flex-col items-center justify-center text-center text-slate-400">
                  <svg class="mb-3 h-12 w-12 text-emerald-300" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5L19.5 6.75m-15 10.5l5.25-5.25 3 3L17.25 7.5m-.75 4.5h3a2.25 2.25 0 012.25 2.25v5.25A2.25 2.25 0 0119.5 21H4.5A2.25 2.25 0 012.25 18.75V6.75A2.25 2.25 0 014.5 4.5h9.75" />
                  </svg>
                  <p class="text-sm font-medium text-emerald-600">Enter an image URL to preview it here</p>
                  <p class="mt-1 text-xs text-slate-400">Supports JPG, PNG, GIF, WebP.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-3 border-t border-emerald-100 bg-white/80 px-8 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div v-if="formError" class="text-sm font-semibold text-red-500">
            {{ formError }}
          </div>
          <div class="flex flex-1 flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              class="inline-flex items-center justify-center rounded-full border border-emerald-200 px-6 py-3 text-sm font-semibold text-emerald-600 transition hover:border-emerald-300 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              @click="resetForm"
            >
              Clear Form
            </button>
            <button
              type="submit"
              :disabled="!canSubmit"
              class="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 px-8 py-3 text-base font-semibold text-white shadow-lg shadow-emerald-500/40 transition duration-300 hover:scale-105 hover:from-emerald-600 hover:via-emerald-700 hover:to-teal-600 hover:shadow-emerald-500/50 focus:outline-none focus:ring-4 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
            >
              <svg
                v-if="!isSubmitting"
                class="mr-2 h-5 w-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <svg
                v-else
                class="mr-2 h-5 w-5 animate-spin"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 018-8" />
              </svg>
              {{ isSubmitting ? 'Saving...' : 'Publish News' }}
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>
</template>
