<script setup lang="ts">
import { ref, onMounted, computed, watch } from "vue";
import commentService from "@/services/CommentService";
import newsService from "@/services/NewsService";
import { useMessageStore } from "@/stores/message";
import NewsCard from "@/components/NewsCard.vue";
import NProgress from "nprogress";
import "nprogress/nprogress.css";

const messageStore = useMessageStore();

const newsWithDeletedComments = ref<{ news: any; comments: any[] }[]>([]);
const isLoading = ref(false);
const page = ref(1);
const limit = ref(10);
const totalItems = ref(0);

const totalPages = computed(() => Math.ceil(totalItems.value / limit.value));

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
};

const fetchDeletedCommentsGrouped = async () => {
  try {
    isLoading.value = true;
    NProgress.start();

    const res = await commentService.getDeletedComments(undefined, page.value, limit.value);
    const deletedComments = res.data;
    totalItems.value = Number(res.headers["x-total-count"]) || 0;

    const groupedByNews: Record<number, any[]> = {};
    deletedComments.forEach((c: any) => {
      if (!groupedByNews[c.newsId]) groupedByNews[c.newsId] = [];
      groupedByNews[c.newsId].push(c);
    });

    const newsPromises = Object.keys(groupedByNews).map(async (id) => {
      try {
        const newsRes = await newsService.getNew(Number(id));
        return {
          news: newsRes.data,
          comments: groupedByNews[Number(id)],
        };
      } catch {
        return null;
      }
    });

    const result = await Promise.all(newsPromises);
    newsWithDeletedComments.value = result.filter((n) => n !== null);
  } catch (err) {
    console.error("Error fetching deleted comments:", err);
    messageStore.updateMessages("Error fetching deleted comments.");
    setTimeout(() => messageStore.resetMessages(), 3000);
  } finally {
    isLoading.value = false;
    NProgress.done();
  }
};

watch([page, limit], fetchDeletedCommentsGrouped);

onMounted(fetchDeletedCommentsGrouped);
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gradient-to-br dark:from-white dark:via-gray-400 dark:to-indigo-200 p-8">
    <div class="max-w-6xl mx-auto">
      <h1 class="text-3xl font-bold mb-5 text-gray-800 text-center">
        Manage Deleted Comments
      </h1>
      <p class="text-[20px] mb-10 text-gray-600 text-center">
        View and manage all deleted comments from news articles. Only administrators have access to this section.
      </p>

      <!-- Loading -->
      <div v-if="isLoading" class="text-center text-gray-500 py-20">
        Loading deleted comments...
      </div>

      <!-- Empty -->
      <div v-else-if="newsWithDeletedComments.length === 0" class="text-center text-gray-500 py-20">
        No deleted comments found.
      </div>

      <!-- Render grouped news -->
      <div v-else class="space-y-16">
        <div
          v-for="{ news, comments } in newsWithDeletedComments"
          :key="news.id"
          class="bg-white rounded-2xl shadow-lg border border-gray-200 p-6"
        >
          <!-- NewsCard -->
          <NewsCard :news="news" mode="default" />

          <!-- Deleted Comments Table -->
          <div class="mt-6 overflow-x-auto">
            <table class="w-full border-collapse">
              <thead>
                <tr class="bg-gray-100 text-gray-700 text-left">
                  <th class="px-4 py-3 border-b">Voter</th>
                  <th class="px-4 py-3 border-b">Vote</th>
                  <th class="px-4 py-3 border-b">Comment</th>
                  <th class="px-4 py-3 border-b">Deleted At</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="c in comments"
                  :key="c.id"
                  class="hover:bg-gray-50 transition-colors"
                >
                  <td class="px-4 py-3 border-b">{{ c.voterName }}</td>
                  <td class="px-4 py-3 border-b">
                    <span
                      :class="[ 
                        'px-2 py-1 rounded-full text-xs font-medium',
                        c.vote === 'NOT_FAKE'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      ]"
                    >
                      {{ c.vote }}
                    </span>
                  </td>
                  <td class="px-4 py-3 border-b max-w-lg truncate">
                    {{ c.comment }}
                  </td>
                  <td class="px-4 py-3 border-b">
                    {{ new Date(c.createdAt).toLocaleString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    }) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Pagination Section -->
        <div v-if="totalPages > 1" class="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
          <div class="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div class="text-gray-600 font-medium">
              Page {{ page }} of {{ totalPages }}
              <span class="text-gray-400">•</span>
              Showing {{ newsWithDeletedComments.length }} groups of news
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
                  <span
                    v-else-if="(p === page - 3 && page > 4) || (p === page + 3 && page < totalPages - 3)"
                    class="flex items-center px-2 text-gray-400"
                  >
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
    </div>
  </div>
</template>
