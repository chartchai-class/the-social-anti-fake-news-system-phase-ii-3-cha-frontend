<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import CommentCard from "@/components/CommentCard.vue";
import VoteResultCard from "@/components/VoteResultCard.vue";
import NProgress from "nprogress";
import "nprogress/nprogress.css";
import ConfirmDelete from "@/components/ConfirmDelete.vue";
import { useMessageStore } from "@/stores/message";
import commentService from "@/services/CommentService";


const route = useRoute();
const router = useRouter();
const messageStore = useMessageStore();

const newsId = String(route.params.id ?? "");
const comments = ref<any[]>([]);
const totalComments = ref(0);

const isConfirmModalVisible = ref(false);
const commentToDelete = ref<any | null>(null);

const handleRequestDelete = (commentId: number) => {
  const target = comments.value.find((c) => c.id === commentId);
  if (target) {
    commentToDelete.value = target;
    isConfirmModalVisible.value = true;
  }
};
const cancelDelete = () => {
  isConfirmModalVisible.value = false;
  commentToDelete.value = null;
};

const confirmDelete = async () => {
  if (!commentToDelete.value) return;

  isConfirmModalVisible.value = false;
  try {
    await commentService.deleteComment(newsId, commentToDelete.value.id);

    messageStore.updateMessages("Comment deleted successfully!");
    setTimeout(() => messageStore.resetMessages(), 3000);

    await fetchComments({ pushRoute: false });
  } catch (err) {
    console.error("Error deleting comment:", err);
    messageStore.updateMessages("Error: Could not delete comment. (Admin Only)");
    setTimeout(() => messageStore.resetMessages(), 3000);
  } finally {
    commentToDelete.value = null;
  }
};

const page = ref(Number(route.query._page) || 1);
const limit = ref(Number(route.query.limit) || 3);

const fetchComments = async ({ pushRoute = true } = {}) => {
  try {
    NProgress.start();

    if (pushRoute) {
      router.replace({
        query: {
          ...route.query,
          _page: page.value,
          limit: limit.value,
        },
      });
    }

    const res = await commentService.getComments(newsId, page.value, limit.value);
    comments.value = res.data;
    totalComments.value = Number(res.headers["x-total-count"]);

    // scroll to comment section
    const commentSection = document.getElementById("comments-section");
    if (commentSection) commentSection.scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    console.error("Error fetching comments:", err);
  } finally {
    NProgress.done();
  }
};

onMounted(() => {
  fetchComments({ pushRoute: false });
});

watch([page, limit], () => {
  fetchComments({ pushRoute: true });
});
const totalPages = computed(() =>
  Math.ceil(totalComments.value / limit.value)
);
const goToPage = (p: number) => {
  if (p >= 1 && p <= totalPages.value) page.value = p;
};


const prevPage = () => goToPage(page.value - 1);
const nextPage = () => goToPage(page.value + 1);
</script>

<template>
  <section class="mt-16 px-6 max-w-4xl mx-auto">
    <!-- Vote Results Card-->
    <div class="mb-12">
      <VoteResultCard />
    </div>

    <!-- Comments Header -->
    <div class="mb-8 scroll-mt-28" ref="commentsSection">
      <div class="flex items-center justify-between mb-6">
        <h2
          class="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent"
        >
          Comments
        </h2>
        <div class="flex items-center space-x-2">
          <div class="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
          <span class="text-sm font-medium text-gray-500"
            >{{ totalComments }} comments</span
          >
        </div>
      </div>

      <!-- Decorative line -->
      <div
        class="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"
      ></div>
    </div>

    <!-- Comments Content -->
    <div class="min-h-[400px] relative">
      <!-- Empty State -->
      <div
        v-if="totalComments === 0"
        class="flex flex-col items-center justify-center py-16 text-center"
      >
        <div
          class="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4"
        >
          <svg
            class="w-8 h-8 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            ></path>
          </svg>
        </div>
        <h3 class="text-lg font-semibold text-gray-600 mb-2">
          No comments yet
        </h3>
        <p class="text-gray-500 max-w-sm">
          Be the first to share your thoughts on this story!
        </p>
      </div>

      <!-- Comments List -->
      <div v-else class="space-y-6">
        <CommentCard
          v-for="c in comments"
          :key="c.id"
          :comment="c"
          @request-delete="handleRequestDelete(c.id)"
          class="shadow-sm hover:shadow-lg transition-shadow duration-300 rounded-xl border border-gray-200/50 bg-white/80 backdrop-blur-sm"
        />
      </div>

      <ConfirmDelete
        :isConfirmModalVisible="isConfirmModalVisible"
        :newsToDelete="commentToDelete?.comment"
        @confirm="confirmDelete"
        @cancel="cancelDelete"
      />
    </div>

    <!-- Enhanced Pagination -->
    <div v-if="totalPages > 1" class="mt-12 mb-8">
      <div class="flex items-center justify-center space-x-1">

        <!-- Previous Button -->
        <button
          @click="prevPage"
          :disabled="page === 1"
          class="flex items-center px-4 py-2 rounded-lg font-medium transition-all duration-200 border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-400 hover:shadow-sm disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-300 disabled:hover:shadow-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
          </svg>
          Previous
        </button>

        <!-- Page Numbers -->
        <div class="flex items-center space-x-1 mx-4">
          <button
            v-for="p in totalPages"
            :key="p"
            @click="goToPage(p)"
            :class="[
              'w-10 h-10 rounded-lg font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
              page === p
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25 transform scale-105'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 hover:border-gray-400 hover:shadow-sm',
            ]"
          >
            {{ p }}
          </button>
        </div>

        <!-- Next Button -->
        <button
          @click="nextPage"
          :disabled="page === totalPages"
          class="flex items-center px-4 py-2 rounded-lg font-medium transition-all duration-200 border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-400 hover:shadow-sm disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-300 disabled:hover:shadow-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Next
          <svg class="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
          </svg>
        </button>
      </div>

      <!-- Page Info -->
      <div class="text-center mt-4">
        <span class="text-sm text-gray-500">
          Showing {{ (page - 1) * limit + 1 }} to
          {{ Math.min(page * limit, totalComments) }} of
          {{ totalComments }} comments
        </span>
      </div>
    </div>
  </section>
</template>
