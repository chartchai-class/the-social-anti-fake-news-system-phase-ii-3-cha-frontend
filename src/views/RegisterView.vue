<script setup lang="ts">
import InputText from '@/components/InputText.vue'
import * as yup from 'yup'
import { useField, useForm } from 'vee-validate'
import { useAuthStore } from '@/stores/auth'
import { useMessageStore } from '@/stores/message'
import router from '@/router'
import type { AxiosError } from 'axios'
import { ref } from 'vue'

const messageStore = useMessageStore()
const authStore = useAuthStore()

// 🧾 Validation schema
const schema = yup.object({
  name: yup.string().required('Name is required'),
  surname: yup.string().required('Surname is required'),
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
    name: '',
    surname: '',
    email: '',
    password: '',
    confirmPassword: '',
  },
})

const { value: name } = useField<string>('name')
const { value: surname } = useField<string>('surname')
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
  messageStore.updateMessage(text)
  setTimeout(() => messageStore.resetMessage(), 3000)
}

const onSubmit = handleSubmit(async (values) => {
  try {
    // ยังไม่อัปโหลด Supabase
    await authStore.register({
      name: values.name,
      surname: values.surname,
      email: values.email,
      password: values.password,
      profileImage: imageFile.value ? imageFile.value.name : null,
    })
    flashMessage('Registration successful! Please log in.')
    router.push({ name: 'login' })
  } catch (error) {
    const responseMessage =
      (error as AxiosError<{ message?: string }>).response?.data?.message ||
      'Could not complete registration.'
    flashMessage(responseMessage)
  }
})
</script>

<template>
  <div class="min-h-screen flex items-center justify-center px-4">
    <div
      class="bg-white shadow-lg rounded-xl w-full max-w-md p-8 flex flex-col items-center"
    >
      <h2 class="text-2xl font-semibold text-gray-800 mb-6">Create your account</h2>

      <form class="w-full space-y-5" @submit.prevent="onSubmit">
        <!-- Profile Upload -->
        <div class="flex flex-col items-center">
          <label for="image" class="cursor-pointer">
            <div
              class="w-24 h-24 rounded-full border-2 border-emerald-300 flex items-center justify-center overflow-hidden bg-gray-100 hover:border-emerald-500 transition"
            >
              <img
                v-if="previewUrl"
                :src="previewUrl"
                alt="Profile Preview"
                class="object-cover w-full h-full"
              />
              <span v-else class="text-gray-400 text-sm">Upload</span>
            </div>
          </label>
          <input id="image" type="file" class="hidden" accept="image/*" @change="handleImageChange" />
          <p class="text-xs text-gray-500 mt-2">Profile image</p>
        </div>

        <!-- Name -->
        <div>
          <label class="block text-sm font-medium text-gray-700">Name</label>
          <InputText v-model="name" placeholder="First name" :error="errors.name" />
        </div>

        <!-- Surname -->
        <div>
          <label class="block text-sm font-medium text-gray-700">Surname</label>
          <InputText v-model="surname" placeholder="Last name" :error="errors.surname" />
        </div>

        <!-- Email -->
        <div>
          <label class="block text-sm font-medium text-gray-700">Email</label>
          <InputText v-model="email" type="email" placeholder="example@mail.com" :error="errors.email" />
        </div>

        <!-- Password -->
        <div>
          <label class="block text-sm font-medium text-gray-700">Password</label>
          <InputText v-model="password" type="password" placeholder="••••••••" :error="errors.password" />
        </div>

        <!-- Confirm Password -->
        <div>
          <label class="block text-sm font-medium text-gray-700">Confirm Password</label>
          <InputText
            v-model="confirmPassword"
            type="password"
            placeholder="••••••••"
            :error="errors.confirmPassword"
          />
        </div>

        <!-- Submit -->
        <button
          type="submit"
          :disabled="isSubmitting"
          class="mt-4 w-full rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 disabled:bg-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 transition"
        >
          Sign up
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-gray-500">
        Already have an account?
        <router-link
          :to="{ name: 'login' }"
          class="font-semibold text-emerald-600 hover:text-emerald-500"
        >
          Go to login
        </router-link>
      </p>
    </div>
  </div>
</template>
