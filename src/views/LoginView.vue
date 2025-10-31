<script setup lang="ts">
import InputText from '@/components/InputText.vue'
import * as yup from 'yup'
import { useField, useForm } from 'vee-validate'
import { useAuthStore } from '@/stores/auth'
import { useMessageStore } from '@/stores/message'
import router from '@/router'
import { RouterLink } from 'vue-router'
import { computed } from 'vue'
import axios from 'axios'

interface LoginFormValues {
  email: string
  password: string
}

const authStore = useAuthStore()
const messageStore = useMessageStore()

const schema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().required('Password is required')
})

const { errors, handleSubmit } = useForm<LoginFormValues>({
  validationSchema: schema,
  initialValues: { email: '', password: '' }
})

const { value: email } = useField<string>('email')
const { value: password } = useField<string>('password')

const hasRegisterRoute = computed(() => router.hasRoute('register'))

const onSubmit = handleSubmit(async (values: LoginFormValues) => {
  try {
    const response = await authStore.login(values.email, values.password)
    console.log('response', response.data)

    const roles = response.data.user.roles || []
    if (roles.includes('ADMIN')) {
      router.push({ name: 'home-view' })
    } else if (roles.includes('MEMBER')) {
      router.push({ name: 'home-view' })
    } else {
      router.push({ name: 'home-view' })
    }
  } catch (err: unknown) {
    console.error(err)
    const errorMessage =
      axios.isAxiosError(err) && err.response?.data?.message
        ? err.response.data.message
        : 'Invalid email or password'
    messageStore.updateMessages(errorMessage)
    setTimeout(() => {
      messageStore.resetMessages()
    }, 3000)
  }
})
</script>

<template>
  <div class="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-50 to-green-100 dark:from-white dark:via-gray-400 dark:to-indigo-200">
    <!-- Card Container -->
    <div class="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
      <!-- Title -->
      <h1 class="text-3xl font-bold text-center text-gray-800 mb-8">Welcome</h1>

      <!-- Form -->
      <form @submit.prevent="onSubmit" class="flex flex-col gap-5">
        <!-- Email -->
        <div class="flex flex-col">
          <label class="mb-2 text-sm font-medium text-gray-700">Email</label>
          <InputText
            v-model="email"
            type="email"
            placeholder="Enter your email"
            :error="errors.email"
          />
        </div>

        <!-- Password -->
        <div class="flex flex-col">
          <label class="mb-2 text-sm font-medium text-gray-700">Password</label>
          <InputText
            v-model="password"
            type="password"
            placeholder="Enter your password"
            :error="errors.password"
          />
        </div>

        <!-- Error Message -->
        <p v-if="messageStore.messages" class="text-red-500 text-sm text-center -mt-2">
          {{ messageStore.messages }}
        </p>

        <!-- Button -->
        <button
          type="submit"
          class="bg-gradient-to-r from-[#19B917] to-green-600 hover:from-[#159a14] hover:to-green-700 text-white font-semibold py-3 rounded-lg mt-2 transition-all duration-200 shadow-md hover:shadow-lg dark:bg-gradient-to-r dark:from-indigo-500 dark:to-purple-600 dark:hover:from-indigo-600 dark:hover:to-purple-700"
        >
          Login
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

      <!-- Register link -->
      <p v-if="hasRegisterRoute" class="text-center text-sm text-gray-600">
        Don't have an account?
        <RouterLink
          :to="{ name: 'register' }"
          class="font-semibold text-green-600 hover:text-green-500 dark:text-indigo-300 dark:hover:text-indigo-200 transition-colors"
        >
          Sign Up
        </RouterLink>
      </p>
    </div>
  </div>
</template>
