<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from "vue";
import { type CommentDTO } from "@/types";
import { useAuthStore } from "@/stores/auth";

const props = defineProps<{ comment: CommentDTO }>();
const emit = defineEmits(['request-delete']);

const authStore = useAuthStore();
const menuOpen = ref(false);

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

onMounted(() => {
  document.addEventListener("click", closeMenuOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", closeMenuOutside);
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
            >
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
          <div class="flex items-center space-x-2 bg-green-50 rounded-full px-4 py-2 border-2 border-green-100">
            <div class="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center border border-green-200">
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
        <div class="absolute -top-2 left-8 w-4 h-4 bg-gradient-to-br from-green-50 to-emerald-50 border-l-2 border-t-2 border-green-200 transform rotate-45"></div>
        <div class="bg-gradient-to-br from-green-50/80 to-emerald-50/80 rounded-3xl p-6 border-2 border-green-200/60 shadow-inner">
          <p class="text-gray-800 whitespace-pre-wrap font-medium">{{ comment?.comment }}</p>
        </div>
      </div>
    </div>

    <!-- Images -->
    <div v-if="comment?.imageUrl?.length" class="grid gap-3 mb-2">
      <img
        v-for="(img, i) in comment.imageUrl"
        :key="i"
        :src="img"
        class="max-w-md w-full h-auto object-contain mx-auto rounded-lg border border-gray-200 bg-gray-100"
      />
    </div>
  </li>
</template>