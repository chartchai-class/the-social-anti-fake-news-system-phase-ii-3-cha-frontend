<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from "vue";
import { type CommentDTO } from "@/types";
import { useAuthStore } from "@/stores/auth";

const props = defineProps<{ comment: CommentDTO }>();
const emit = defineEmits(['request-delete']);

const authStore = useAuthStore();
const menuOpen = ref(false);
const selectedImage = ref<string | null>(null);

const toggleMenu = (e: Event) => {
  e.stopPropagation();
  menuOpen.value = !menuOpen.value;
};

const getVoteStyle = (vote?: string) =>
  vote === "NOT_FAKE"
    ? "bg-green-100 text-green-800 border-green-200"
    : "bg-red-100 text-red-800 border-red-200";

const handleDelete = (e: Event) => {
  e.stopPropagation();
  menuOpen.value = false;
  emit("request-delete", props.comment.id);
};

const closeMenuOutside = (e: MouseEvent) => {
  const menu = document.getElementById(`comment-menu-${props.comment.id}`);
  if (menu && !menu.contains(e.target as Node)) {
    menuOpen.value = false;
  }
};

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === "Escape") {
    menuOpen.value = false;
    selectedImage.value = null;
  }
};

const openImagePreview = (url: string) => {
  selectedImage.value = url;
};

const closeImagePreview = () => {
  selectedImage.value = null;
};

onMounted(() => {
  document.addEventListener("click", closeMenuOutside);
  document.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", closeMenuOutside);
  document.removeEventListener("keydown", handleKeydown);
});
</script>

<template>
  <li
    v-if="comment"
    class="list-none group relative bg-white rounded-xl border border-gray-200/60 p-6 shadow-sm hover:shadow-md transition-all duration-300 hover:border-gray-300/80 backdrop-blur-sm"
  >
    <!-- Top Right Controls -->
    <div class="absolute top-4 right-4 flex items-center gap-2">
      <!-- Vote status -->
      <div
        :class="[
          'flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border shadow-sm',
          getVoteStyle(comment?.vote)
        ]"
      >
        <svg v-if="comment?.vote === 'NOT_FAKE'" class="w-3.5 h-3.5 mr-1.5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fill-rule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
            clip-rule="evenodd"
          />
        </svg>
        <svg v-else class="w-3.5 h-3.5 mr-1.5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fill-rule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
            clip-rule="evenodd"
          />
        </svg>
        {{ comment?.vote === "NOT_FAKE" ? "Not Fake" : "Fake News" }}
      </div>

      <!-- Admin Kebab Menu -->
      <div v-if="authStore.isAdmin" class="relative" :id="`comment-menu-${comment.id}`">
        <button
          @click="toggleMenu"
          class="p-1 rounded-full hover:bg-gray-100 transition-colors"
          title="Options"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="w-5 h-5 text-gray-600">
            <circle cx="12" cy="5" r="2"></circle>
            <circle cx="12" cy="12" r="2"></circle>
            <circle cx="12" cy="19" r="2"></circle>
          </svg>
        </button>

        <transition
          enter-active-class="transition-opacity duration-150"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition-opacity duration-150"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="menuOpen"
            class="absolute right-0 mt-1 w-28 bg-white border border-gray-200 rounded-lg shadow-lg z-30 py-1"
          >
            <button
              @click="handleDelete"
              class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
              title="Delete News Item (Admin Only)">
              🗑 Delete
              
            </button>
          </div>
        </transition>
      </div>
    </div>

    <!-- User Header -->
    <div class="flex items-start space-x-3 mb-4 pr-20 mt-4">
      <img
        v-if="comment?.voterProfileImage"
        :src="comment?.voterProfileImage"
        class="w-10 h-10 rounded-full object-cover"
      />
      <div class="flex-1 min-w-0">
        <h4 class="font-semibold text-gray-900 truncate">
          {{ comment?.voterName }}
        </h4>

        <div class="flex items-center space-x-2 text-sm">
          <div class="flex items-center space-x-2 bg-green-50 rounded-full px-4 py-2 border-2 border-green-100 dark:border-purple-300 dark:bg-purple-100">
            <div class="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center border border-green-200 dark:border-purple-100 dark:bg-purple-100">
              <div class="text-xs">🕐</div>
            </div>
            <span class="font-semibold text-gray-700">
              {{ new Date(comment?.createdAt ?? '').toLocaleString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              }) }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Comment Text -->
    <div v-if="comment?.comment" class="mb-6 relative z-10">
      <div class="relative">
        <div class="absolute -top-2 left-8 w-4 h-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-purple-800 dark:to-purple-300 border-l-2 border-t-2 border-green-200 dark:border-purple-700 transform rotate-45"></div>
        <div class="bg-gradient-to-br from-green-50/80 to-emerald-50/80 dark:from-purple-100 dark:to-purple-200 rounded-3xl p-6 border-2 border-green-200/60 dark:border-purple-300 shadow-inner dark:shadow-none">
          <p class="text-gray-800  whitespace-pre-wrap font-medium">{{ comment?.comment }}</p>
        </div>
      </div>
    </div>

    <!-- Images -->
    <div v-if="comment?.imageUrl?.length" class="mb-6">
      <div
        class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        <button
          v-for="(img, i) in comment.imageUrl"
          :key="i"
          type="button"
          @click="openImagePreview(img)"
          class="group relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <div class="aspect-square w-full overflow-hidden bg-gray-100">
            <img
              :src="img"
              :alt="`Comment image ${i + 1}`"
              class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
          <div class="pointer-events-none absolute inset-0 rounded-2xl border border-white/60 opacity-0 transition-opacity duration-200 group-hover:opacity-100"></div>
        </button>
      </div>
    </div>

    <Teleport to="body">
      <transition
        enter-active-class="transition-opacity duration-150"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition-opacity duration-150"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="selectedImage"
          class="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 px-4 py-8 sm:px-6 sm:py-12 backdrop-blur-md"
          @click="closeImagePreview"
        >
          <div
            class="relative max-w-5xl w-full transition-transform duration-200 ease-out"
            :class="selectedImage ? 'scale-100' : 'scale-95'"
          >
            <button
              type="button"
              class="absolute -top-14 right-2 sm:right-0 rounded-full bg-white/95 p-2 text-gray-700 shadow-lg transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              @click.stop="closeImagePreview"
              aria-label="Close image preview"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="h-5 w-5">
                <path
                  fill-rule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clip-rule="evenodd"
                />
              </svg>
            </button>
            <figure class="overflow-hidden rounded-3xl bg-white/95 shadow-2xl ring-1 ring-black/10">
              <div class="relative flex max-h-[80vh] items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
                <img
                  :src="selectedImage"
                  alt="Selected comment image"
                  class="max-h-[80vh] w-full object-contain"
                />
              </div>
              <figcaption class="hidden px-5 py-3 text-center text-xs font-medium text-slate-500 sm:block">
                Click anywhere or press Esc to close.
              </figcaption>
            </figure>
            <p class="mt-3 text-center text-xs font-medium text-white/80 sm:hidden">
              Tap anywhere to close • Press Esc on desktop.
            </p>
          </div>
        </div>
      </transition>
    </Teleport>
  </li>
</template>
