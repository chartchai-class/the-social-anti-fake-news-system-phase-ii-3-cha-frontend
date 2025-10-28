<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useVotesStore } from '@/stores/votes'
import VoteResultCard from '@/components/VoteResultCard.vue'
import { useMessageStore } from '@/stores/message'
import axios from 'axios'

type Choice = 'not_fake' | 'fake'
const route = useRoute()
const router = useRouter()
const newsId = String(route.params.id ?? '')
const votes = useVotesStore()
const messageStore = useMessageStore()

interface ImageAttachment {
  id: string
  previewUrl: string
  file?: File
  remoteUrl?: string
}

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

const choice = ref<Choice | ''>('')
const comment = ref('')
const imageInput = ref<HTMLInputElement | null>(null)
const attachments = ref<ImageAttachment[]>([])
const imageUrlInput = ref('')
const uploadError = ref<string | null>(null)
const isSubmitting = ref(false)
const isUploadingImage = ref(false)

const canSubmit = computed(
  () => choice.value !== '' && !isSubmitting.value && !isUploadingImage.value,
)

onMounted(async () => {
  try {
    await votes.fetchSummary(newsId)
  } catch (error) {
    console.error('Failed to load vote summary:', error)
  }
})

watch(
  imageUrlInput,
  (value) => {
    const trimmed = value.trim()
    if (!trimmed) {
      uploadError.value = null
      return
    }

    let normalized: string
    try {
      normalized = new URL(trimmed).toString()
    } catch {
      uploadError.value = null
      return
    }

    const alreadyExists = attachments.value.some(
      (item) => item.remoteUrl === normalized || item.previewUrl === normalized,
    )
    if (alreadyExists) {
      uploadError.value = 'This image has already been added.'
      return
    }

    const id = createAttachmentId()
    attachments.value.push({
      id,
      previewUrl: normalized,
      remoteUrl: normalized,
    })
    imageUrlInput.value = ''
    uploadError.value = null
  },
  { flush: 'post' },
)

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
  Array.from(files).forEach((file) => {
    const id = createAttachmentId()
    const previewUrl = URL.createObjectURL(file)
    attachments.value.push({
      id,
      previewUrl,
      file,
    })
  })
}

const onImageSelected = (event: Event) => {
  const input = event.target as HTMLInputElement
  const selectedFiles = input.files

  if (!selectedFiles || selectedFiles.length === 0) {
    return
  }

  addFilesAsAttachments(selectedFiles)
  uploadError.value = null

  if (imageInput.value) {
    imageInput.value.value = ''
  } else {
    input.value = ''
  }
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

onBeforeUnmount(() => {
  resetAttachments()
})

async function onSubmit() {
  if (!canSubmit.value) {
    messageStore.updateMessages('Please select your voting option and fill in your name before submitting.')
    return
  }

  isSubmitting.value = true

  let imageUrlsForPayload: string[] = []
  try {
    imageUrlsForPayload = await ensureUploadedImageUrls()
  } catch (error) {
    const message =
      uploadError.value ??
      'Could not upload the attached image. Please try again or remove the attachment.'
    messageStore.updateMessages(message)
    setTimeout(() => messageStore.resetMessages(), 2000)
    isSubmitting.value = false
    return
  }

  try {
    await votes.castVote({
      newsId,
      comment: comment.value.trim() || undefined,
      imageUrl: imageUrlsForPayload.length > 0 ? imageUrlsForPayload : undefined,
      vote: choice.value as 'not_fake' | 'fake',
      createdAt: new Date().toISOString(),
    })

    messageStore.updateMessages('Voting successful! Thank you 🙌')
    setTimeout(() => messageStore.resetMessages(), 1000)

    router.push({ name: 'news-comment-list-view', params: { id: newsId } })

    choice.value = ''
    comment.value = ''
    resetAttachments()
  } catch (error) {
    console.error('Failed to submit vote:', error)
    const message =
      axios.isAxiosError(error) && error.response?.status === 401
        ? 'Please log in before voting.'
        : 'Failed to submit vote. Please try again.'
    messageStore.updateMessages(message)
    setTimeout(() => messageStore.resetMessages(), 2000)
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
    <div class="mx-auto max-w-4xl p-6">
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

          <!-- Form Fields -->
          <div
            class="bg-white/70 backdrop-blur-sm rounded-2xl p-8 shadow-lg border border-white/20"
          >
            <div class="space-y-6">

              <!-- Comment Textarea -->
              <div class="group">
                <label class="block text-sm font-semibold text-gray-700 mb-2">Your Comment</label>
                <textarea
                  rows="4"
                  placeholder="Comment here..."
                  v-model.trim="comment"
                  class="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:ring-0 transition-colors duration-200 bg-white/50 backdrop-blur-sm placeholder-gray-400 resize-none"
                ></textarea>
              </div>

              <!-- Image Upload -->
              <div class="group">
                <label class="block text-sm font-semibold text-gray-700 mb-2"
                  >Image (Optional)</label
                >
                <div class="flex flex-wrap items-center gap-3">
                  <label
                    class="px-4 py-2 rounded-xl border-2 border-dashed border-gray-300 bg-white/70 text-sm font-medium text-gray-700 cursor-pointer transition-colors duration-200 hover:border-blue-400 hover:text-blue-600"
                  >
                    <input
                      ref="imageInput"
                      type="file"
                      multiple
                      accept="image/*"
                      class="sr-only"
                      @change="onImageSelected"
                    />
                    {{ attachments.length > 0 ? 'Add more images' : 'Upload from device' }}
                  </label>
                  <button
                    v-if="attachments.length > 0"
                    type="button"
                    class="px-3 py-2 text-sm font-medium text-red-500 hover:text-red-600 transition-colors duration-200"
                    @click="resetAttachments"
                  >
                    Remove all
                  </button>
                  <span
                    v-if="isUploadingImage"
                    class="flex items-center gap-2 text-sm text-gray-500"
                  >
                    <svg
                      class="w-4 h-4 animate-spin"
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
                    Uploading...
                  </span>
                </div>
                <div class="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="url"
                    v-model="imageUrlInput"
                    placeholder="https://example.com/image.jpg"
                    class="w-full px-4 py-2 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:ring-0 transition-colors duration-200 bg-white/70 placeholder-gray-400"
                  />
                </div>
                <p v-if="uploadError" class="mt-2 text-sm text-red-600">
                  {{ uploadError }}
                </p>
                <div
                  v-if="attachments.length > 0"
                  class="mt-4 grid gap-4 sm:grid-cols-2"
                >
                  <div
                    v-for="image in attachments"
                    :key="image.id"
                    class="relative p-4 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200"
                  >
                    <img
                      :src="image.previewUrl"
                      alt="Selected image preview"
                      class="max-h-48 max-w-full object-contain rounded-lg shadow-md mx-auto"
                    />
                    <button
                      type="button"
                      class="absolute top-2 right-2 rounded-full bg-white/80 text-red-500 hover:text-red-600 px-2 py-1 text-xs font-semibold shadow"
                      @click="removeAttachment(image.id)"
                    >
                      Remove
                    </button>
                    <div
                      v-if="isUploadingImage && image.file"
                      class="absolute inset-0 bg-white/70 backdrop-blur-sm flex items-center justify-center rounded-xl"
                    >
                      <svg
                        class="w-6 h-6 animate-spin text-blue-500"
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
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Submit Button -->
          <!-- Submit Button -->
          <div class="flex justify-center pt-6">
            <button
              type="submit"
              :disabled="!canSubmit"
              class="group relative px-8 py-4 bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 text-white font-semibold rounded-full shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-md"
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
  </div>
</template>
