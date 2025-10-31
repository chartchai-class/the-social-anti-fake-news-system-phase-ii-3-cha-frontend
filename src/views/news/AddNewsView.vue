<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { useField, useForm } from 'vee-validate'
import * as yup from 'yup'
import apiClient from '@/services/AxiosClient'
import NewsService, { type CreateNewsPayload } from '@/services/NewsService'
import { useAuthStore } from '@/stores/auth'
import { useMessageStore } from '@/stores/message'

const router = useRouter()
const authStore = useAuthStore()
const messageStore = useMessageStore()

const validationSchema = yup.object({
  topic: yup.string().trim().required('Topic is required'),
  shortDetail: yup.string().trim().required('Short detail is required'),
  fullDetail: yup.string().trim().required('Full detail is required'),
  imageUrl: yup.string().trim().required('Image is required')
    .test('valid-url', 'Please provide a valid URL', (value: string | undefined) => {
      if (!value) {
        return true
      }
      try {
        // Using URL constructor ensures consistent URL validation across browsers.
        new URL(value)
        return true
      } catch {
        return false
      }
    })
    .optional(),
  status: yup
    .mixed<'FAKE' | 'NOT_FAKE' | 'UNDECIDED'>()
    .oneOf(['FAKE', 'NOT_FAKE', 'UNDECIDED'])
    .default('UNDECIDED'),
})

type AddNewsFormValues = yup.InferType<typeof validationSchema>

const { handleSubmit, isSubmitting, resetForm: resetVeeForm, setFieldValue } = useForm<AddNewsFormValues>({
  validationSchema,
  initialValues: {
    topic: '',
    shortDetail: '',
    fullDetail: '',
    imageUrl: '',
    status: 'UNDECIDED' as const,
  },
})

const { value: topic, errorMessage: topicError } = useField<string>('topic')
const { value: shortDetail, errorMessage: shortDetailError } = useField<string>('shortDetail')
const { value: fullDetail, errorMessage: fullDetailError } = useField<string>('fullDetail')
const { value: imageUrl, errorMessage: imageUrlError } = useField<string>('imageUrl')

const formError = ref<string | null>(null)
const isUploadingImage = ref(false)
const uploadMessage = ref<string | null>(null)
const uploadMessageType = ref<'success' | 'error' | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

const hasAuthoringAccess = computed(() => {
  const roles = authStore.user?.roles ?? []
  return roles.includes('MEMBER') || roles.includes('ADMIN')
})

const cleanedImageUrl = computed(() => imageUrl.value?.trim() ?? '')
const hasImage = computed(() => cleanedImageUrl.value.length > 0)
const imagePreviewUrl = computed(() => (!imageUrlError.value ? cleanedImageUrl.value : ''))

const canSubmit = computed(() => {
  return (
    hasAuthoringAccess.value &&
    topic.value.trim().length > 0 &&
    shortDetail.value.trim().length > 0 &&
    fullDetail.value.trim().length > 0 &&
    !imageUrlError.value &&
    !isSubmitting.value &&
    !isUploadingImage.value
  )
})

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
  setFieldValue('imageUrl', '')
  uploadMessage.value = null
  uploadMessageType.value = null
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const resetForm = () => {
  resetVeeForm({
    values: {
      topic: '',
      shortDetail: '',
      fullDetail: '',
      imageUrl: '',
      status: 'UNDECIDED',
    },
  })
  formError.value = null
  uploadMessage.value = null
  uploadMessageType.value = null
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const submitForm = handleSubmit(
  async (values: AddNewsFormValues) => {
    formError.value = null

    if (!ensureAuthenticated()) {
      formError.value = 'Only members and admins can add a news article.'
      return
    }

    const payload: CreateNewsPayload = {
      topic: values.topic,
      shortDetail: values.shortDetail,
      fullDetail: values.fullDetail,
      status: values.status,
    }

    const imageUrlValue = values.imageUrl?.trim()
    if (imageUrlValue) {
      payload.imageNews = imageUrlValue
    }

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
    }
  },
  () => {
    formError.value = 'Please fix the validation errors before submitting.'
  },
)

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
    setFieldValue('imageUrl', uploadedUrl)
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
  <div class="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-white dark:via-gray-400 dark:to-indigo-200">
    <div class="mx-auto max-w-6xl px-4 py-8">
      <!-- Header -->
      <div class="mb-8">
        <button
          type="button"
          class="mb-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-green-700 transition hover:bg-green-100"
          @click="router.push({ name: 'home-view' })"
        >
          <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to News
        </button>
        
        <h1 class="text-3xl font-bold text-gray-900">Add News</h1>
        <p class="mt-2 text-gray-600">Create and publish a new article</p>
      </div>

      <!-- Main Form -->
      <form @submit.prevent="submitForm" class="space-y-6">
        <div class="grid gap-6 lg:grid-cols-3">
          <!-- Left Column - Form Fields -->
          <div class="lg:col-span-2 space-y-6">
            <!-- Headline -->
            <div class="rounded-lg bg-white p-6 shadow">
              <label class="mb-2 block text-sm font-medium text-gray-700 ">
                Topic <span class="ml-1 text-xs text-gray-500">(Required)</span>
              </label>
              <input
                v-model="topic"
                type="text"
                placeholder="Enter the news Topic..."
                class="w-full rounded-lg border border-gray-300 px-4 py-2.5 dark:text-gray-700 focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-200"
              />
              <p v-if="topicError" class="mt-2 text-sm text-red-600">
                {{ topicError }}
              </p>
            </div>

            <!-- Summary -->
            <div class="rounded-lg bg-white p-6 shadow">
              <label class="mb-2 block text-sm font-medium text-gray-700">
                ShortDetail <span class="ml-1 text-xs text-gray-500">(Required)</span>
              </label>
              <textarea
                v-model="shortDetail"
                rows="3"
                placeholder="Provide a short Detail of the news..."
                class="w-full rounded-lg border border-gray-300 px-4 py-2.5 dark:text-gray-700 focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-200"
              ></textarea>
              <p v-if="shortDetailError" class="mt-2 text-sm text-red-600">
                {{ shortDetailError }}
              </p>
            </div>

            <!-- Full Details -->
            <div class="rounded-lg bg-white p-6 shadow">
              <label class="mb-2 block text-sm font-medium text-gray-700">
                Full Details <span class="ml-1 text-xs text-gray-500">(Required)</span>
              </label>
              <textarea
                v-model="fullDetail"
                rows="10"
                placeholder="Write the full story here..."
                class="w-full rounded-lg border border-gray-300 px-4 py-2.5 dark:text-gray-700 focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-200"
              ></textarea>
              <p v-if="fullDetailError" class="mt-2 text-sm text-red-600">
                {{ fullDetailError }}
              </p>
            </div>
          </div>

          <!-- Right Column - Image Upload & Preview -->
          <div class="space-y-6">
            <!-- Image Upload -->
            <div class="rounded-lg bg-white p-6 shadow">
              <label class="mb-4 block text-sm font-medium text-gray-700">Cover Image
                <span class="ml-1 text-xs text-gray-500">(Required)</span>
              </label>

              <!-- Upload Button -->
              <label class="block cursor-pointer rounded-lg border-2 border-dashed border-gray-300 p-6 text-center transition hover:border-green-500 hover:bg-green-50">
                <input
                  ref="fileInput"
                  type="file"
                  accept="image/*"
                  class="hidden"
                  :disabled="isUploadingImage"
                  @change="onImageFileSelected"
                />
                <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p class="mt-2 text-sm font-medium text-gray-700">
                  {{ isUploadingImage ? 'Uploading...' : 'Click to upload' }}
                </p>
                <p class="mt-1 text-xs text-gray-500">PNG, JPG, GIF up to 5MB</p>
              </label>

              <!-- Upload Message -->
              <p
                v-if="uploadMessage"
                :class="[
                  'mt-3 text-sm font-medium text-center',
                  uploadMessageType === 'success' ? 'text-green-600' : 'text-red-600'
                ]"
              >
                {{ uploadMessage }}
              </p>

              <!-- URL Input -->
              <div class="mt-4 space-y-2">
                <label class="block text-xs font-medium text-gray-600">Or paste image URL</label>
                <input
                  v-model="imageUrl"
                  type="url"
                  placeholder="https://example.com/image.jpg"
                  class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:text-gray-700 focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-200"
                />
                <p v-if="imageUrlError" class="text-xs text-red-600">
                  {{ imageUrlError }}
                </p>
              </div>

              <!-- Clear Image Button -->
              <button
                v-if="hasImage"
                type="button"
                class="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                @click="clearImage"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
                Remove Image
              </button>
            </div>

            <!-- Image Preview -->
            <div class="rounded-lg bg-white p-6 shadow">
              <h3 class="mb-3 text-sm font-medium text-gray-700">Preview</h3>
              <div class="aspect-video w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                <img
                  v-if="imagePreviewUrl"
                  :src="imagePreviewUrl"
                  alt="Preview"
                  class="h-full w-full object-cover"
                />
                <div v-else class="flex h-full flex-col items-center justify-center text-center">
                  <svg class="mb-2 h-12 w-12 text-gray-300" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                  </svg>
                  <p class="text-sm text-gray-500">No image</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="rounded-lg bg-white p-6 shadow">
          <div v-if="formError" class="mb-4 flex items-center gap-2 text-sm font-medium text-red-600">
            <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
            </svg>
            {{ formError }}
          </div>
          
          <div class="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              class="rounded-lg border border-gray-300 bg-white px-6 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              @click="resetForm"
            >
              Clear Form
            </button>
            <button
              type="submit"
              :disabled="!canSubmit"
              class="rounded-lg bg-gradient-to-r from-[#19B917] to-green-600 hover:from-[#159a14] hover:to-green-700 px-8 py-2.5 text-sm font-medium text-white shadow-sm transition focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-gradient-to-r dark:from-indigo-500 dark:to-purple-600 dark:hover:from-indigo-600 dark:hover:to-purple-700 dark:focus:ring-indigo-500"
            >
              <span v-if="!isSubmitting">Publish News</span>
              <span v-else>Publishing...</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>
</template>
