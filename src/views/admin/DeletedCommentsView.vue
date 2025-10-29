<script setup lang="ts">
import { ref, onMounted } from "vue";
import commentService from "@/services/CommentService";
import newsService from "@/services/NewsService";
import { useMessageStore } from "@/stores/message";
import NewsCard from "@/components/NewsCard.vue";
import NProgress from "nprogress";
import "nprogress/nprogress.css";

const messageStore = useMessageStore();

const newsWithDeletedComments = ref<{ news: any; comments: any[] }[]>([]);
const isLoading = ref(false);

const fetchDeletedCommentsGrouped = async () => {
  try {
    isLoading.value = true;
    NProgress.start();

    const res = await commentService.getDeletedComments(undefined, 1, 100);
    const deletedComments = res.data;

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

onMounted(fetchDeletedCommentsGrouped);
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-8">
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
                        c.vote === 'NOT_FAKE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      ]"
                    >
                      {{ c.vote }}
                    </span>
                  </td>
                  <td class="px-4 py-3 border-b max-w-lg truncate">
                    {{ c.comment }}
                  </td>
                  <td class="px-4 py-3 border-b">
                    {{ new Date(c.createdAt).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
