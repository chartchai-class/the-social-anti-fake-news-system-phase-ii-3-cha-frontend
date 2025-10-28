<script setup lang="ts">
import { computed, ref } from 'vue'; // 1. Import ref
import { type New } from '@/types';
import NewsReporter from '@/components/NewsReporter.vue';
import { useAuthStore } from '@/stores/auth'; 
import { useMessageStore } from '@/stores/message'; 
import NewsService from '@/services/NewsService'; 
// REMOVED: SvgIcon and mdiTrashCanOutline imports

const props = defineProps<{
  news: New
}>();

const authStore = useAuthStore(); 
const messageStore = useMessageStore();

const isConfirmModalVisible = ref(false);

const truncatedDetail = computed(() => {
  const wordLimit = 150;
  if (props.news.shortDetail.length > wordLimit) {
    return props.news.shortDetail.substring(0, wordLimit) + '...';
  }
  return props.news.shortDetail;
});

const newsTypeClass = computed(() => {
  if (props.news.status.toLowerCase() === 'fake news' || props.news.status === 'FAKE') { 
    return {
      badge: 'bg-gradient-to-r from-red-500 to-red-600 text-white',
      border: 'border-red-200',
      glow: 'shadow-red-100',
      icon: '❌'
    };
  } else {
    return {
      badge: 'bg-gradient-to-r from-green-500 to-green-600 text-white',
      border: 'border-green-200', 
      glow: 'shadow-green-100',
      icon: '✅'
    };
  }
});

const isFakeNews = computed(() => props.news.status.toLowerCase() === 'fake news' || props.news.status === 'FAKE');

const emit = defineEmits(['news-deleted']);

const openDeleteModal = (event: Event) => {
  event.preventDefault(); 
  event.stopPropagation();
  isConfirmModalVisible.value = true;
};

const cancelDelete = () => {
  isConfirmModalVisible.value = false;
};

const confirmDelete = async () => {
  isConfirmModalVisible.value = false;
  
  try {
    await NewsService.deleteNews(props.news.id);
    
    emit('news-deleted', props.news.id);

    messageStore.updateMessages('News item deleted successfully!');
    setTimeout(() => messageStore.resetMessages(), 3000);

  } catch (error) {
    console.error('Error deleting news:', error);
    messageStore.updateMessages('Error: Could not delete news item. (Admin Only)');
    setTimeout(() => messageStore.resetMessages(), 3000);
  }
};
</script>

<template>
  <RouterLink :to="{ name: 'news-detail-view', params: { id: news.id } }" class="block group">
    <article class="relative bg-white border-2 border-gray-100 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group-hover:border-gray-200 group-hover:scale-[1.01] backdrop-blur-sm">
      
      <div :class="[
        'absolute top-0 left-0 right-0 h-1 transition-all duration-300',
        isFakeNews ? 'bg-gradient-to-r from-red-400 to-red-600' : 'bg-gradient-to-r from-green-400 to-green-600'
      ]"></div>

      <button
        v-if="authStore.isAdmin"
        @click="openDeleteModal" 
        class="absolute top-4 right-4 z-20
               px-4 py-1.5 rounded-lg text-sm font-semibold
               bg-red-600 text-white shadow-lg 
               hover:bg-red-700 active:scale-95 transition-all duration-200 
               opacity-80 group-hover:opacity-100"
        title="Delete News Item (Admin Only)"
      >
        🗑️ Delete
      </button>

      <div class="p-6">
        <div class="flex flex-col lg:flex-row gap-6">
          
          <!-- Content Section -->
          <div class="flex-1 flex flex-col">
            
            <!-- Title and Description container -->
            <div class="space-y-4 flex-grow">
              
              <!-- Title -->
              <div class="space-y-3">
                <h2 class="text-xl lg:text-4xl font-bold text-gray-900 leading-tight group-hover:text-gray-700 transition-colors duration-200 pr-12">
                  {{ news.topic }}
                </h2>
                
                <!-- Status Badge -->
                <div class="flex items-center gap-3">
                  <span :class="[
                    newsTypeClass.badge,
                    'inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold shadow-lg'
                  ]">
                    <span class="text-base">{{ newsTypeClass.icon }}</span>
                    {{ news.status }}
                  </span>
                </div>
              </div>

              <!-- Description -->
              <div class="text-gray-600 leading-relaxed text-2xl space-y-2">
                <p>{{ truncatedDetail }}</p>
              </div>
            </div>

            <!-- Reporter Info -->
            <div class="pt-4 border-t border-gray-100">
              <NewsReporter :news="news" class="flex items-center gap-3" />
            </div>
          </div>

          <!-- Image Section -->
          <div class="lg:w-80 h-48 lg:h-64 flex-shrink-0 relative overflow-hidden rounded-xl group">
            <img 
              :src="news.imageNews" 
              :alt="news.topic" 
              class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              loading="lazy"
            />
            
            <!-- Image Overlay with Gradient -->
            <div class="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            
            <!-- Status Indicator on Image (Moved to top-left to avoid conflict) -->
            <div class="absolute top-3 left-3">
              <div :class="[
                'w-3 h-3 rounded-full shadow-lg',
                isFakeNews ? 'bg-red-500' : 'bg-green-500'
              ]"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Hover Effect Border Glow -->
      <div :class="[
        'absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none',
        isFakeNews ? 'shadow-2xl shadow-red-100' : 'shadow-2xl shadow-green-100'
      ]"></div>

      <!-- Read More Indicator -->
      <div class="absolute bottom-8 right-10 opacity-0 group-hover:opacity-100 transform -translate-x-2 group-hover:translate-x-0 transition-all duration-300">
        <div class="flex items-center gap-2 text-white text-sm font-medium">
          <span>Read more</span>
          <svg class="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
          </svg>
        </div>
      </div>
    </article>
  </RouterLink>

  <!-- ADDED: Confirmation Modal -->
  <Transition
    enter-active-class="transition-opacity duration-200 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition-opacity duration-200 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div v-if="isConfirmModalVisible" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <!-- Overlay -->
      <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="cancelDelete"></div>
      
      <!-- Modal Content -->
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        enter-from-class="opacity-0 scale-90 translate-y-4"
        enter-to-class="opacity-100 scale-100 translate-y-0"
        leave-active-class="transition-all duration-200 ease-in"
        leave-from-class="opacity-100 scale-100 translate-y-0"
        leave-to-class="opacity-0 scale-90 translate-y-4"
      >
        <div class="relative z-10 bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
          <!-- FIXED: Corrected 'class.' to 'class=' -->
          <div class="p-6 text-center">
            <!-- ADJUSTED: Replaced SvgIcon with an emoji -->
            <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mt-6">
              <span class="text-4xl">🗑️</span>
            </div>
            <h3 class="text-2xl font-semibold text-gray-900 mt-4">Delete News Item?</h3>
            <p class="text-gray-600 mt-2 px-4">
              Are you sure you want to delete this news item?
              <strong class="block mt-1">{{ news.topic }}</strong>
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
</template>

