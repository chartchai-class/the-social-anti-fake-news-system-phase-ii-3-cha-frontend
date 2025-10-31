<script setup lang="ts">
import InputText from '@/components/InputText.vue'
import * as yup from 'yup'
import { useField, useForm } from 'vee-validate'
import { useAuthStore } from '@/stores/auth'
import { useMessageStore } from '@/stores/message'
import router from '@/router'
import axios from 'axios'
import { ref } from 'vue'

const messageStore = useMessageStore()
const authStore = useAuthStore()


const schema = yup.object({
  firstname: yup.string().required('Name is required'),
  lastname: yup.string().required('Surname is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Use at least 6 characters').required('Password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords must match')
    .required('Please confirm your password'),
})

const { errors, handleSubmit, isSubmitting } = useForm({
  validationSchema: schema,
  initialValues: {
    firstname: '',
    lastname: '',
    email: '',
    password: '',
    confirmPassword: '',
  },
})

const { value: firstname } = useField<string>('firstname')
const { value: lastname } = useField<string>('lastname')
const { value: email } = useField<string>('email')
const { value: password } = useField<string>('password')
const { value: confirmPassword } = useField<string>('confirmPassword')

// 📸 Profile image preview
const imageFile = ref<File | null>(null)
const previewUrl = ref<string | null>(null)
const handleImageChange = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) {
    imageFile.value = file
    previewUrl.value = URL.createObjectURL(file)
  }
}

const flashMessage = (text: string) => {
  messageStore.updateMessages(text)
  setTimeout(() => messageStore.resetMessages(), 3000)
}


const onSubmit = handleSubmit(async (values) => {
  try {
    let profileImageUrl: string | undefined
    let uploadFailedMessage: string | null = null
    const uploadEndpoint =
      import.meta.env.VITE_UPLOAD_URL || `${import.meta.env.VITE_BACKEND_URL}/uploadImage`

    if (imageFile.value) {
      const form = new FormData()
      form.append('image', imageFile.value)

      try {
        const uploadRes = await axios.post(uploadEndpoint, form, {
          headers: { 'Content-Type': 'multipart/form-data' },
          withCredentials: true,
        })

        profileImageUrl = uploadRes.data.url || uploadRes.data.name || undefined
      } catch (uploadError: unknown) {
        console.warn('Profile image upload failed', uploadError)
        if (axios.isAxiosError(uploadError)) {
          const status = uploadError.response?.status
          const statusMsg = status ? ` (HTTP ${status})` : ''
          const serverMessage =
            (uploadError.response?.data as { message?: string } | undefined)?.message
          if (status === 403) {
            uploadFailedMessage =
              'Profile image upload is not permitted. Registration will continue without it.'
          } else {
            uploadFailedMessage =
              `Could not upload profile image${statusMsg}. ${serverMessage ?? 'Registration will continue without it.'}`
          }
        } else {
          uploadFailedMessage =
            'Could not upload profile image. Registration will continue without it.'
        }
      }
    }

    await authStore.register({
      firstname: values.firstname,
      lastname: values.lastname,
      email: values.email,
      password: values.password,
      profileImageUrl,
    })

    flashMessage(
      uploadFailedMessage
        ? `${uploadFailedMessage} Please log in.`
        : 'Registration successful! Please log in.'
    )
    router.push({ name: 'login' })
  } catch (error: unknown) {
    console.error(error)
    const responseMessage =
      axios.isAxiosError(error) && error.response?.data?.message
        ? error.response.data.message
        : 'Could not complete registration.'
    flashMessage(responseMessage)
  }
})
</script>

<template>
  <div class="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-50 to-green-100 dark:from-white dark:via-gray-400 dark:to-indigo-200 px-4 py-8">
    <!-- Card Container -->
    <div class="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
      <!-- Title -->
      <h1 class="text-3xl font-bold text-center text-gray-800 mb-6">Create Account</h1>

      <form class="flex flex-col gap-5" @submit.prevent="onSubmit">
        <!-- Profile Upload -->
        <div class="flex flex-col items-center mb-2">
          <label for="image" class="cursor-pointer">
            <div
              class="w-24 h-24 rounded-full border-4 border-green-200 flex items-center justify-center overflow-hidden bg-gray-50 hover:border-green-400 transition-colors duration-200"
            >
              <img
                v-if="previewUrl"
                :src="previewUrl"
                alt="Profile Preview"
                class="object-cover w-full h-full"
              />
              <span v-else class="text-gray-400 text-sm font-medium">Upload</span>
            </div>
          </label>
          <input id="image" type="file" class="hidden" accept="image/*" @change="handleImageChange" />
          <p class="text-xs text-gray-500 mt-2">Profile image (optional)</p>
        </div>

        <!-- Name & Surname (2 columns on larger screens) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Name</label>
            <InputText v-model="firstname" placeholder="First name" :error="errors.firstname" />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Surname</label>
            <InputText v-model="lastname" placeholder="Last name" :error="errors.lastname" />
          </div>
        </div>

        <!-- Email -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Email</label>
          <InputText v-model="email" type="email" placeholder="example@mail.com" :error="errors.email" />
        </div>

        <!-- Password -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Password</label>
          <InputText v-model="password" type="password" placeholder="••••••••" :error="errors.password" />
        </div>

        <!-- Confirm Password -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
          <InputText
            v-model="confirmPassword"
            type="password"
            placeholder="••••••••"
            :error="errors.confirmPassword"
          />
        </div>

        <!-- Error Message -->
        <p v-if="messageStore.messages" class="text-red-500 text-sm text-center -mt-2">
          {{ messageStore.messages }}
        </p>

        <!-- Submit Button -->
        <button
          type="submit"
          :disabled="isSubmitting"
          class="bg-gradient-to-r from-[#19B917] to-green-600 hover:from-[#159a14] hover:to-green-700 text-white font-semibold py-3 rounded-lg mt-2 transition-all duration-200 shadow-md hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 dark:bg-gradient-to-r dark:from-indigo-500 dark:to-purple-600 dark:hover:from-indigo-600 dark:hover:to-purple-700 dark:disabled:opacity-60"
        >
          {{ isSubmitting ? 'Creating account...' : 'Sign up' }}
        </button>
      </form>

      <!-- Divider -->
      <div class="relative my-6">
        <div class="absolute inset-0 flex items-center">
          <div class="w-full border-t border-gray-300"></div>
        </div>
        <div class="relative flex justify-center text-sm">
          <span class="px-4 bg-white text-gray-500">or</span>
        </div>
      </div>

      <!-- Login link -->
      <p class="text-center text-sm text-gray-600">
        Already have an account?
        <router-link
          :to="{ name: 'login' }"
          class="font-semibold text-green-600 hover:text-green-500 transition-colors"
        >
          Log In
        </router-link>
      </p>
    </div>
  </div>
</template>
