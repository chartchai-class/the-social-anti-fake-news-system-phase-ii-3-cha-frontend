<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useMessageStore } from '@/stores/message'

type MenuAction = 'manage-members' | 'profile' | 'logout' | 'login' | 'deleted-news' | 'deleted-comments'

interface MenuItem {
  label: string
  action: MenuAction
}

const authStore = useAuthStore()
const messageStore = useMessageStore()
const router = useRouter()

const dropdownRoot = ref<HTMLElement | null>(null)
const isDropdownOpen = ref(false)

const fallbackAvatar = computed(() => {
  const source = authStore.user
  const initialSource =
    `${source?.firstname ?? ''}${source?.lastname ?? ''}`.trim() || source?.email || 'G'
  const seed = encodeURIComponent(initialSource.charAt(0).toUpperCase())
  const base =
    'https://api.dicebear.com/7.x/initials/svg?backgroundColor=b6e3f4,c0aede,d1d4f9&radius=50&bold=true'
  return `${base}&seed=${seed}`
})

const headerAvatar = computed(() => authStore.user?.profileImageUrl || fallbackAvatar.value)
const headerName = computed(() => {
  if (!authStore.user) {
    return ''
  }
  const fullName = `${authStore.user.firstname ?? ''} ${authStore.user.lastname ?? ''}`.trim()
  return fullName || authStore.user.email
})

const headerAlt = computed(() =>
  headerName.value ? `${headerName.value} avatar` : 'Profile avatar'
)

const isAuthenticated = computed(() => Boolean(authStore.token))

const dropdownItems = computed<MenuItem[]>(() => {
  if (!isAuthenticated.value) {
    return [
      {
        label: 'Sign in / Login',
        action: 'login',
      },
    ]
  }

  const items: MenuItem[] = [
    {
      label: 'My Profile',
      action: 'profile',
    },
    {
      label: 'Logout',
      action: 'logout',
    },
  ]

  // Add Admin-specific items
  if (authStore.user?.roles.includes('ADMIN')) {
    items.unshift({
      label: 'Manage Member',
      action: 'manage-members',
    })
    items.splice(1, 0, { 
      label: 'Deleted News',
      action: 'deleted-news',
    })
    items.splice(2, 0, { 
      label: 'Deleted Comments',
      action: 'deleted-comments',
    })
  }

  return items
})

const hydrateAuthFromStorage = () => {
  if (authStore.token && authStore.user) {
    return
  }

  const storedToken = localStorage.getItem('access_token')
  const storedUserRaw = localStorage.getItem('user')

  if (!storedToken || !storedUserRaw) {
    return
  }

  try {
    const storedUser = JSON.parse(storedUserRaw)
    authStore.reload(storedToken, storedUser)
  } catch (error) {
    console.error('Failed to parse stored user payload', error)
    localStorage.removeItem('user')
  }
}

const closeDropdown = () => {
  isDropdownOpen.value = false
}

const toggleDropdown = () => {
  isDropdownOpen.value = !isDropdownOpen.value
}

const handleLogout = async () => {
  await authStore.logout()
  messageStore.updateMessages('Logged out successfully')
  setTimeout(() => messageStore.resetMessages(), 3000)
  router.push({ name: 'login' })
}

const handleMenuSelect = async (action: MenuAction) => {
  closeDropdown()

  if (action === 'logout') {
    await handleLogout()
    return
  }

  // UPDATED: Handle navigation for all actions
  let targetRouteName: 'manage-member-view' | 'profile-view' | 'login' | 'deleted-news-view' | 'deleted-comments-view'

  switch (action) {
    case 'manage-members':
      targetRouteName = 'manage-member-view'
      break
    case 'deleted-news':
      targetRouteName = 'deleted-news-view'
      break
    case 'profile':
      targetRouteName = 'profile-view'
      break
    case 'deleted-comments':
      targetRouteName = 'deleted-comments-view'
      break
    default: // 'login'
      targetRouteName = 'login'
  }

  await router.push({ name: targetRouteName })
}

const handleClickOutside = (event: MouseEvent) => {
  if (!isDropdownOpen.value || !dropdownRoot.value) {
    return
  }

  const target = event.target as Node | null
  if (target && !dropdownRoot.value.contains(target)) {
    closeDropdown()
  }
}

const handleEscapeKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    closeDropdown()
  }
}

onMounted(() => {
  hydrateAuthFromStorage()
  document.addEventListener('click', handleClickOutside)
  window.addEventListener('keydown', handleEscapeKey)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('keydown', handleEscapeKey)
})
</script>

<template>
  <div ref="dropdownRoot" class="relative z-[9999]">
    <button
      type="button"
      class="group flex items-center gap-3 rounded-full bg-white/10 px-2 py-1.5 pr-1 text-white shadow-xl backdrop-blur-sm transition-all duration-200 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#19B917]"
      :aria-expanded="isDropdownOpen"
      aria-haspopup="menu"
      :title="isAuthenticated ? 'Open account menu' : 'Sign in / Login'"
      @click="toggleDropdown"
    >
      <div
        class="w-12 h-12 sm:w-14 sm:h-14 rounded-full border-[4px] border-white/80 shadow-inner overflow-hidden bg-white flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
      >
        <img :src="headerAvatar" :alt="headerAlt" class="w-full h-full object-cover" />
      </div>
      <div class="hidden sm:flex items-center gap-2 pr-1">
        <span class="text-sm font-semibold tracking-wide">
          {{ isAuthenticated ? (headerName || 'My Profile') : 'Guest' }}
        </span>
        <svg class="w-4 h-4 text-white/80" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M7 10l5 5 5-5" />
        </svg>
      </div>
      <svg class="sm:hidden w-4 h-4 text-white/80" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M7 10l5 5 5-5" />
      </svg>
    </button>
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="transform opacity-0 scale-95"
      enter-to-class="transform opacity-100 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="transform opacity-100 scale-100"
      leave-to-class="transform opacity-0 scale-95"
    >
      <div
        v-if="isDropdownOpen"
        class="absolute right-0 mt-3 w-56 origin-top-right rounded-2xl bg-white shadow-2xl ring-1 ring-black/5 z-50"
      >
        <ul role="menu" class="py-2">
          <li v-for="item in dropdownItems" :key="item.action">
            <button
              type="button"
              role="menuitem"
              @click="handleMenuSelect(item.action)"
              class="w-full text-left px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-green-50 hover:text-[#19B917] transition-colors duration-150"
            >
              {{ item.label }}
            </button>
          </li>
        </ul>
      </div>
    </Transition>
  </div>
</template>
