<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import apiClient from '@/services/AxiosClient'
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
const isUploadingImage = ref(false)
const uploadMessage = ref<string | null>(null)
const uploadMessageType = ref<'success' | 'error' | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const hasImage = computed(() => cleanedImageUrl.value.length > 0)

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
    !isSubmitting.value &&
    !isUploadingImage.value
  )
})

const resetForm = () => {
  topic.value = ''
  shortDetail.value = ''
  fullDetail.value = ''
  imageUrl.value = ''
  status.value = 'UNDECIDED'
  formError.value = null
  uploadMessage.value = null
  uploadMessageType.value = null
  if (fileInput.value) {
    fileInput.value.value = ''
  }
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

const uploadImageToBackend = async (file: File): Promise<string> => {
  const formData = new FormData()
  formData.append('image', file)

  const { data } = await apiClient.post('/uploadImage', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })

  if (typeof data === 'string' && data.trim().length > 0) {
    return data
  }

  const candidate =
    (data && typeof data === 'object' && 'url' in data && typeof data.url === 'string' && data.url) ||
    (data && typeof data === 'object' && 'name' in data && typeof (data as { name?: string }).name === 'string' && (data as { name?: string }).name) ||
    ''

  if (!candidate) {
    throw new Error('Upload succeeded but no image URL was returned.')
  }

  return candidate
}

const clearImage = () => {
  imageUrl.value = ''
  uploadMessage.value = null
  uploadMessageType.value = null
  if (fileInput.value) {
    fileInput.value.value = ''
  }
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

const onImageFileSelected = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  uploadMessage.value = null
  uploadMessageType.value = null

  if (!file) {
    return
  }

  if (!file.type.startsWith('image/')) {
    uploadMessage.value = 'Please select a valid image file.'
    uploadMessageType.value = 'error'
    input.value = ''
    return
  }

  isUploadingImage.value = true

  try {
    const uploadedUrl = await uploadImageToBackend(file)
    imageUrl.value = uploadedUrl
    uploadMessage.value = 'Image uploaded successfully.'
    uploadMessageType.value = 'success'
  } catch (error) {
    console.error('Failed to upload image:', error)
    if (axios.isAxiosError(error)) {
      const statusCode = error.response?.status
      uploadMessage.value =
        statusCode && statusCode >= 500
          ? 'Server error while uploading. Please try again later.'
          : 'Could not upload the image. Please try again.'
    } else {
      uploadMessage.value = 'Could not upload the image. Please try again.'
    }
    uploadMessageType.value = 'error'
  } finally {
    isUploadingImage.value = false
    input.value = ''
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
              <label class="mb-2 block text-sm font-semibold text-slate-700">Cover Image</label>
              <div class="space-y-3">
                <label
                  class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-200 bg-white/80 px-4 py-6 text-center transition hover:border-emerald-300 hover:bg-emerald-50"
                  >
                  <input
                    ref="fileInput"
                    type="file"
                    accept="image/*"
                    class="hidden"
                    :disabled="isUploadingImage"
                    @change="onImageFileSelected"
                  />
                  <div class="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-inner">
                    <svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                  <div class="space-y-1">
                    <p class="text-sm font-semibold text-emerald-700">
                      {{ isUploadingImage ? 'Uploading image…' : 'Upload cover image' }}
                    </p>
                  <p class="text-xs text-slate-500">PNG, JPG, GIF up to 5MB</p>
                  </div>
                </label>

                <p
                  v-if="uploadMessage"
                  :class="[
                    'text-sm font-semibold',
                    uploadMessageType === 'success' ? 'text-emerald-600' : 'text-red-500'
                  ]"
                >
                  {{ uploadMessage }}
                </p>

                <div class="space-y-2">
                  <label class="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Or use an image URL
                  </label>
                  <input
                    v-model="imageUrl"
                    type="url"
                    placeholder="https://example.com/image.jpg"
                    class="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-base shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100"
                  />
                  <p v-if="!isImageUrlValid" class="text-xs font-medium text-red-500">
                    Please provide a valid image URL (including http/https).
                  </p>
                </div>
                <button
                  v-if="hasImage"
                  type="button"
                  class="inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-500 transition hover:border-red-300 hover:bg-red-50"
                  @click="clearImage"
                >
                  <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Remove image
                </button>
              </div>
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
                  <p class="text-sm font-medium text-emerald-600">Upload or enter an image URL to preview it here</p>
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
