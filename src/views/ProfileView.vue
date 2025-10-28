<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import UserService from '@/services/UserService'
import type { User } from '@/types'
import { useAuthStore } from '@/stores/auth'
import { RouterLink } from 'vue-router'

const authStore = useAuthStore()
const profile = ref<User | null>(authStore.user)
const isLoading = ref(false)

const fallbackAvatar =
  'https://api.dicebear.com/7.x/avataaars/svg?backgroundColor=b6e3f4,c0aede,d1d4f9&radius=50'

const avatarUrl = computed(() => profile.value?.profileImageUrl || fallbackAvatar)

const fullName = computed(() => {
  if (!profile.value) return ''
  const name = `${profile.value.firstname ?? ''} ${profile.value.lastname ?? ''}`.trim()
  return name || profile.value.email
})

const primaryRole = computed(() => {
  const roles = profile.value?.roles ?? []
  if (roles.includes('ADMIN'))
    return { label: 'Administrator', color: 'text-red-600 bg-red-100 border-red-200' }
  if (roles.includes('MEMBER'))
    return { label: 'Member', color: 'text-emerald-600 bg-emerald-100 border-emerald-200' }
  return { label: 'Reader', color: 'text-slate-600 bg-slate-100 border-slate-200' }
})

const hydrateAuth = () => {
  if (authStore.token && authStore.user) return

  const token = localStorage.getItem('access_token')
  const userRaw = localStorage.getItem('user')
  if (token && userRaw) {
    try {
      const parsed = JSON.parse(userRaw) as User
      authStore.reload(token, parsed)
      profile.value = parsed
    } catch {
      localStorage.removeItem('user')
    }
  }
}

const fetchProfile = async () => {
  const token = authStore.token ?? localStorage.getItem('access_token')

  if (!token) {
    profile.value = {
      firstname: 'Guest',
      lastname: '',
      email: 'guest@example.com',
      roles: ['READER'],
      profileImageUrl: ''
    } as User
    return
  }

  isLoading.value = true
  try {
    const { data } = await UserService.getCurrentUser(token)
    profile.value = data
    authStore.reload(token, data)
    localStorage.setItem('user', JSON.stringify(data))
  } catch {
    profile.value = {
      firstname: 'Guest',
      lastname: '',
      email: 'guest@example.com',
      roles: ['READER'],
      profileImageUrl: ''
    } as User
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  hydrateAuth()
  fetchProfile()
})
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50">
  <header
  class="w-full h-20 flex items-center justify-between bg-white/90 backdrop-blur-md border-b border-slate-200 px-10 shadow-sm"
>
  <!-- Title -->
  <h1
    class="text-[1.5rem] font-semibold text-slate-900 leading-none tracking-tight mt-1"
  >
    My Profile
  </h1>

  <!-- Button -->
  <div class="flex items-center">
    <RouterLink
      v-if="authStore.token"
      to="/edit-profile"
      class="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white font-semibold rounded-full shadow transition-transform hover:scale-105"
    >
      ✏️ Edit Profile
    </RouterLink>

    <RouterLink
      v-else
      to="/login"
      class="px-6 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-full shadow-sm transition-transform hover:scale-105"
    >
      🔑 Sign in
    </RouterLink>
  </div>
</header>








    <!-- Main Content -->
    <div class="max-w-5xl mx-auto py-12 px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
      <!-- Sidebar -->
      <aside
        class="bg-white/80 backdrop-blur-lg rounded-2xl shadow-md border border-slate-100 p-8 flex flex-col items-center text-center"
      >
        <img
          :src="avatarUrl"
          alt="Avatar"
          class="w-36 h-36 rounded-full border-4 border-white shadow-md object-cover"
        />
        <h2 class="mt-4 text-2xl font-bold text-slate-900">{{ fullName }}</h2>

        <p
          class="mt-2 text-sm font-semibold px-4 py-1 border rounded-full"
          :class="primaryRole.color"
        >
          {{ primaryRole.label }}
        </p>

        <p class="text-slate-500 mt-2">{{ profile?.email }}</p>
      </aside>

      <!-- Details -->
      <main
        class="md:col-span-2 bg-white/90 backdrop-blur-md border border-slate-100 rounded-2xl shadow-md p-10"
      >
        <h3 class="text-2xl font-semibold text-slate-800 border-b border-slate-200 pb-4 mb-6">
          Profile Information
        </h3>

        <div class="space-y-6">
          <div>
            <h4 class="text-sm font-semibold text-slate-500 uppercase tracking-wider">
              Full Name
            </h4>
            <p class="text-lg text-slate-800">{{ fullName }}</p>
          </div>

          <div>
            <h4 class="text-sm font-semibold text-slate-500 uppercase tracking-wider">Email</h4>
            <p class="text-lg text-slate-800">{{ profile?.email }}</p>
          </div>

          <div>
            <h4 class="text-sm font-semibold text-slate-500 uppercase tracking-wider">Role</h4>
            <p class="text-lg text-slate-800">{{ primaryRole.label }}</p>
          </div>
        </div>

        <!-- Recent Activity -->
        <div class="mt-10 border-t border-slate-200 pt-6">
          <h4
            class="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2"
          >
            Recent Activity
          </h4>
          <p class="text-slate-500">No recent activity available.</p>
        </div>
      </main>
    </div>
  </div>
</template>
