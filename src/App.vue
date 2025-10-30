<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { SpeedInsights } from '@vercel/speed-insights/vue'
import { useMessageStore } from '@/stores/message'
import ProfileMenu from './components/DropDownMenu.vue'

const messageStore = useMessageStore()
const { messages } = storeToRefs(messageStore)
const isDark = ref(false)

const showGoToTop = ref(false)

const handleScroll = () => {
  showGoToTop.value = window.scrollY > 300
}

const scrollToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  })
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})

onMounted(() => {
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme === 'dark') {
    isDark.value = true
    document.documentElement.classList.add('dark')
  }
})
watch(isDark, (newVal) => {
  if (newVal) {
    document.documentElement.classList.add('dark')
    localStorage.setItem('theme', 'dark')
  } else {
    document.documentElement.classList.remove('dark')
    localStorage.setItem('theme', 'light')
  }
})
</script>

<template>
  <SpeedInsights/>
  
  <!-- Flash Message -->
  <Transition
    enter-active-class="animate-fade-in-up"
    leave-active-class="animate-fadeOutDown"
  >
    <div v-if="messages"
      class="fixed top-6 left-1/2 transform -translate-x-1/2 z-50
             bg-gradient-to-r from-yellow-500 to-yellow-600 text-white border-0
             px-6 py-4 rounded-2xl shadow-2xl animate-slide-down
             flex items-center gap-4 max-w-[500px] w-full mx-4 backdrop-blur-sm">
      <div class="flex-shrink-0 w-8 h-8 bg-white/20 rounded-full flex items-center justify-center animate-bounce">
        <svg width="18px" height="18px" viewBox="0 0 1024 1024" fill="currentColor">
          <path d="M512 64a448 448 0 1 1 0 896 448 448 0 0 1 0-896zm-55.808 536.384-99.52-99.584a38.4 38.4 0 1 0-54.336 54.336l126.72 126.72a38.272 38.272 0 0 0 54.336 0l262.4-262.464a38.4 38.4 0 1 0-54.272-54.336L456.192 600.384z"/>
        </svg>
      </div>
      <div class="flex-1 font-medium leading-relaxed">
        {{ messages }}
      </div>
      <button @click="messageStore.resetMessages()"
        class="flex-shrink-0 w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 group">
        <svg class="w-4 h-4 transition-transform group-hover:rotate-90" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </div>
  </Transition>

  <!-- Go to Top Button -->
  <Transition
    enter-active-class="transition-all duration-300 ease-out"
    enter-from-class="opacity-0 translate-y-4 scale-90"
    enter-to-class="opacity-100 translate-y-0 scale-100"
    leave-active-class="transition-all duration-200 ease-in"
    leave-from-class="opacity-100 translate-y-0 scale-100"
    leave-to-class="opacity-0 translate-y-4 scale-90"
  >
    <button
      v-show="showGoToTop"
      @click="scrollToTop"
      class="fixed bottom-6 right-6 z-40 w-12 h-12 bg-gradient-to-r from-[#19B917] to-green-600 dark:from-gray-800 dark:via-gray-700 dark:to-gray-900 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-all"
    >
      <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18"/>
      </svg>
    </button>
  </Transition>

  <!-- App Container -->
  <div class="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-300 min-h-screen">
    <header class="relative overflow-visible bg-gradient-to-r from-[#19B917] via-green-600 to-emerald-600 dark:from-gray-800 dark:via-gray-700 dark:to-gray-900 shadow-2xl">
      <div class="absolute top-4 right-4 sm:top-6 sm:right-6 overflow-visible z-50">
        <ProfileMenu />
      </div>
      <div class="container mx-auto px-4 py-12 relative">
        <div class="text-center">
          <h1 class="text-5xl md:text-7xl font-bold text-white mb-4 tracking-tight animate-fade-in-up">
            <span class="inline-block hover:scale-105 transition-transform duration-300">
              Anti-Fake
            </span>
            <span class="inline-block bg-white text-[#19B917] px-4 py-2 rounded-2xl ml-2 hover:scale-105 transition-transform duration-300 shadow-xl">
              News
            </span>
          </h1>
          <p class="text-xl md:text-2xl text-green-100 font-medium mb-8 animate-fade-in-up animation-delay-200">
            Website to help check fake news By Voting
          </p>
        </div>
      </div>

      <!-- Wave logo -->
      <div class="absolute bottom-0 left-0 right-0">
        <svg class="w-full h-6 md:h-12" viewBox="0 0 1200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,112C672,96,768,96,864,112C960,128,1056,160,1152,160C1200,160,1248,128,1296,112L1344,96L1344,200L1296,200C1248,200,1152,200,1056,200C960,200,864,200,768,200C672,200,576,200,480,200C384,200,288,200,192,200C96,200,48,200,24,200L0,200Z"
            fill="rgb(249 250 251)"/>
        </svg>
      </div>
    </header>

    <!-- Home Button Navigation -->
    <nav class="bg-white dark:bg-gray-800 shadow-lg border-b border-gray-100 dark:border-gray-700 sticky top-0 z-40 backdrop-blur-sm">
      <div class="container mx-auto px-4 py-4">
        <div class="flex justify-center items-center relative">
          <RouterLink
            :to="{name: 'home-view'}"
            exact-active-class="text-[#19B917] bg-green-50 scale-105"
            class="group flex items-center gap-3 px-6 py-3 rounded-2xl font-bold text-gray-700 dark:text-white dark:bg-gray-400 dark:hover:text-[#19B917] dark:hover:bg-white hover:text-[#19B917] hover:bg-green-50 transition-all duration-300 hover:scale-105 transform hover:shadow-md"
          >
            <div class="relative">
              <svg class="h-6 w-6 transition-transform group-hover:scale-110" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
              </svg>
            </div>
            <span class="text-lg">Home</span>
          </RouterLink>

          <!-- Dark Mode Toggle -->
          <button @click="isDark = !isDark"
                  class="absolute right-[-70px] px-1.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 transition-colors duration-300 w-20 h-10">
            <div class="absolute inset-0 rounded-full transition-colors duration-300"
              :class="isDark ? 'bg-indigo-600' : 'bg-amber-400'">
            </div>

            <div class="relative flex items-center justify-between px-1">
              <div class="w-8 h-8 rounded-full bg-white shadow-lg transform transition-transform duration-300 absolute"
                  :class="isDark ? 'translate-x-8' : 'translate-x-0'"
              >
                <svg v-if="isDark" class="w-8 h-8 p-1.5 text-slate-800" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"/>
                </svg>
                <svg v-else class="w-8 h-8 p-1.5 text-slate-800" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"/>
                </svg>
              </div>
            </div>
          </button>

        </div>
      </div>
    </nav>

    <!-- Main Content -->
    <main class="relative">
      <RouterView />
    </main>

    <!-- Footer -->
    <footer class="bg-gray-900 dark:bg-gray-950 text-white mt-16">
      <div class="container mx-auto px-4 py-12">
        <div class="text-center">
          <div class="w-16 h-16 bg-gradient-to-r from-[#19B917] to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl">
            <svg class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
            </svg>
          </div>
          <h3 class="text-2xl font-bold mb-2">Anti-Fake News System</h3>
          <p class="text-gray-400 text-lg mb-6">Protecting information integrity with Community-powered fact-checking through voting</p>
          <div class="text-sm text-gray-500">
            © 2025 Anti-Fake News System. Built with Vue.js & Tailwind CSS
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>
