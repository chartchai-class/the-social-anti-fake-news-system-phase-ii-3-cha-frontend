<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import NewsCard from '@/components/NewsCard.vue';
import type { New } from '@/types';
import NProgress from 'nprogress';
import { useRouter, useRoute } from 'vue-router';
import newsService from '@/services/NewsService';
import { useMessageStore } from '@/stores/message'; 

const router = useRouter();
const route = useRoute();
const messageStore = useMessageStore();

const newsList = ref<New[]>([]);
const page = ref(1);
const limit = ref<number>(4);
// filter and keyword removed
const isLoading = ref(false);
const animationKey = ref(0);

const totalItems = ref(0);

// --- Renamed to Restore Logic ---
const isRestoreModalVisible = ref(false);
const newsToRestore = ref<New | null>(null);

const startLoading = () => {
  isLoading.value = true;
  NProgress.start();
};

const stopLoading = () => {
  isLoading.value = false;
  NProgress.done();
};

const scrollToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
};

const totalPages = computed(() => {
  const currentLimit = limit.value === null ? 4 : Number(limit.value);
  return Math.ceil(totalItems.value / currentLimit);
});

const paginatedNews = computed(() => newsList.value);


// --- Updated to fetch DELETED news ---
const fetchDeletedNews = async ({ pushRoute = true } = {}) => {
  
  startLoading()

  if (pushRoute) {
    router.replace({
      query: {
        page: page.value,
        limit: limit.value,
      },
    });
  }

  // NOTE: You will need to add this 'getDeletedNews' method to your NewsService.ts
  const res = await newsService.getDeletedNews(
    limit.value,
    page.value,
  );

  newsList.value = res.data;
  totalItems.value = Number(res.headers['x-total-count']);
  stopLoading()
}

// --- Renamed/Updated to Restore Logic ---
const handleRequestRestore = (newsItem: New) => {
  newsToRestore.value = newsItem;
  isRestoreModalVisible.value = true;
};

const cancelRestore = () => {
  isRestoreModalVisible.value = false;
  newsToRestore.value = null;
};

const confirmRestore = async () => {
  if (!newsToRestore.value) return;

  isRestoreModalVisible.value = false;
  try {
    await newsService.restoreNews(newsToRestore.value.id);
    
    messageStore.updateMessages('News item restored successfully!');
    setTimeout(() => messageStore.resetMessages(), 3000);

    handleNewsRestored(String(newsToRestore.value.id))


  } catch (error) {
    console.error('Error restoring news:', error);
    messageStore.updateMessages('Error: Could not restore news item. (Admin Only)');
    setTimeout(() => messageStore.resetMessages(), 3000);
  } finally {
    newsToRestore.value = null;
  }
};

const handleNewsRestored = (restoranyedNewsId: string) => {
  if (paginatedNews.value.length === 1 && page.value > 1) {
    page.value--; 
  } else {
    fetchDeletedNews({ pushRoute: true }); 
  }
  animationKey.value++; 
};watch([page, limit], () => {
  fetchDeletedNews({ pushRoute: true });
});

onMounted(() => {
  const q = route.query;
  if (q.page) page.value = Number(q.page);
  if (q.limit) limit.value = Number(q.limit);
  fetchDeletedNews({ pushRoute: false });
});

</script>

<template>
  <!-- Link to the NProgress CSS file. This is necessary to load the core styles. -->
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/nprogress/0.2.0/nprogress.min.css" />

  <!-- Changed background color slightly to differentiate from HomeView -->
  <div class="min-h-screen bg-gray-50 dark:bg-gradient-to-br dark:from-white dark:via-gray-400 dark:to-indigo-200 p-8">

    <div class="container mx-auto px-4  max-w-6xl">
      <div class="max-w-5xl mx-auto mb-8">
        <div class="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 border-b-4 border-[#19B917] dark:border-green-500">
          <div class="text-center">
            <h1 class="text-4xl font-bold text-gray-800 dark:text-white mb-2">Deleted News Archive</h1>
            <p class="text-gray-600 dark:text-gray-300">These news items have been soft-deleted and are only visible to administrators.</p>
          </div>
        </div>
      </div>

      <!-- Filter bar removed -->

      <div class="grid gap-6 mb-8">
        <div v-if="paginatedNews.length === 0" class="col-span-full">
          <div class="bg-white dark:bg-slate-200 rounded-2xl shadow-lg border border-gray-100 p-12 text-center">
            <div class="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <span class="text-4xl">🗂️</span> <!-- New icon for empty state -->
            </div>
            <h3 class="text-xl font-semibold text-gray-700 mb-2">No deleted news found</h3>
            <p class="text-gray-500">The deleted news archive is empty.</p>
          </div>
        </div>

        <NewsCard
          v-for="(news, index) in paginatedNews"
          :key="news.id + '-' + animationKey"
          :news="news"
          :mode="'deleted'" 
          @request-restore="handleRequestRestore(news)" 
          :class="[
            'transform transition-all duration-300 hover:scale-[1.02] hover:shadow-xl',
            'animate-fade-in-up', 
            { 'delay-100': index % 2 === 1 }
          ]"
        />
      </div>

      <!-- Pagination (unchanged) -->
      <div v-if="totalPages > 1" class="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
        <div class="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div class="text-gray-600 font-medium">
            Page {{ page }} of {{ totalPages }}
            <span class="text-gray-400">•</span>
            Showing {{ paginatedNews.length }} of {{ totalItems }} News
          </div>

          <div class="flex items-center gap-2">
            <button
              @click="page--; scrollToTop()"
              :disabled="page === 1"
              class="group flex items-center gap-2 bg-gray-100 hover:bg-[#19B917] hover:text-white text-gray-700 font-medium py-2 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <svg class="w-4 h-4 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
              </svg>
              <span class="hidden sm:inline">Previous</span>
            </button>

            <div class="flex gap-1">
              <template v-for="p in totalPages" :key="p">
                <button
                  v-if="p === 1 || p === totalPages || (p >= page - 2 && p <= page + 2)"
                  @click="page = p; scrollToTop()"
                  :class="{
                    'bg-gradient-to-r from-[#19B917] to-green-600 dark:from-[#262141] dark:to-[#2c2169] text-white shadow-lg scale-110': p === page,
                    'bg-gray-100 hover:bg-gray-200 text-gray-700': p !== page
                  }"
                  class="w-10 h-10 rounded-xl font-medium transition-all duration-200 hover:shadow-md transform hover:scale-105"
                >
                  {{ p }}
                </button>
                <span v-else-if="(p === page - 3 && page > 4) || (p === page + 3 && page < totalPages - 3)"
                  class="flex items-center px-2 text-gray-400">
                  ...
                </span>
              </template>
            </div>

            <button
              @click="page++; scrollToTop()"
              :disabled="page === totalPages"
              class="group flex items-center gap-2 bg-gray-100 hover:bg-[#19B917]  hover:text-white text-gray-700 dark:hover:bg-[#2f2b45] font-medium py-2 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <span class="hidden sm:inline">Next</span>
              <svg class="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- --- ADDED: Restore Modal --- -->
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="isRestoreModalVisible" class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="cancelRestore"></div>

        <Transition
          enter-active-class="transition-all duration-300 ease-out"
          enter-from-class="opacity-0 scale-90 translate-y-4"
          enter-to-class="opacity-100 scale-100 translate-y-0"
          leave-active-class="transition-all duration-200 ease-in"
          leave-from-class="opacity-100 scale-100 translate-y-0"
          leave-to-class="opacity-0 scale-90 translate-y-4"
        >
          <div v-if="isRestoreModalVisible" class="relative z-10 bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div class="p-6 text-center">
              <div class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mt-6">
                <span class="text-4xl">♻️</span>
              </div>
              <h3 class="text-2xl font-semibold text-gray-900 mt-4">Restore News Item?</h3>
              <p class="text-gray-600 mt-2 px-4">
                Are you sure you want to restore this news item? It will become visible to all users.
                <strong class="block mt-1">{{ newsToRestore?.topic }}</strong>
              </p>
            </div>
            <div class="p-6 bg-gray-50 flex justify-end gap-3">
              <button
                @click="cancelRestore"
                class="px-5 py-2.5 rounded-xl font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                @click="confirmRestore"
                class="px-5 py-2.5 rounded-xl font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-all duration-200"
              >
                Confirm Restore
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>

  </div>
</template>
