<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import NewsCard from '@/components/NewsCard.vue';
import type { New } from '@/types';
import NProgress from 'nprogress';
import { useRouter, useRoute } from 'vue-router';
import newsService from '@/services/NewsService';
import BaseInput from '@/components/BaseInput.vue';
import { useAuthStore } from '@/stores/auth';
import { useMessageStore } from '@/stores/message'; // ADDED: For modal messages

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const messageStore = useMessageStore(); // ADDED: For modal messages

const newsList = ref<New[]>([]);
const page = ref(1);
const limit = ref<number>(4);
const filter = ref('all');
const keyword = ref('');
const isLoading = ref(false);
const animationKey = ref(0);

const totalItems = ref(0);

const isConfirmModalVisible = ref(false);
const newsToDelete = ref<New | null>(null);

const canCreateNews = computed(() => {
  const roles = authStore.user?.roles ?? [];
  return roles.includes('ADMIN') || roles.includes('MEMBER');
});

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

const filteredNewsCount = computed(() => {
  switch (filter.value) {
    case "FAKE":
      return "Fake News";
    case "NOT_FAKE":
      return "Not Fake News";
    case "UNDECIDED":
      return "Undecided News";
    default:
      return "All News";
  }
});


const totalPages = computed(() => {
  const currentLimit = limit.value === null ? 4 : Number(limit.value);
  return Math.ceil(totalItems.value / currentLimit);
});

const paginatedNews = computed(() => newsList.value);

const fetchNews = async ({ pushRoute = true } = {}) => {
  
  startLoading()

  if (pushRoute) {
    router.replace({
      query: {
      page: page.value,
      limit: limit.value,
      keyword: keyword.value || undefined,
      status: filter.value,
      },
    });
  }

  const res = await newsService.getNews(
    limit.value,
    page.value,
    filter.value,
    keyword.value || undefined
  );

  newsList.value = res.data;
  totalItems.value = Number(res.headers['x-total-count']);
  stopLoading()
}

const handleRequestDelete = (newsItem: New) => {
  newsToDelete.value = newsItem;
  isConfirmModalVisible.value = true;
};

const cancelDelete = () => {
  isConfirmModalVisible.value = false;
  newsToDelete.value = null;
};

const confirmDelete = async () => {
  if (!newsToDelete.value) return;

  isConfirmModalVisible.value = false;
  try {
    await newsService.deleteNews(newsToDelete.value.id);
    
    messageStore.updateMessages('News item deleted successfully!');
    setTimeout(() => messageStore.resetMessages(), 3000);

    handleNewsDeleted(newsToDelete.value.id); 

  } catch (error) {
    console.error('Error deleting news:', error);
    messageStore.updateMessages('Error: Could not delete news item. (Admin Only)');
    setTimeout(() => messageStore.resetMessages(), 3000);
  } finally {
    newsToDelete.value = null;
  }
};

const handleNewsDeleted = (deletedNewsId: string) => {
  if (paginatedNews.value.length === 1 && page.value > 1) {
    page.value--; 
  } else {
    fetchNews({ pushRoute: true }); 
  }
  animationKey.value++; 
};

let keywordDebounceTimer: number | undefined

watch(keyword, () => {
  page.value = 1
  if (keywordDebounceTimer) clearTimeout(keywordDebounceTimer)
  keywordDebounceTimer = window.setTimeout(() => {
    fetchNews({ pushRoute: true })
    keywordDebounceTimer = undefined
  }, 500)
})

watch([filter, page, limit], () => {
  fetchNews({ pushRoute: true });
});

onMounted(() => {
  const q = route.query;
  if (q.page) page.value = Number(q.page);
  if (q.limit) limit.value = Number(q.limit);
  if (q.keyword) keyword.value = String(q.keyword);
  if (q.status) filter.value = String(q.status);
  fetchNews({ pushRoute: false });
});

</script>

<template>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/nprogress/0.2.0/nprogress.min.css" />

  <div class="min-h-screen bg-gradient-to-br from-gray-50 via-white to-green-300 relative">

    <div class="container mx-auto px-4 py-8 pb-24 max-w-6xl">

      <div class="flex justify-between items-center mb-6 gap-4">
        <div class="flex-1">
          <BaseInput
            v-model="keyword"
            label="Search News"
            placeholder="Search news..."
          />
        </div>
        <button
          v-if="canCreateNews"
          @click="router.push('/add-news')" 
          class="bg-gradient-to-r from-[#19B917] to-green-600 text-white px-6 py-3 rounded-[50px] font-medium shadow-md hover:shadow-xl transition-all duration-200 flex items-center gap-2 transform hover:scale-105">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
          </svg>
          Add News
        </button>
      </div>

      <div class="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-8">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div class="flex items-center gap-3">
            <div class="flex items-center gap-2">
              <div class="w-3 h-3 rounded-full bg-gradient-to-r from-[#19B917] to-green-600"></div>
              <span class="text-lg font-semibold text-gray-800">{{ filteredNewsCount }}</span>
              <span class="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-sm font-medium">
                {{ totalItems }} news
              </span>
            </div>
          </div>

          <div class="flex gap-3 w-full sm:w-auto">
            <div class="relative flex-1 sm:flex-none ">
              <select v-model="filter"
                class="w-full sm:w-44 appearance-none bg-green-500 border-2 rounded-[50px] px-4 py-3 pr-8 text-white font-medium shadow-sm hover:border-[#19B917] focus:border-[#19B917] focus:ring-4 focus:ring-green-100 focus:outline-none transition-all duration-200">
                <option value="all" class="text-gray-700 bg-white">All News</option>
                <option value="FAKE" class="text-gray-700 bg-white">Fake News </option>
                <option value="NOT_FAKE" class="text-gray-700 bg-white">Not-Fake News </option>
                <option value="UNDECIDED" class="text-gray-700 bg-white">Undecided News</option> <!-- From 'dev' branch -->
              </select>
              <div class="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
            </div>

            <div class="relative flex-1 sm:flex-none">
              <select v-model="limit"
                class="w-full sm:w-48 appearance-none bg-green-500 border-2 rounded-[50px] px-4 py-3 pr-8 text-white font-medium shadow-sm hover:border-[#19B917] focus:border-[#19B917] focus:ring-4 focus:ring-green-100 focus:outline-none transition-all duration-200">
                <option disabled selected value="null" class="text-gray-700 bg-white">News per page</option>
                <option value="2" class="text-gray-700 bg-white">2 news per page</option>
                <option value="4" class="text-gray-700 bg-white">4 news per page</option>
                <option value="6" class="text-gray-700 bg-white">6 news per page</option>
              </select>
              <div class="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="grid gap-6 mb-8">
        <div v-if="paginatedNews.length === 0" class="col-span-full">
          <div class="bg-white rounded-2xl shadow-lg border border-gray-100 p-12 text-center">
            <div class="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <svg class="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
              </svg>
            </div>
            <h3 class="text-xl font-semibold text-gray-700 mb-2">No news found</h3>
            <p class="text-gray-500">Try adjusting your filter settings to see more results.</p>
          </div>
        </div>

        <NewsCard
          v-for="(news, index) in paginatedNews"
          :key="news.id + '-' + animationKey"
          :news="news"
          @request-delete="handleRequestDelete(news)" 
          :class="[
            'transform transition-all duration-300 hover:scale-[1.02] hover:shadow-xl',
            'animate-fade-in-up', 
            { 'delay-100': index % 2 === 1 }
          ]"
        />
      </div>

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
                    'bg-gradient-to-r from-[#19B917] to-green-600 text-white shadow-lg scale-110': p === page,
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
              class="group flex items-center gap-2 bg-gray-100 hover:bg-[#19B917] hover:text-white text-gray-700 font-medium py-2 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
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
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="isConfirmModalVisible" class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="cancelDelete"></div>

        <Transition
          enter-active-class="transition-all duration-300 ease-out"
          enter-from-class="opacity-0 scale-90 translate-y-4"
          enter-to-class="opacity-100 scale-100 translate-y-0"
          leave-active-class="transition-all duration-200 ease-in"
          leave-from-class="opacity-100 scale-100 translate-y-0"
          leave-to-class="opacity-0 scale-90 translate-y-4"
        >
          <div v-if="isConfirmModalVisible" class="relative z-10 bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div class="p-6 text-center">
              <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mt-6">
                <span class="text-4xl">🗑️</span>
              </div>
              <h3 class="text-2xl font-semibold text-gray-900 mt-4">Delete News Item?</h3>
              <p class="text-gray-600 mt-2 px-4">
                Are you sure you want to delete this news item?
                <strong class="block mt-1">{{ newsToDelete?.topic }}</strong>
              </p>
            </div>
            <div class="p-6 bg-gray-50 flex justify-end gap-3">
              <button
                @click="cancelDelete"
                class="px-5 py-2.5 rounded-xl font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                @click="confirmDelete"
                class="px-5 py-2.5 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 transition-all duration-200"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>

  </div>
</template>

