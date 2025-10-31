<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useVotesStore } from '@/stores/votes'
import VoteResultCard from '@/components/VoteResultCard.vue'
import { useMessageStore } from '@/stores/message'
import { useAuthStore } from '@/stores/auth'
import { useForm, useField } from 'vee-validate'
import * as yup from 'yup'
import axios from 'axios'
import { status } from 'nprogress'

const route = useRoute()
const router = useRouter()
const newsId = String(route.params.id ?? '')
const votes = useVotesStore()
const messageStore = useMessageStore()
const authStore = useAuthStore()

interface ImageAttachment {
  id: string
  previewUrl: string
  file?: File
  remoteUrl?: string
}

const voteSchema = yup.object({
  choice: yup.string().required('Please select your voting option.'),
  comment: yup
    .string()
    .trim()
    .required('Please enter your comment before submitting.'),
  imageUrlInput: yup
    .string()
    .trim()
    .url('Please enter a valid image URL (starting with http or https)')
    .optional(),
})

const { handleSubmit, errors } = useForm({
  validationSchema: voteSchema,
})

type Choice = 'fake' | 'not_fake'
const { value: choice } = useField<'not_fake' | 'fake' | ''>('choice')
const { value: comment } = useField<string>('comment')
const { value: imageUrlInput } = useField<string>('imageUrlInput')

const isSubmitting = ref(false)
const isUploadingImage = ref(false)
const attachments = ref<{ id: string; previewUrl: string; remoteUrl?: string; file?: File }[]>([])
const uploadError = ref<string | null>(null)
const imageInput = ref<HTMLInputElement | null>(null)

const createAttachmentId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`

const resolveUploadEndpoint = () => {
  const configured = import.meta.env.VITE_UPLOAD_URL
  if (configured && configured.trim().length > 0) {
    return configured
  }
  const backend = import.meta.env.VITE_BACKEND_URL
  return `${backend ?? 'http://localhost:8080'}/uploadImage`
}

const uploadImageToSupabase = async (file: File): Promise<string> => {
  const endpoint = resolveUploadEndpoint()
  const formData = new FormData()
  formData.append('image', file)

  const response = await axios.post(endpoint, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    withCredentials: true,
  })

  const data = response.data as { url?: unknown; name?: unknown }
  const urlCandidate =
    (typeof data.url === 'string' && data.url.trim().length > 0 && data.url) ||
    (typeof data.name === 'string' && data.name.trim().length > 0 && data.name)

  if (!urlCandidate) {
    throw new Error('Upload succeeded but no public URL was returned.')
  }

  return urlCandidate
}

const ensureAuthenticated = () => {
  if (authStore.token) {
    return true
  }

  const storedToken = localStorage.getItem('access_token')
  const storedUserRaw = localStorage.getItem('user')

  if (storedToken && storedUserRaw) {
    try {
      const parsedUser = JSON.parse(storedUserRaw)
      authStore.reload(storedToken, parsedUser)
      return true
    } catch (error) {
      console.error('Failed to parse stored user payload', error)
      localStorage.removeItem('user')
    }
  }

  messageStore.updateMessages('Please log in before voting or commenting.')
  setTimeout(() => messageStore.resetMessages(), 2000)
  router.push({ name: 'login', query: { redirect: route.fullPath } })
  return false
}

onMounted(async () => {
  try {
    await votes.fetchSummary(newsId)
  } catch (error) {
    console.error('Failed to load vote summary:', error)
  }
})

const revokePreview = (attachment: ImageAttachment) => {
  if (attachment.previewUrl.startsWith('blob:')) {
    URL.revokeObjectURL(attachment.previewUrl)
  }
}

const resetAttachments = () => {
  attachments.value.forEach(revokePreview)
  attachments.value = []
  uploadError.value = null
  imageUrlInput.value = ''
  if (imageInput.value) {
    imageInput.value.value = ''
  }
}

const removeAttachment = (id: string) => {
  const index = attachments.value.findIndex((item) => item.id === id)
  if (index >= 0) {
    revokePreview(attachments.value[index])
    attachments.value.splice(index, 1)
  }
  uploadError.value = null
  if (attachments.value.length === 0 && imageInput.value) {
    imageInput.value.value = ''
  }
}

const addFilesAsAttachments = (files: FileList | null) => {
  if (!files) return
  Array.from(files)
    .filter((file) => file.type.startsWith('image/'))
    .forEach((file) => {
      const id = createAttachmentId()
      const previewUrl = URL.createObjectURL(file)
      attachments.value.push({ id, previewUrl, file })
    })
}

const isDragOver = ref(false)
const onDragEnter = (event: DragEvent) => {
  event.preventDefault()
  event.stopPropagation()
  isDragOver.value = true
}

const onDragOver = (event: DragEvent) => {
  event.preventDefault()
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'copy'
  }
}

const onDragLeave = (event: DragEvent) => {
  if (event.currentTarget instanceof HTMLElement && event.relatedTarget instanceof HTMLElement) {
    if (event.currentTarget.contains(event.relatedTarget)) {
      return
    }
  }
  isDragOver.value = false
}

const onDrop = (event: DragEvent) => {
  event.preventDefault()
  event.stopPropagation()
  isDragOver.value = false
  const files = event.dataTransfer?.files
  if (files && files.length > 0) {
    addFilesAsAttachments(files)
    uploadError.value = null
  }
  event.dataTransfer?.clearData()
}

const onImageSelected = (event: Event) => {
  const input = event.target as HTMLInputElement
  addFilesAsAttachments(input.files)
  uploadError.value = null
  if (imageInput.value) imageInput.value.value = ''
}

const ensureUploadedImageUrls = async (): Promise<string[]> => {
  const attachmentsNeedingUpload = attachments.value.filter(
    (item) => item.file && !item.remoteUrl,
  )
  if (attachmentsNeedingUpload.length === 0) {
    return attachments.value
      .map((item) => item.remoteUrl)
      .filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
  }
  isUploadingImage.value = true
  uploadError.value = null

  try {
    for (const attachment of attachmentsNeedingUpload) {
      if (!attachment.file) continue
      const url = await uploadImageToSupabase(attachment.file)
      attachment.remoteUrl = url
      attachment.file = undefined
      revokePreview(attachment)
      attachment.previewUrl = url
    }
    return attachments.value
      .map((item) => item.remoteUrl)
      .filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
  } catch (error: unknown) {
    console.error('Image upload failed:', error)
    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      const statusMsg = status ? ` (HTTP ${status})` : ''
      const serverMessage = (error.response?.data as { message?: string } | undefined)?.message
      uploadError.value =
        serverMessage ??
        `Could not upload image${statusMsg}. Please try again or remove the attachment.`
    } else {
      uploadError.value = 'Could not upload image. Please try again or remove the attachment.'
    }
    throw error
  } finally {
    isUploadingImage.value = false
  }
}

onMounted(() => votes.fetchSummary(newsId))
onBeforeUnmount(() => attachments.value.forEach((a) => URL.revokeObjectURL(a.previewUrl)))


const onSubmit = handleSubmit(async (values) => {
    if (!ensureAuthenticated()) return

    isSubmitting.value = true
    try {
      const imageUrls = await ensureUploadedImageUrls()
      await votes.castVote({
        newsId,
        comment: values.comment.trim(),
        vote: values.choice as Choice,
        imageUrl:
          imageUrls.length > 0
            ? imageUrls
            : values.imageUrlInput
            ? [values.imageUrlInput]
            : undefined,
        createdAt: new Date().toISOString(),
      })

      messageStore.updateMessages('Voting successful! Thank you 🙌')
      setTimeout(() => messageStore.resetMessages(), 2000)
      router.push({ name: 'news-comment-list-view', params: { id: newsId } })
      choice.value = ''
      comment.value = ''
      imageUrlInput.value = ''
      resetAttachments()
    } catch (error) {
      console.error('Failed to submit vote:', error)

      let message = 'Failed to submit vote. Please try again.'

      if (axios.isAxiosError(error)) {
        const status = error.response?.status
        const data = error.response?.data

        if (status === 401) {
          message = 'Please log in before voting.'
        } else if (status === 400 || status === 409) {
          if (typeof data === 'string') {
            message = data
          } else if (data && typeof data === 'object') {
            message =
              (data.message as string) ||
              (data.error as string) ||
              'You have already voted for this news.'
          } else {
            message = 'You have already voted for this news.'
          }
        }
      }
      messageStore.updateMessages(message)
      setTimeout(() => messageStore.resetMessages(), 2000)
    } finally {
      isSubmitting.value = false
    }
  },
  (errors) => {
    console.warn('Validation failed:', errors)
    messageStore.updateMessages('Please fill in all required fields before submitting.')
    setTimeout(() => messageStore.resetMessages(), 2500)
  }
)
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100]">
      <!-- Enhanced Result Card with backdrop -->
      <div class="relative">
        <div
          class="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur-xl opacity-20"
        ></div>
        <div
          class="relative backdrop-blur-sm bg-white/80 rounded-2xl shadow-xl border border-white/20"
        >
          <VoteResultCard />
        </div>
      </div>

      <!-- Enhanced Voting Section -->
      <section class="mt-12">
        <div class="text-center mb-8">
          <h2
            class="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-3"
          >
            Can we trust this news?
          </h2>
          <p class="text-gray-600 text-lg">Vote and let us know.</p>
        </div>

        <form class="space-y-8" @submit.prevent="onSubmit">
          <!-- Vote Options -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label class="group cursor-pointer">
              <input type="radio" value="not_fake" v-model="choice" class="sr-only" />
              <div
                class="relative overflow-hidden rounded-2xl border-2 transition-all duration-300 bg-white hover:shadow-xl"
                :class="
                  choice === 'not_fake'
                    ? 'border-emerald-500 shadow-lg shadow-emerald-500/20 bg-gradient-to-br from-emerald-50 to-green-50'
                    : 'border-gray-200 hover:border-emerald-300'
                "
              >
                <div class="p-6 text-center">
                  <div
                    class="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center transition-colors duration-300"
                    :class="
                      choice === 'not_fake'
                        ? 'bg-emerald-500 text-white'
                        : 'bg-gray-100 text-gray-400 group-hover:bg-emerald-100 group-hover:text-emerald-600'
                    "
                  >
                    <svg class="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fill-rule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                  </div>
                  <h3 class="text-xl font-bold text-emerald-700 mb-2">Not Fake News</h3>
                  <p class="text-gray-600">This news seems real.</p>
                </div>
                <div
                  v-if="choice === 'not_fake'"
                  class="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-green-500/10 animate-pulse"
                ></div>
              </div>
            </label>

            <label class="group cursor-pointer">
              <input type="radio" value="fake" v-model="choice" class="sr-only" />
              <div
                class="relative overflow-hidden rounded-2xl border-2 transition-all duration-300 bg-white hover:shadow-xl"
                :class="
                  choice === 'fake'
                    ? 'border-red-500 shadow-lg shadow-red-500/20 bg-gradient-to-br from-red-50 to-pink-50'
                    : 'border-gray-200 hover:border-red-300'
                "
              >
                <div class="p-6 text-center">
                  <div
                    class="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center transition-colors duration-300"
                    :class="
                      choice === 'fake'
                        ? 'bg-red-500 text-white'
                        : 'bg-gray-100 text-gray-400 group-hover:bg-red-100 group-hover:text-red-600'
                    "
                  >
                    <svg class="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fill-rule="evenodd"
                        d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                  </div>
                  <h3 class="text-xl font-bold text-red-700 mb-2">Fake News</h3>
                  <p class="text-gray-600">This news seems false .</p>
                </div>
                <div
                  v-if="choice === 'fake'"
                  class="absolute inset-0 bg-gradient-to-r from-red-500/10 to-pink-500/10 animate-pulse"
                ></div>
              </div>
            </label>
          </div>
          <p v-if="errors.choice" class="text-red-500 text-sm text-center">
            {{ errors.choice }}
          </p>

          <!-- Form Fields -->
          <div
            class="bg-white/70 backdrop-blur-sm rounded-2xl p-8 shadow-lg border border-white/20"
          >
            <div class="space-y-6">

              <!-- Comment Textarea -->
              <div class="group">
                <label class="mb-4 block text-sm font-semibold text-gray-700">Your Comment
                  <span class="ml-1 text-xs font-medium text-gray-500">(Required)</span>
                 </label>
                <textarea
                  rows="4"
                  placeholder="Comment here..."
                  v-model.trim="comment"
                  class="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:ring-0 transition-colors duration-200 bg-white/50 backdrop-blur-sm placeholder-gray-400 resize-none dark:text-gray-700"
                ></textarea>
                <p v-if="errors.comment" class="text-red-500 text-sm mt-1">
                  {{ errors.comment }}
                </p>
              </div>

              <!-- Image Upload -->
              <div class="group">
                <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <label class="mb-4 block text-sm font-semibold text-gray-700">Cover Image
                    <span class="ml-1 text-xs font-medium text-gray-500">(optional)</span>
                  </label>
                  <button
                    v-if="attachments.length > 0"
                    type="button"
                    class="inline-flex items-center gap-2 rounded-full border border-red-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-red-500 transition-all duration-200 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                    @click="resetAttachments"
                  >
                    <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Clear all
                  </button>
                </div>

                <div class="space-y-4">
                  <label class="block cursor-pointer">
                    <input
                      ref="imageInput"
                      type="file"
                      multiple
                      accept="image/*"
                      class="sr-only"
                      @change="onImageSelected"
                    />
                    <div
                      class="relative flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-blue-200 bg-gradient-to-br from-white/70 to-blue-50/70 px-6 py-10 text-center transition-all duration-300 hover:border-blue-400 hover:bg-blue-50/90"
                      :class="{
                        'border-blue-500 bg-blue-50/90 shadow-lg ring-2 ring-blue-200': isDragOver,
                      }"
                      @dragenter="onDragEnter"
                      @dragover="onDragOver"
                      @dragleave="onDragLeave"
                      @drop="onDrop"
                    >
                      <span class="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600 shadow-inner">
                        <svg class="h-6 w-6" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            d="M3 3a2 2 0 00-2 2v3a1 1 0 001 1h1v6a2 2 0 002 2h10a2 2 0 002-2V9h1a1 1 0 001-1V5a2 2 0 00-2-2H3zm12 12H5V9h10v6zM4 5h12v2H4V5z"
                          />
                        </svg>
                      </span>
                      <div class="space-y-1">
                        <p class="text-base font-semibold text-slate-700 transition-colors duration-200" :class="isDragOver ? 'text-blue-600' : ''">
                          {{ isDragOver ? 'Drop images to attach them ✨' : 'Click to browse or drag & drop images' }}
                        </p>
                        <p class="text-xs text-slate-500">
                          PNG, JPG, GIF up to 5MB each. You can attach multiple images.
                        </p>
                      </div>
                    </div>
                  </label>

                  <div class="space-y-2">
                    <label class="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Or paste an image URL
                    </label>
                    <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div class="relative flex-1">
                        <input
                          type="url"
                          v-model="imageUrlInput"
                          placeholder="https://your-image-link.com/example.jpg"
                          class="w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-3 text-sm shadow-sm outline-none transition-all duration-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:text-gray-700"
                        />
                        <p v-if="errors.imageUrlInput" class="text-red-500 text-sm mt-1">
                          {{ errors.imageUrlInput }}
                        </p>
                      </div>
                      <p class="text-xs text-slate-500 sm:w-48">
                        We’ll preview the image automatically when the URL is valid.
                      </p>
                    </div>
                  </div>

                  <div v-if="isUploadingImage" class="flex items-center gap-2 text-sm text-slate-500">
                    <svg class="h-4 w-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    Uploading images to Supabase...
                  </div>

                  <p v-if="uploadError" class="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
                    {{ uploadError }}
                  </p>

                  <div
                    v-if="attachments.length > 0"
                    class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    <div
                      v-for="image in attachments"
                      :key="image.id"
                      class="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white/80 shadow-sm transition-transform duration-300 hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div class="absolute left-3 top-3 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-slate-600 shadow">
                        {{ image.remoteUrl ? 'Ready' : 'Pending upload' }}
                      </div>
                      <button
                        type="button"
                        class="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow transition-colors duration-200 hover:bg-red-500 hover:text-white"
                        @click="removeAttachment(image.id)"
                        aria-label="Remove image"
                      >
                        <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                      <div class="relative flex h-48 items-center justify-center bg-slate-100">
                        <img
                          :src="image.previewUrl"
                          alt="Selected image preview"
                          class="max-h-full max-w-full object-contain"
                        />
                        <div
                          v-if="isUploadingImage && image.file"
                          class="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-sm"
                        >
                          <svg class="h-7 w-7 animate-spin text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                          </svg>
                        </div>
                      </div>
                      <div class="flex items-center justify-end border-t border-slate-100 bg-white/90 px-3 py-2">
                        <button
                          type="button"
                          class="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-500 transition-colors duration-200 hover:bg-red-100 hover:text-red-600"
                          @click="removeAttachment(image.id)"
                        >
                          <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Submit Button -->
          <div class="flex justify-center pt-6">
            <button
              type="submit"
              :disabled="isSubmitting || isUploadingImage"
              class="group relative px-8 py-4 bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 text-white font-semibold rounded-full shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-md dark:bg-gradient-to-r dark:from-indigo-500 dark:via-purple-500 dark:to-purple-600 dark:hover:from-indigo-600 dark:hover:via-purple-600 dark:hover:to-purple-700"
            >
              <span v-if="!isSubmitting" class="flex items-center gap-2">
                <svg
                  class="w-5 h-5 group-hover:rotate-12 transition-transform duration-300"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z"
                  ></path>
                </svg>
                Submit Vote
              </span>
              <span v-else class="flex items-center gap-2">
                <svg
                  class="w-5 h-5 animate-spin"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  ></path>
                </svg>
                Submitting...
              </span>
            </button>
          </div>
        </form>
      </section>
  </div>
</template>
