<script setup lang="ts">
import InputText from '@/components/InputText.vue'
import * as yup from 'yup'
import { useField, useForm } from 'vee-validate'
import { useAuthStore } from '@/stores/auth'
import { useMessageStore } from '@/stores/message'
import router from '@/router'
import { RouterLink } from 'vue-router'
import { computed } from 'vue'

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

    // เช็คบทบาท (admin / member / reader) เพื่อเปลี่ยนหน้า
    const roles = response.data.user.roles || []
    if (roles.includes('ROLE_ADMIN')) {
      router.push({ name: 'admin-dashboard' })
    } else if (roles.includes('ROLE_MEMBER')) {
      router.push({ name: 'member-news-list' })
    } else {
      router.push({ name: 'reader-news-list' })
    }

  } catch (err) {
    console.error(err)
    messageStore.updateMessages('Invalid email or password')
    setTimeout(() => {
      messageStore.resetMessages()
    }, 3000)
  }
})
</script>

<template>
  <div class="flex flex-col items-center justify-center min-h-screen bg-white">
    <!-- Title -->
    <h1 class="text-4xl font-semibold mb-10">Login</h1>

    <!-- Form -->
    <form @submit.prevent="onSubmit" class="flex flex-col gap-4 w-80">
      <!-- Email -->
      <div class="flex flex-col">
        <label class="mb-1 text-sm font-medium text-gray-800">Email</label>
        <InputText
          v-model="email"
          type="email"
          placeholder="Enter your email"
          :error="errors.email"
        />
      </div>

      <!-- Password -->
      <div class="flex flex-col">
        <label class="mb-1 text-sm font-medium text-gray-800">Password</label>
        <InputText
          v-model="password"
          type="password"
          placeholder="Enter your password"
          :error="errors.password"
        />
      </div>

      <!-- Button -->
      <button
        type="submit"
        class="bg-green-500 hover:bg-green-600 text-white font-semibold py-2 rounded-md mt-4 transition"
      >
        Login
      </button>
    </form>

    <!-- Register link -->
    <p v-if="hasRegisterRoute" class="mt-6 text-sm">
      Don’t have an account?
      <RouterLink
          :to="{ name: 'register' }"
          class="font-semibold leading-6 text-green-600 hover:text-green-500"
          >Sign Up</RouterLink
        >
    </p>

    <!-- Message -->
    <p v-if="messageStore.messages" class="text-red-500 mt-4">
      {{ messageStore.messages }}
    </p>
  </div>
</template>
